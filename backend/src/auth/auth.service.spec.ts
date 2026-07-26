import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { AuthService } from "./auth.service";

// Example-based tests for AuthService against a mocked Prisma layer.

const TEST_SECRET = "test-secret";

type MockUser = {
  id: string;
  email: string;
  password: string;
  role: string;
  suspended?: boolean;
};

function makeMocks() {
  const users = new Map<string, MockUser>();
  let idCounter = 0;

  const prisma = {
    user: {
      findUnique: jest.fn(async ({ where }: { where: { email: string } }) => {
        return users.get(where.email) ?? null;
      }),
      create: jest.fn(async ({ data }: { data: Omit<MockUser, "id"> }) => {
        const user: MockUser = { id: `user-${++idCounter}`, ...data };
        users.set(user.email, user);
        return user;
      }),
    },
  };

  const jwtService = new JwtService({ secret: TEST_SECRET });
  const service = new AuthService(prisma as any, jwtService);
  return { prisma, jwtService, service, users };
}

describe("AuthService (example-based)", () => {
  it("registers a new user: returns tokens and safe user shape, role USER, no password", async () => {
    const { service, jwtService } = makeMocks();

    const result = await service.register("Alice@Example.com", "password123");

    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.refreshToken).toEqual(expect.any(String));
    // BR-AUTH-02: email stored lowercased
    expect(result.user.email).toBe("alice@example.com");
    // BR-AUTH-11
    expect(result.user.role).toBe("USER");
    // BR-AUTH-04: never return the password/hash
    expect(result.user).not.toHaveProperty("password");

    // BR-AUTH-08: payload shape { sub, email, role }
    const decoded = jwtService.verify(result.accessToken);
    expect(decoded.sub).toBe(result.user.id);
    expect(decoded.email).toBe("alice@example.com");
    expect(decoded.role).toBe("USER");
  });

  it("hashes the password with bcrypt (never stores plaintext)", async () => {
    const { service, prisma } = makeMocks();
    await service.register("bob@example.com", "password123");

    const stored = prisma.user.create.mock.calls[0][0].data.password;
    expect(stored).not.toBe("password123");
    expect(stored).toMatch(/^\$2[aby]\$10\$/); // BR-AUTH-04: bcrypt, cost 10
    expect(await bcrypt.compare("password123", stored)).toBe(true);
  });

  it("throws 409 ConflictException on duplicate email registration (BR-AUTH-12)", async () => {
    const { service } = makeMocks();
    await service.register("carol@example.com", "password123");

    await expect(
      service.register("carol@example.com", "otherpassword"),
    ).rejects.toThrow(ConflictException);
    // Case-insensitive duplicate too (BR-AUTH-02)
    await expect(
      service.register("CAROL@example.com", "otherpassword"),
    ).rejects.toThrow(ConflictException);
  });

  it("logs in with correct credentials", async () => {
    const { service } = makeMocks();
    const reg = await service.register("dave@example.com", "password123");

    const result = await service.login("Dave@Example.com", "password123");
    expect(result.user.id).toBe(reg.user.id);
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.refreshToken).toEqual(expect.any(String));
    expect(result.user).not.toHaveProperty("password");
  });

  it("throws 401 on wrong password (BR-AUTH-14)", async () => {
    const { service } = makeMocks();
    await service.register("erin@example.com", "password123");

    await expect(
      service.login("erin@example.com", "wrongpassword"),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("nonexistent email and wrong password produce the SAME 401 message (BR-AUTH-05)", async () => {
    const { service } = makeMocks();
    await service.register("frank@example.com", "password123");

    const wrongPasswordError = await service
      .login("frank@example.com", "wrongpassword")
      .catch((e) => e);
    const noSuchUserError = await service
      .login("nobody@example.com", "whatever123")
      .catch((e) => e);

    expect(wrongPasswordError).toBeInstanceOf(UnauthorizedException);
    expect(noSuchUserError).toBeInstanceOf(UnauthorizedException);
    expect(wrongPasswordError.message).toBe(noSuchUserError.message);
    expect(wrongPasswordError.getStatus()).toBe(401);
    expect(noSuchUserError.getStatus()).toBe(401);
  });

  it("rejects a suspended user's CORRECT credentials with the distinct 'Account suspended' message (BR-ADMIN-04)", async () => {
    const { service, users } = makeMocks();
    await service.register("henry@example.com", "password123");
    users.get("henry@example.com")!.suspended = true;

    const error = await service
      .login("henry@example.com", "password123")
      .catch((e) => e);

    expect(error).toBeInstanceOf(UnauthorizedException);
    expect(error.getStatus()).toBe(401);
    // Distinct from the generic invalid-credentials message: the caller
    // proved account ownership, so this is not an enumeration risk.
    expect(error.message).toBe("Account suspended");
    expect(error.message).not.toBe("Invalid email or password");

    // Unsuspending restores login (BR-ADMIN-06 round trip).
    users.get("henry@example.com")!.suspended = false;
    const result = await service.login("henry@example.com", "password123");
    expect(result.accessToken).toEqual(expect.any(String));
  });

  it("refresh with a valid refresh token issues a new access token (BR-AUTH-07)", async () => {
    const { service, jwtService } = makeMocks();
    const reg = await service.register("grace@example.com", "password123");

    const result = await service.refreshToken(reg.refreshToken);
    expect(result).toEqual({ accessToken: expect.any(String) });

    const decoded = jwtService.verify(result.accessToken);
    expect(decoded.sub).toBe(reg.user.id);
    expect(decoded.email).toBe("grace@example.com");

    // No rotation: the same refresh token works again
    const again = await service.refreshToken(reg.refreshToken);
    expect(again.accessToken).toEqual(expect.any(String));
  });

  it("refresh with an invalid token throws 401 (BR-AUTH-15)", async () => {
    const { service } = makeMocks();
    await expect(service.refreshToken("not-a-jwt")).rejects.toThrow(
      UnauthorizedException,
    );

    // Token signed with a different secret is also rejected
    const foreign = new JwtService({ secret: "other-secret" }).sign(
      { sub: "x", email: "x@example.com", role: "USER" },
      { expiresIn: "30d" },
    );
    await expect(service.refreshToken(foreign)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
