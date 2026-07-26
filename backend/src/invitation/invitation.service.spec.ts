import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import * as fc from "fast-check";
import { invitationSchema } from "shared-validation";
import { haversineDistanceKm } from "../common/geo";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import {
  computeEffectiveState,
  InvitationService,
  MAX_PENDING_REQUESTS,
} from "./invitation.service";

// Tests for InvitationService against a mocked Prisma layer, plus the shared
// invitationSchema used by POST /invitations via ZodValidationPipe.

type InvitationState =
  | "DRAFT"
  | "AVAILABLE"
  | "CLOSED"
  | "CONFIRMED"
  | "FINISHED"
  | "CANCELLED";

const ALL_STATES: InvitationState[] = [
  "DRAFT",
  "AVAILABLE",
  "CLOSED",
  "CONFIRMED",
  "FINISHED",
  "CANCELLED",
];

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function yearsAgo(years: number): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d;
}

function makeMocks() {
  let seq = 0;
  const nextId = (prefix: string) => `${prefix}-${++seq}`;

  const users = new Map<string, any>();
  const restaurants = new Map<string, any>();
  const invitations = new Map<string, any>();
  const requests = new Map<string, any>();
  const reviews = new Map<string, any>();

  // Post-Date Reviews (BR-REVIEW-05/06/07): seeds a review directly (no
  // match/respond machinery needed here — only the aggregation matters).
  function seedReview(
    id: string,
    overrides: { revieweeId: string; rating: string; reviewerId?: string; matchId?: string },
  ) {
    const review = {
      id,
      matchId: overrides.matchId ?? `match-for-${id}`,
      reviewerId: overrides.reviewerId ?? `reviewer-for-${id}`,
      createdAt: new Date(),
      ...overrides,
    };
    reviews.set(id, review);
    return review;
  }

  function seedUser(id: string, overrides: Record<string, any> = {}) {
    const user = {
      id,
      email: `${id}@example.com`,
      name: `Name of ${id}`,
      birthDate: yearsAgo(25),
      bio: null,
      hobbies: [],
      photos: ["placeholder-avatar"],
      latitude: -12.12,
      longitude: -77.03,
      suspended: false,
      openToInvite: false,
      ...overrides,
    };
    users.set(id, user);
    return user;
  }

  function seedRestaurant(id: string, overrides: Record<string, any> = {}) {
    const restaurant = {
      id,
      name: `Restaurant ${id}`,
      address: "Av. Test 123, Miraflores, Lima",
      latitude: -12.1223,
      longitude: -77.0301,
      placeId: `ChIJmock-${id}`,
      ...overrides,
    };
    restaurants.set(id, restaurant);
    return restaurant;
  }

  function seedInvitation(id: string, overrides: Record<string, any> = {}) {
    const invitation = {
      id,
      creatorId: "creator",
      date: hoursFromNow(24),
      type: "DINNER",
      restaurantId: "rest-1",
      message: null,
      state: "AVAILABLE",
      selectedRequestId: null,
      targetUserId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
    invitations.set(id, invitation);
    return invitation;
  }

  function attachInvitation(inv: any, include?: any) {
    const out = { ...inv };
    if (include?.creator) out.creator = users.get(inv.creatorId);
    if (include?.restaurant) out.restaurant = restaurants.get(inv.restaurantId);
    if (include?.requests) {
      let reqs = [...requests.values()].filter(
        (r) => r.invitationId === inv.id,
      );
      if (
        typeof include.requests === "object" &&
        include.requests.where?.status
      ) {
        reqs = reqs.filter((r) => r.status === include.requests.where.status);
      }
      out.requests = reqs.map((r) => ({ ...r }));
    }
    return out;
  }

  // Generic helper mirroring Prisma's scalar filter shapes ({not}/{in}/plain
  // equality) used across several of the mocks below.
  function matchesIdFilter(value: string, filter: any): boolean {
    if (filter === undefined) return true;
    if (typeof filter === "object" && filter !== null) {
      if ("not" in filter) return value !== filter.not;
      if ("in" in filter) return filter.in.includes(value);
    }
    return value === filter;
  }

  const prisma: any = {
    user: {
      findUnique: async ({ where }: any) => {
        const user = users.get(where.id);
        return user ? { ...user } : null;
      },
      findMany: async ({ where = {} }: any = {}) => {
        let list = [...users.values()];
        if (where.openToInvite !== undefined) {
          list = list.filter((u) => u.openToInvite === where.openToInvite);
        }
        if (where.id !== undefined) {
          list = list.filter((u) => matchesIdFilter(u.id, where.id));
        }
        return list.map((u) => ({ ...u }));
      },
    },
    restaurant: {
      findUnique: async ({ where }: any) => {
        const r = restaurants.get(where.id);
        return r ? { ...r } : null;
      },
      findMany: async () => [...restaurants.values()].map((r) => ({ ...r })),
    },
    invitation: {
      create: async ({ data }: any) => {
        const inv = {
          id: nextId("inv"),
          message: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        invitations.set(inv.id, inv);
        return { ...inv };
      },
      findUnique: async ({ where, include }: any) => {
        const inv = invitations.get(where.id);
        return inv ? attachInvitation(inv, include) : null;
      },
      findMany: async ({ where = {}, include, select }: any = {}) => {
        let list = [...invitations.values()];
        if (where.state) list = list.filter((i) => i.state === where.state);
        if (where.creatorId !== undefined) {
          list = list.filter((i) => matchesIdFilter(i.creatorId, where.creatorId));
        }
        if (where.date?.gt) {
          list = list.filter(
            (i) => i.date.getTime() > where.date.gt.getTime(),
          );
        }
        // Relational filter used by BR-ADMIN-05 (suspended creators hidden).
        if (where.creator?.suspended !== undefined) {
          list = list.filter(
            (i) =>
              (users.get(i.creatorId)?.suspended ?? false) ===
              where.creator.suspended,
          );
        }
        if (select) {
          return list.map((i) => {
            const out: any = {};
            for (const key of Object.keys(select)) {
              if (select[key]) out[key] = i[key];
            }
            return out;
          });
        }
        return list.map((i) => attachInvitation(i, include));
      },
      update: async ({ where, data }: any) => {
        const inv = invitations.get(where.id);
        if (!inv) throw new Error("Record not found");
        Object.assign(inv, data, { updatedAt: new Date() });
        return { ...inv };
      },
    },
    request: {
      create: async ({ data }: any) => {
        const duplicate = [...requests.values()].find(
          (r) =>
            r.invitationId === data.invitationId && r.userId === data.userId,
        );
        if (duplicate) {
          throw new Error(
            "Unique constraint failed on the fields: (invitationId, userId)",
          );
        }
        const request = {
          id: nextId("req"),
          status: "PENDING",
          createdAt: new Date(),
          ...data,
        };
        requests.set(request.id, request);
        return { ...request };
      },
      findUnique: async ({ where }: any) => {
        if (where.id) {
          const r = requests.get(where.id);
          return r ? { ...r } : null;
        }
        if (where.invitationId_userId) {
          const { invitationId, userId } = where.invitationId_userId;
          const r = [...requests.values()].find(
            (x) => x.invitationId === invitationId && x.userId === userId,
          );
          return r ? { ...r } : null;
        }
        return null;
      },
      findMany: async ({ where = {}, include, select, orderBy }: any = {}) => {
        let list = [...requests.values()];
        if (where.invitationId) {
          list = list.filter((r) => r.invitationId === where.invitationId);
        }
        if (where.userId) list = list.filter((r) => r.userId === where.userId);
        if (where.status) list = list.filter((r) => r.status === where.status);
        // Direct/Targeted Invitations (BR-DIRECT-05/07/08): nested filter on
        // the parent invitation's targetUserId, used by getOpenToInvite.
        if (where.invitation?.targetUserId !== undefined) {
          list = list.filter((r) => {
            const inv = invitations.get(r.invitationId);
            return (
              inv?.targetUserId != null &&
              matchesIdFilter(inv.targetUserId, where.invitation.targetUserId)
            );
          });
        }
        if (orderBy?.createdAt === "desc") {
          list = [...list].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
          );
        }
        if (select?.invitation) {
          // Only shape used in production code: select: { invitation: { select: { targetUserId: true } } }
          return list.map((r) => ({
            invitation: { targetUserId: invitations.get(r.invitationId)?.targetUserId ?? null },
          }));
        }
        return list.map((r) => {
          const out: any = { ...r };
          if (include?.user) out.user = users.get(r.userId);
          if (include?.invitation) {
            out.invitation = attachInvitation(
              invitations.get(r.invitationId),
              typeof include.invitation === "object"
                ? include.invitation.include
                : undefined,
            );
          }
          return out;
        });
      },
      findFirst: async ({ where = {} }: any = {}) => {
        let list = [...requests.values()];
        if (where.status) list = list.filter((r) => r.status === where.status);
        if (where.invitation?.targetUserId !== undefined) {
          list = list.filter((r) => {
            const inv = invitations.get(r.invitationId);
            return inv?.targetUserId === where.invitation.targetUserId;
          });
        }
        return list.length > 0 ? { ...list[0] } : null;
      },
      count: async ({ where = {} }: any = {}) => {
        let list = [...requests.values()];
        if (where.invitationId) {
          list = list.filter((r) => r.invitationId === where.invitationId);
        }
        if (where.status) list = list.filter((r) => r.status === where.status);
        return list.length;
      },
    },
    // Post-Date Reviews (BR-REVIEW-05/06/07): only findMany-by-revieweeId is
    // exercised here, via getRatingSummary (shared with match.service.spec.ts).
    review: {
      findMany: async ({ where = {} }: any = {}) => {
        let list = [...reviews.values()];
        if (where.revieweeId) {
          list = list.filter((r) => r.revieweeId === where.revieweeId);
        }
        return list.map((r) => ({ rating: r.rating }));
      },
    },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(prisma),
  };

  const service = new InvitationService(prisma);
  return {
    service,
    prisma,
    users,
    restaurants,
    invitations,
    requests,
    reviews,
    seedUser,
    seedRestaurant,
    seedInvitation,
    seedReview,
  };
}

const createPipe = new ZodValidationPipe(invitationSchema);

const validInput = () => ({
  date: hoursFromNow(24).toISOString(),
  type: "DINNER",
  restaurantId: "rest-1",
  message: "Join me for dinner!",
});

describe("invitationSchema (BR-INV-01..04)", () => {
  it("accepts a valid future-dated invitation and coerces date to a Date", () => {
    const parsed = createPipe.transform(validInput()) as any;
    expect(parsed.date).toBeInstanceOf(Date);
    expect(parsed.type).toBe("DINNER");
    expect(parsed.restaurantId).toBe("rest-1");
  });

  it("rejects a past date (BR-INV-01)", () => {
    const past = { ...validInput(), date: hoursFromNow(-1).toISOString() };
    expect(() => createPipe.transform(past)).toThrow(BadRequestException);
  });

  it("rejects a missing or invalid type (BR-INV-02)", () => {
    expect(() =>
      createPipe.transform({ ...validInput(), type: "BREAKFAST" }),
    ).toThrow(BadRequestException);
    const noType: any = validInput();
    delete noType.type;
    expect(() => createPipe.transform(noType)).toThrow(BadRequestException);
  });

  it("rejects a missing restaurantId (BR-INV-03)", () => {
    const noRestaurant: any = validInput();
    delete noRestaurant.restaurantId;
    expect(() => createPipe.transform(noRestaurant)).toThrow(
      BadRequestException,
    );
  });

  it("accepts an omitted message and rejects one over 300 chars (BR-INV-04)", () => {
    const noMessage: any = validInput();
    delete noMessage.message;
    expect(createPipe.transform(noMessage)).toBeTruthy();
    expect(() =>
      createPipe.transform({ ...validInput(), message: "x".repeat(301) }),
    ).toThrow(BadRequestException);
  });
});

describe("haversineDistanceKm", () => {
  it("distance from a point to itself is 0", () => {
    expect(haversineDistanceKm(-12.12, -77.03, -12.12, -77.03)).toBe(0);
  });

  it("is symmetric and non-negative (property)", () => {
    const coord = fc.record({
      lat: fc.double({ min: -90, max: 90, noNaN: true }),
      lng: fc.double({ min: -180, max: 180, noNaN: true }),
    });
    fc.assert(
      fc.property(coord, coord, (a, b) => {
        const ab = haversineDistanceKm(a.lat, a.lng, b.lat, b.lng);
        const ba = haversineDistanceKm(b.lat, b.lng, a.lat, a.lng);
        expect(ab).toBeGreaterThanOrEqual(0);
        expect(ab).toBeCloseTo(ba, 9);
      }),
      { numRuns: 100 },
    );
  });

  it("Miraflores to Barranco is roughly 3-4 km", () => {
    const km = haversineDistanceKm(-12.1223, -77.0301, -12.1497, -77.0219);
    expect(km).toBeGreaterThan(2);
    expect(km).toBeLessThan(5);
  });
});

describe("InvitationService.create (BR-INV-01/03/05)", () => {
  it("creates an invitation in AVAILABLE state with a future date", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");

    const data = createPipe.transform(validInput()) as any;
    const result = await service.create("creator", data);

    expect(result.state).toBe("AVAILABLE");
    expect(result.restaurant.id).toBe("rest-1");
    expect(result.message).toBe("Join me for dinner!");
  });

  it("rejects an unknown restaurantId (BR-INV-03)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("creator");

    const data = createPipe.transform(validInput()) as any;
    await expect(service.create("creator", data)).rejects.toThrow(
      BadRequestException,
    );
  });

  it("rejects a past date at the service level too (BR-INV-01)", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");

    await expect(
      service.create("creator", {
        date: hoursFromNow(-2),
        type: "DINNER",
        restaurantId: "rest-1",
      } as any),
    ).rejects.toThrow(BadRequestException);
  });
});

describe("InvitationService.getAvailable (BR-INV-11)", () => {
  it("excludes own invitations, past-dated ones, and non-AVAILABLE states", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("viewer");
    seedUser("other");
    seedRestaurant("rest-1");

    seedInvitation("own", { creatorId: "viewer" });
    seedInvitation("past", { creatorId: "other", date: hoursFromNow(-1) });
    seedInvitation("closed", { creatorId: "other", state: "CLOSED" });
    seedInvitation("cancelled", { creatorId: "other", state: "CANCELLED" });
    seedInvitation("good", { creatorId: "other" });

    const feed = await service.getAvailable("viewer");
    expect(feed.map((i: any) => i.id)).toEqual(["good"]);
  });

  it("excludes invitations from suspended creators (BR-ADMIN-05), and restores them on unsuspend", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("viewer");
    const banned = seedUser("banned", { suspended: true });
    seedUser("active");
    seedRestaurant("rest-1");

    seedInvitation("from-banned", { creatorId: "banned" });
    seedInvitation("from-active", { creatorId: "active" });

    const feed = await service.getAvailable("viewer");
    expect(feed.map((i: any) => i.id)).toEqual(["from-active"]);

    // Unsuspending the creator brings the (still date-valid) invitation back.
    banned.suspended = false;
    const restored = await service.getAvailable("viewer");
    expect(restored.map((i: any) => i.id).sort()).toEqual([
      "from-active",
      "from-banned",
    ]);
  });

  it("includes creator summary (computed age) and distance from viewer coords", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("viewer", { latitude: -12.1223, longitude: -77.0301 });
    seedUser("other", { birthDate: yearsAgo(30) });
    seedRestaurant("rest-1", { latitude: -12.1497, longitude: -77.0219 });
    seedInvitation("inv-1", { creatorId: "other" });

    const [card] = (await service.getAvailable("viewer")) as any[];
    expect(card.creator.age).toBe(30);
    expect(card.creator.name).toBe("Name of other");
    expect(card.distanceKm).toBeGreaterThan(2);
    expect(card.distanceKm).toBeLessThan(5);
  });

  it("includes creator bio, profession, and hobbies in the creator summary", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("viewer");
    seedUser("other", {
      bio: "Loves long walks and good coffee.",
      profession: "Architect",
      hobbies: ["Hiking", "Photography"],
    });
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "other" });

    const [card] = (await service.getAvailable("viewer")) as any[];
    expect(card.creator.bio).toBe("Loves long walks and good coffee.");
    expect(card.creator.profession).toBe("Architect");
    expect(card.creator.hobbies).toEqual(["Hiking", "Photography"]);
  });
});

describe("InvitationService.requestToJoin (BR-INV-06/07/13/14/17/18/19)", () => {
  function setup() {
    const mocks = makeMocks();
    mocks.seedUser("creator");
    mocks.seedRestaurant("rest-1");
    mocks.seedInvitation("inv-1", { creatorId: "creator" });
    return mocks;
  }

  it("succeeds for a valid target and creates a PENDING request", async () => {
    const mocks = setup();
    mocks.seedUser("user-b");

    const result = await mocks.service.requestToJoin("inv-1", "user-b");
    expect(result.status).toBe("PENDING");
    expect(result.invitationState).toBe("AVAILABLE");
    expect(result.pendingRequestCount).toBe(1);
  });

  it("rejects requesting your own invitation (BR-INV-18)", async () => {
    const mocks = setup();
    await expect(
      mocks.service.requestToJoin("inv-1", "creator"),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects a duplicate pending request with 409 (BR-INV-19)", async () => {
    const mocks = setup();
    mocks.seedUser("user-b");
    await mocks.service.requestToJoin("inv-1", "user-b");
    await expect(
      mocks.service.requestToJoin("inv-1", "user-b"),
    ).rejects.toThrow(ConflictException);
  });

  it("rejects requests against a non-AVAILABLE invitation (BR-INV-17)", async () => {
    const mocks = setup();
    mocks.seedUser("user-b");
    for (const state of ["CLOSED", "CONFIRMED", "CANCELLED"]) {
      mocks.invitations.get("inv-1").state = state;
      await expect(
        mocks.service.requestToJoin("inv-1", "user-b"),
      ).rejects.toThrow(BadRequestException);
    }
  });

  it("auto-transitions the invitation to CLOSED on the 4th request (BR-INV-07)", async () => {
    const mocks = setup();
    for (let i = 1; i <= 4; i++) {
      mocks.seedUser(`user-${i}`);
      const result = await mocks.service.requestToJoin("inv-1", `user-${i}`);
      expect(result.invitationState).toBe(i < 4 ? "AVAILABLE" : "CLOSED");
    }
    expect(mocks.invitations.get("inv-1").state).toBe("CLOSED");
  });

  it("rejects a 5th request against the now-CLOSED invitation", async () => {
    const mocks = setup();
    for (let i = 1; i <= 4; i++) {
      mocks.seedUser(`user-${i}`);
      await mocks.service.requestToJoin("inv-1", `user-${i}`);
    }
    mocks.seedUser("user-5");
    await expect(
      mocks.service.requestToJoin("inv-1", "user-5"),
    ).rejects.toThrow(BadRequestException);
    expect(
      [...mocks.requests.values()].filter((r) => r.status === "PENDING").length,
    ).toBe(4);
  });
});

describe("InvitationService.getRequests isSelected (BR-INV-08/20)", () => {
  it("marks no request as isSelected before any selection, and exactly the chosen one after", async () => {
    const mocks = makeMocks();
    mocks.seedUser("creator");
    mocks.seedUser("user-a");
    mocks.seedUser("user-b");
    mocks.seedRestaurant("rest-1");
    mocks.seedInvitation("inv-1", { creatorId: "creator" });

    const reqA = await mocks.service.requestToJoin("inv-1", "user-a");
    const reqB = await mocks.service.requestToJoin("inv-1", "user-b");

    const before = await mocks.service.getRequests("inv-1", "creator");
    expect(before.every((r: any) => r.isSelected === false)).toBe(true);

    await mocks.service.selectRequest("inv-1", "creator", reqA.id);

    const after = await mocks.service.getRequests("inv-1", "creator");
    const a = after.find((r: any) => r.requestId === reqA.id)!;
    const b = after.find((r: any) => r.requestId === reqB.id)!;
    expect(a.isSelected).toBe(true);
    expect(b.isSelected).toBe(false);
    expect(after.filter((r: any) => r.isSelected).length).toBe(1);
  });
});

describe("InvitationService.selectRequest (BR-INV-08/20)", () => {
  async function setupWithRequest() {
    const mocks = makeMocks();
    mocks.seedUser("creator");
    mocks.seedUser("user-b");
    mocks.seedRestaurant("rest-1");
    mocks.seedInvitation("inv-1", { creatorId: "creator" });
    const request = await mocks.service.requestToJoin("inv-1", "user-b");
    return { ...mocks, requestId: request.id };
  }

  it("owner selecting a pending request transitions AVAILABLE -> CLOSED", async () => {
    const mocks = await setupWithRequest();
    const result = await mocks.service.selectRequest(
      "inv-1",
      "creator",
      mocks.requestId,
    );
    expect(result.state).toBe("CLOSED");
    expect(result.selectedRequestId).toBe(mocks.requestId);
    expect(mocks.invitations.get("inv-1").state).toBe("CLOSED");
    // The chosen request stays PENDING — accept/reject is Unit 4's flow.
    expect(mocks.requests.get(mocks.requestId).status).toBe("PENDING");
  });

  it("non-owner select is rejected with 403 (BR-INV-20)", async () => {
    const mocks = await setupWithRequest();
    await expect(
      mocks.service.selectRequest("inv-1", "user-b", mocks.requestId),
    ).rejects.toThrow(ForbiddenException);
  });

  it("selecting a request from a different invitation is rejected (BR-INV-20)", async () => {
    const mocks = await setupWithRequest();
    mocks.seedInvitation("inv-2", { creatorId: "creator" });
    await expect(
      mocks.service.selectRequest("inv-2", "creator", mocks.requestId),
    ).rejects.toThrow(BadRequestException);
  });
});

describe("InvitationService.getMyRequests", () => {
  it("returns all of a user's requests newest first with correct isSelected flags, and an empty array for a user with none", async () => {
    const mocks = makeMocks();
    mocks.seedUser("requester", { birthDate: yearsAgo(28) });
    mocks.seedUser("host-a", { birthDate: yearsAgo(31) });
    mocks.seedUser("host-b", { birthDate: yearsAgo(27) });
    mocks.seedRestaurant("rest-1");
    mocks.seedRestaurant("rest-2", { name: "Restaurant rest-2" });
    mocks.seedInvitation("inv-a", {
      creatorId: "host-a",
      restaurantId: "rest-1",
    });
    mocks.seedInvitation("inv-b", {
      creatorId: "host-b",
      restaurantId: "rest-2",
      type: "LUNCH",
    });

    // Seed requests directly with explicit createdAt so ordering is testable.
    mocks.requests.set("req-old", {
      id: "req-old",
      invitationId: "inv-a",
      userId: "requester",
      status: "PENDING",
      createdAt: new Date("2026-07-01T12:00:00Z"),
    });
    mocks.requests.set("req-new", {
      id: "req-new",
      invitationId: "inv-b",
      userId: "requester",
      status: "PENDING",
      createdAt: new Date("2026-07-10T12:00:00Z"),
    });
    // Noise: someone else's request must never leak into the result.
    mocks.requests.set("req-other", {
      id: "req-other",
      invitationId: "inv-a",
      userId: "host-b",
      status: "PENDING",
      createdAt: new Date("2026-07-05T12:00:00Z"),
    });
    // Host B selected the requester on inv-b (Unit 4's selection marker).
    mocks.invitations.get("inv-b").selectedRequestId = "req-new";

    const result = await mocks.service.getMyRequests("requester");

    expect(result.map((r: any) => r.requestId)).toEqual(["req-new", "req-old"]);
    expect(result[0].isSelected).toBe(true);
    expect(result[1].isSelected).toBe(false);
    expect(result[0].invitation.creator).toEqual({
      name: "Name of host-b",
      age: 27,
      photos: ["placeholder-avatar"],
    });
    expect(result[0].invitation.restaurant.name).toBe("Restaurant rest-2");
    expect(result[0].invitation.type).toBe("LUNCH");
    expect(result[1].invitation.creator.age).toBe(31);
    expect(result[0].status).toBe("PENDING");
    // Neither of these is a direct invitation (BR-DIRECT-12).
    expect(result[0].isDirect).toBe(false);
    expect(result[1].isDirect).toBe(false);

    // A user with no requests gets an empty array.
    expect(await mocks.service.getMyRequests("host-a")).toEqual([]);
  });
});

describe("InvitationService.cancel (BR-INV-12/21)", () => {
  it("owner can cancel from CONFIRMED (BR-INV-12)", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "creator", state: "CONFIRMED" });

    const result = await service.cancel("inv-1", "creator");
    expect(result.state).toBe("CANCELLED");
  });

  it("owner can cancel from AVAILABLE and CLOSED too", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");
    for (const state of ["AVAILABLE", "CLOSED"]) {
      seedInvitation(`inv-${state}`, { creatorId: "creator", state });
      const result = await service.cancel(`inv-${state}`, "creator");
      expect(result.state).toBe("CANCELLED");
    }
  });

  it("non-owner cancel is rejected with 403 (BR-INV-21)", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("creator");
    seedUser("intruder");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "creator" });

    await expect(service.cancel("inv-1", "intruder")).rejects.toThrow(
      ForbiddenException,
    );
  });
});

describe("Read-time FINISHED computation (BR-INV-10)", () => {
  it("a CONFIRMED invitation with a past date reads as FINISHED and persists", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation, invitations } =
      makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", {
      creatorId: "creator",
      state: "CONFIRMED",
      date: hoursFromNow(-2),
    });

    const detail = await service.getById("inv-1", "creator");
    expect(detail.state).toBe("FINISHED");
    // Lazy transition persisted on read
    expect(invitations.get("inv-1").state).toBe("FINISHED");

    const mine = await service.getMine("creator");
    expect(mine[0].state).toBe("FINISHED");
  });

  it("a CONFIRMED invitation with a future date still reads as CONFIRMED", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "creator", state: "CONFIRMED" });

    const detail = await service.getById("inv-1", "creator");
    expect(detail.state).toBe("CONFIRMED");
  });

  it("getById reports isOwner and myRequest correctly", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("creator");
    seedUser("user-b");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "creator" });

    await service.requestToJoin("inv-1", "user-b");

    const ownerView = await service.getById("inv-1", "creator");
    expect(ownerView.isOwner).toBe(true);
    expect(ownerView.pendingRequestCount).toBe(1);

    const requesterView = await service.getById("inv-1", "user-b");
    expect(requesterView.isOwner).toBe(false);
    expect(requesterView.myRequest?.status).toBe("PENDING");
  });
});

describe("Property-based invariants (PBT-03)", () => {
  it("BR-INV-15: never more than 4 PENDING requests; attempts after the 4th are rejected", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 6 }), async (attempts) => {
        const mocks = makeMocks();
        mocks.seedUser("creator");
        mocks.seedRestaurant("rest-1");
        mocks.seedInvitation("inv-1", { creatorId: "creator" });

        let rejectedAfterFourth = 0;
        for (let i = 1; i <= attempts; i++) {
          mocks.seedUser(`user-${i}`);
          try {
            await mocks.service.requestToJoin("inv-1", `user-${i}`);
            // Attempts past the 4th must never succeed
            expect(i).toBeLessThanOrEqual(MAX_PENDING_REQUESTS);
          } catch (error) {
            expect(error).toBeInstanceOf(BadRequestException);
            expect(i).toBeGreaterThan(MAX_PENDING_REQUESTS);
            rejectedAfterFourth++;
          }
        }

        const pending = [...mocks.requests.values()].filter(
          (r) => r.status === "PENDING",
        ).length;
        expect(pending).toBeLessThanOrEqual(MAX_PENDING_REQUESTS);
        expect(pending).toBe(Math.min(attempts, MAX_PENDING_REQUESTS));
        expect(rejectedAfterFourth).toBe(
          Math.max(0, attempts - MAX_PENDING_REQUESTS),
        );
        if (attempts >= MAX_PENDING_REQUESTS) {
          expect(mocks.invitations.get("inv-1").state).toBe("CLOSED");
        }
      }),
      { numRuns: 50 },
    );
  });

  it("BR-INV-16: FINISHED is only ever produced from CONFIRMED by the read-time computation", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...ALL_STATES),
        fc.integer({ min: -1000, max: 1000 }), // offset in hours from now
        (state, offsetHours) => {
          const date = hoursFromNow(offsetHours);
          const result = computeEffectiveState(state, date);

          if (result === "FINISHED") {
            // Only two ways to read FINISHED: it was already FINISHED, or it
            // was CONFIRMED with a past date. Never from any other state.
            expect(
              state === "FINISHED" ||
                (state === "CONFIRMED" && date.getTime() < Date.now()),
            ).toBe(true);
          }
          if (state !== "CONFIRMED") {
            // No transition at all except CONFIRMED -> FINISHED
            expect(result).toBe(state);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe("InvitationService.create — direct/targeted invitations (BR-DIRECT-03..07)", () => {
  function directInput(targetUserId: string, overrides: Record<string, any> = {}) {
    return {
      date: hoursFromNow(24),
      type: "DINNER",
      restaurantId: "rest-1",
      message: "Let's go!",
      targetUserId,
      ...overrides,
    } as any;
  }

  it("auto-closes and auto-selects a single request in one step (BR-DIRECT-06)", async () => {
    const { service, seedUser, seedRestaurant, invitations, requests } =
      makeMocks();
    seedUser("creator");
    seedUser("target", { openToInvite: true });
    seedRestaurant("rest-1");

    const result = await service.create("creator", directInput("target"));

    expect(result.state).toBe("CLOSED");

    const stored = invitations.get(result.id);
    expect(stored.state).toBe("CLOSED");
    expect(stored.targetUserId).toBe("target");
    expect(stored.selectedRequestId).toBeTruthy();

    const createdRequests = [...requests.values()].filter(
      (r) => r.invitationId === result.id,
    );
    expect(createdRequests).toHaveLength(1);
    expect(createdRequests[0].userId).toBe("target");
    expect(createdRequests[0].status).toBe("PENDING");
    expect(stored.selectedRequestId).toBe(createdRequests[0].id);
  });

  it("rejects targeting a user who hasn't opted in (BR-DIRECT-03)", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator");
    seedUser("target", { openToInvite: false });
    seedRestaurant("rest-1");

    await expect(
      service.create("creator", directInput("target")),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects targeting a nonexistent user (BR-DIRECT-03)", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");

    await expect(
      service.create("creator", directInput("ghost")),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects targeting yourself (BR-DIRECT-04)", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator", { openToInvite: true });
    seedRestaurant("rest-1");

    await expect(
      service.create("creator", directInput("creator")),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects a second direct invitation targeting someone with a pending one (BR-DIRECT-05)", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator-a");
    seedUser("creator-b");
    seedUser("target", { openToInvite: true });
    seedRestaurant("rest-1");

    await service.create("creator-a", directInput("target"));

    await expect(
      service.create("creator-b", directInput("target")),
    ).rejects.toThrow(ConflictException);
  });

  it("normal (non-targeted) creation is completely unchanged", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("creator");
    seedRestaurant("rest-1");

    const result = await service.create("creator", {
      date: hoursFromNow(24),
      type: "DINNER",
      restaurantId: "rest-1",
    } as any);

    expect(result.state).toBe("AVAILABLE");
  });
});

describe("InvitationService.getOpenToInvite (BR-DIRECT-08/09)", () => {
  it("returns only opted-in users, excluding the viewer", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("viewer");
    seedUser("opted-in", { openToInvite: true });
    seedUser("opted-out", { openToInvite: false });

    const feed = await service.getOpenToInvite("viewer");
    expect(feed.map((u: any) => u.id)).toEqual(["opted-in"]);
  });

  it("never includes the viewer even if they themselves are opted in", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("viewer", { openToInvite: true });
    seedUser("other", { openToInvite: true });

    const feed = await service.getOpenToInvite("viewer");
    expect(feed.map((u: any) => u.id)).toEqual(["other"]);
  });

  it("excludes a user with their own currently AVAILABLE invitation", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("viewer");
    seedUser("host", { openToInvite: true });
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "host", state: "AVAILABLE" });

    const feed = await service.getOpenToInvite("viewer");
    expect(feed).toEqual([]);
  });

  it("a targeted user disappears from open-to-invite for a third viewer once targeted (BR-DIRECT-05/07/08)", async () => {
    const { service, seedUser, seedRestaurant } = makeMocks();
    seedUser("inviter");
    seedUser("target", { openToInvite: true });
    seedUser("viewer-c");
    seedRestaurant("rest-1");

    expect(
      (await service.getOpenToInvite("viewer-c")).map((u: any) => u.id),
    ).toEqual(["target"]);

    await service.create(
      "inviter",
      {
        date: hoursFromNow(24),
        type: "DINNER",
        restaurantId: "rest-1",
        targetUserId: "target",
      } as any,
    );

    expect(
      (await service.getOpenToInvite("viewer-c")).map((u: any) => u.id),
    ).toEqual([]);
  });

  it("includes age, bio, profession, hobbies, and distance (BR-DIRECT-09)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("viewer", { latitude: -12.1223, longitude: -77.0301 });
    seedUser("candidate", {
      openToInvite: true,
      birthDate: yearsAgo(29),
      bio: "Loves tacos",
      profession: "Designer",
      hobbies: ["Reading"],
      latitude: -12.1497,
      longitude: -77.0219,
    });

    const [card] = await service.getOpenToInvite("viewer");
    expect(card.age).toBe(29);
    expect(card.bio).toBe("Loves tacos");
    expect(card.profession).toBe("Designer");
    expect(card.hobbies).toEqual(["Reading"]);
    expect(card.distanceKm).toBeGreaterThan(2);
    expect(card.distanceKm).toBeLessThan(5);
  });
});

// Post-Date Reviews (BR-REVIEW-05/06/07): ratingSummary attached to every
// public-profile-facing response, reusing the one shared aggregation helper.
describe("ratingSummary attached to public-profile responses", () => {
  it("getAvailable's creator shows the dominant rating and total for a reviewed creator", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation, seedReview } =
      makeMocks();
    seedUser("viewer");
    seedUser("other");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "other" });
    seedReview("r1", { revieweeId: "other", rating: "EXCELLENT" });
    seedReview("r2", { revieweeId: "other", rating: "EXCELLENT" });
    seedReview("r3", { revieweeId: "other", rating: "BAD" });

    const [card] = (await service.getAvailable("viewer")) as any[];
    expect(card.creator.ratingSummary).toEqual({
      dominantRating: "EXCELLENT",
      totalRatings: 3,
    });
  });

  it("getAvailable's creator shows no rating summary data when unreviewed (BR-REVIEW-07)", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation } = makeMocks();
    seedUser("viewer");
    seedUser("other");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "other" });

    const [card] = (await service.getAvailable("viewer")) as any[];
    expect(card.creator.ratingSummary).toEqual({
      dominantRating: null,
      totalRatings: 0,
    });
  });

  it("getOpenToInvite's candidates show their rating summary", async () => {
    const { service, seedUser, seedReview } = makeMocks();
    seedUser("viewer");
    seedUser("candidate", { openToInvite: true });
    seedReview("r1", { revieweeId: "candidate", rating: "NORMAL" });
    seedReview("r2", { revieweeId: "candidate", rating: "NORMAL" });
    seedReview("r3", { revieweeId: "candidate", rating: "BAD" });

    const [card] = (await service.getOpenToInvite("viewer")) as any[];
    expect(card.ratingSummary).toEqual({
      dominantRating: "NORMAL",
      totalRatings: 3,
    });
  });

  it("getById's creator shows their rating summary to a non-owner viewer", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation, seedReview } =
      makeMocks();
    seedUser("creator");
    seedUser("viewer");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "creator" });
    seedReview("r1", { revieweeId: "creator", rating: "EXCELLENT" });

    const detail = await service.getById("inv-1", "viewer");
    expect((detail.creator as any).ratingSummary).toEqual({
      dominantRating: "EXCELLENT",
      totalRatings: 1,
    });
  });

  it("getRequests shows each requester's rating summary to the owner", async () => {
    const { service, seedUser, seedRestaurant, seedInvitation, seedReview } =
      makeMocks();
    seedUser("creator");
    seedUser("requester-a");
    seedUser("requester-b");
    seedRestaurant("rest-1");
    seedInvitation("inv-1", { creatorId: "creator" });
    await service.requestToJoin("inv-1", "requester-a");
    await service.requestToJoin("inv-1", "requester-b");
    seedReview("r1", { revieweeId: "requester-a", rating: "BAD" });

    const requests = await service.getRequests("inv-1", "creator");
    const a = requests.find((r: any) => r.requester.id === "requester-a")!;
    const b = requests.find((r: any) => r.requester.id === "requester-b")!;
    expect((a.requester as any).ratingSummary).toEqual({
      dominantRating: "BAD",
      totalRatings: 1,
    });
    expect((b.requester as any).ratingSummary).toEqual({
      dominantRating: null,
      totalRatings: 0,
    });
  });
});