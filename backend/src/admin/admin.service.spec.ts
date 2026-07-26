import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
  type ExecutionContext,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { AdminGuard } from "../common/guards/admin.guard";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { AdminService } from "./admin.service";

// Tests for AdminService (mocked Prisma) and the /admin/* guard chain
// (JwtAuthGuard -> AdminGuard, per BR-ADMIN-01/10).

const TEST_SECRET = "test-secret";

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function fakeContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe("/admin guard chain (BR-ADMIN-01/10)", () => {
  const jwtService = new JwtService({ secret: TEST_SECRET });

  it("JwtAuthGuard throws 401 when no token is provided", () => {
    const guard = new JwtAuthGuard(jwtService);
    expect(() => guard.canActivate(fakeContext({ headers: {} }))).toThrow(
      UnauthorizedException,
    );
  });

  it("AdminGuard throws 403 for a valid but non-admin token", () => {
    // Simulate JwtAuthGuard having already run: it verifies the token and
    // attaches the payload as request.user.
    const token = jwtService.sign({
      sub: "user-1",
      email: "user@example.com",
      role: "USER",
    });
    const request: any = { headers: { authorization: `Bearer ${token}` } };
    expect(new JwtAuthGuard(jwtService).canActivate(fakeContext(request))).toBe(
      true,
    );

    const error = (() => {
      try {
        new AdminGuard().canActivate(fakeContext(request));
        return null;
      } catch (e) {
        return e as ForbiddenException;
      }
    })();
    expect(error).toBeInstanceOf(ForbiddenException);
    expect(error!.getStatus()).toBe(403);
  });

  it("AdminGuard passes an ADMIN token through", () => {
    const token = jwtService.sign({
      sub: "admin-1",
      email: "admin@example.com",
      role: "ADMIN",
    });
    const request: any = { headers: { authorization: `Bearer ${token}` } };
    new JwtAuthGuard(jwtService).canActivate(fakeContext(request));
    expect(new AdminGuard().canActivate(fakeContext(request))).toBe(true);
  });
});

function makeMocks() {
  let seq = 0;
  const nextId = (prefix: string) => `${prefix}-${++seq}`;

  const users = new Map<string, any>();
  const invitations = new Map<string, any>();
  let matchCount = 0;

  function seedUser(id: string, overrides: Record<string, any> = {}) {
    const user = {
      id,
      email: `${id}@example.com`,
      name: `Name of ${id}`,
      city: "Lima",
      role: "USER",
      suspended: false,
      createdAt: new Date(),
      ...overrides,
    };
    users.set(id, user);
    return user;
  }

  function seedInvitation(id: string, overrides: Record<string, any> = {}) {
    const invitation = {
      id,
      creatorId: "creator",
      date: hoursFromNow(24),
      state: "AVAILABLE",
      restaurantId: "rest-1",
      createdAt: new Date(),
      ...overrides,
    };
    invitations.set(id, invitation);
    return invitation;
  }

  function matchesWhere(item: any, where: any = {}): boolean {
    for (const [key, condition] of Object.entries<any>(where)) {
      if (condition && typeof condition === "object" && "gt" in condition) {
        if (!(item[key] > condition.gt)) return false;
      } else if (item[key] !== condition) {
        return false;
      }
    }
    return true;
  }

  function pick(item: any, select?: Record<string, boolean>) {
    if (!select) return { ...item };
    const out: any = {};
    for (const key of Object.keys(select)) out[key] = item[key];
    return out;
  }

  const prisma = {
    user: {
      count: async () => users.size,
      findUnique: async ({ where }: any) => {
        const u = users.get(where.id);
        return u ? { ...u } : null;
      },
      findMany: async ({ where, select }: any = {}) =>
        [...users.values()]
          .filter((u) => matchesWhere(u, where))
          .map((u) => pick(u, select)),
      update: async ({ where, data }: any) => {
        const u = users.get(where.id);
        if (!u) throw new Error("Record not found");
        Object.assign(u, data);
        return { ...u };
      },
    },
    invitation: {
      count: async ({ where }: any = {}) =>
        [...invitations.values()].filter((i) => matchesWhere(i, where)).length,
      findMany: async ({ include }: any = {}) =>
        [...invitations.values()].map((inv) => {
          const out: any = { ...inv };
          if (include?.creator) {
            const creator = users.get(inv.creatorId);
            out.creator = { name: creator?.name, email: creator?.email };
          }
          if (include?.restaurant) {
            out.restaurant = { name: `Restaurant ${inv.restaurantId}` };
          }
          return out;
        }),
    },
    match: {
      count: async () => matchCount,
    },
  };

  const service = new AdminService(prisma as any);
  return {
    service,
    seedUser,
    seedInvitation,
    setMatchCount: (n: number) => (matchCount = n),
    users,
    nextId,
  };
}

describe("AdminService.getStats (BR-ADMIN-08)", () => {
  it("returns live counts; scheduledDates = CONFIRMED with a future date only", async () => {
    const { service, seedUser, seedInvitation, setMatchCount } = makeMocks();
    seedUser("u1");
    seedUser("u2");
    seedUser("u3");
    setMatchCount(2);

    seedInvitation("available", { state: "AVAILABLE" });
    seedInvitation("scheduled", { state: "CONFIRMED", date: hoursFromNow(48) });
    // CONFIRMED but past — effectively FINISHED, so NOT scheduled.
    seedInvitation("past-confirmed", {
      state: "CONFIRMED",
      date: hoursFromNow(-1),
    });
    seedInvitation("cancelled", { state: "CANCELLED" });

    expect(await service.getStats()).toEqual({
      totalUsers: 3,
      totalInvitations: 4,
      totalMatches: 2,
      scheduledDates: 1,
    });
  });
});

describe("AdminService suspend/unsuspend (BR-ADMIN-06/07/11/12)", () => {
  it("suspend then unsuspend round-trips the flag", async () => {
    const { service, seedUser, users } = makeMocks();
    seedUser("u1");

    expect(await service.suspendUser("u1")).toEqual({
      id: "u1",
      suspended: true,
    });
    expect(users.get("u1").suspended).toBe(true);

    expect(await service.unsuspendUser("u1")).toEqual({
      id: "u1",
      suspended: false,
    });
    expect(users.get("u1").suspended).toBe(false);
  });

  it("rejects suspending an ADMIN with 400 (BR-ADMIN-07/12)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("boss", { role: "ADMIN" });

    await expect(service.suspendUser("boss")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("rejects suspending/unsuspending a nonexistent user with 404 (BR-ADMIN-11)", async () => {
    const { service } = makeMocks();
    await expect(service.suspendUser("ghost")).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.unsuspendUser("ghost")).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe("AdminService.listUsers / listInvitations / getReports", () => {
  it("listUsers returns the admin summary shape including suspended flag", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("u1", { suspended: true });

    const [user] = await service.listUsers();
    expect(user).toEqual({
      id: "u1",
      name: "Name of u1",
      email: "u1@example.com",
      city: "Lima",
      role: "USER",
      suspended: true,
      createdAt: expect.any(Date),
    });
  });

  it("listInvitations reports the read-time effective state (CONFIRMED+past -> FINISHED)", async () => {
    const { service, seedUser, seedInvitation } = makeMocks();
    seedUser("creator");
    seedInvitation("inv-1", { state: "CONFIRMED", date: hoursFromNow(-2) });

    const [inv] = await service.listInvitations();
    expect(inv.state).toBe("FINISHED");
    expect(inv.creatorName).toBe("Name of creator");
    expect(inv.restaurantName).toBe("Restaurant rest-1");
  });

  it("getReports returns ONLY currently suspended users (BR-ADMIN-09)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("active");
    seedUser("banned", { suspended: true });

    const reports = await service.getReports();
    expect(reports).toEqual([
      {
        userId: "banned",
        name: "Name of banned",
        email: "banned@example.com",
        suspended: true,
      },
    ]);
  });
});