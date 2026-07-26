import { JwtService } from "@nestjs/jwt";
import { Prisma, PrismaClient } from "@prisma/client";
import * as fc from "fast-check";
import { AuthService } from "./auth.service";

// Property-based tests (fast-check) for the Auth unit.
// BR-AUTH-09 (PBT-02): JWT sign -> verify round-trip.
// BR-AUTH-10 (PBT-03): email uniqueness enforced by the DB constraint (real Postgres).
// BR-AUTH-11 (PBT-03): self-registered users always get role USER.

const TEST_SECRET = "pbt-test-secret";

// Domain-appropriate email generator, always lowercased (service normalizes anyway).
const emailArb = fc.emailAddress().map((e) => e.toLowerCase());

describe("BR-AUTH-09: JWT sign→verify round-trip (PBT-02)", () => {
  const jwtService = new JwtService({ secret: TEST_SECRET });

  it("recovers sub and email exactly for any valid payload", () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        emailArb,
        fc.constantFrom("USER", "ADMIN"),
        (sub, email, role) => {
          const token = jwtService.sign(
            { sub, email, role },
            { expiresIn: "7d" },
          );
          const decoded = jwtService.verify(token);
          expect(decoded.sub).toBe(sub);
          expect(decoded.email).toBe(email);
          expect(decoded.role).toBe(role);
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe("BR-AUTH-11: self-registration always yields role USER (PBT-03)", () => {
  function makeService() {
    const users = new Map<string, any>();
    let id = 0;
    const prisma = {
      user: {
        findUnique: async ({ where }: any) => users.get(where.email) ?? null,
        create: async ({ data }: any) => {
          const user = { id: `u-${++id}`, ...data };
          users.set(user.email, user);
          return user;
        },
      },
    };
    return new AuthService(prisma as any, new JwtService({ secret: TEST_SECRET }));
  }

  it("for any valid registration input, the created user has role USER", async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArb,
        fc.string({ minLength: 8, maxLength: 40 }),
        async (email, password) => {
          const service = makeService();
          const result = await service.register(email, password);
          expect(result.user.role).toBe("USER");
          const decoded = new JwtService({ secret: TEST_SECRET }).verify(
            result.accessToken,
          );
          expect(decoded.role).toBe("USER");
        },
      ),
      { numRuns: 25 }, // bcrypt cost 10 makes each run ~100ms
    );
  });
});

describe("BR-AUTH-10: no two users can share an email — DB unique constraint (PBT-03)", () => {
  const prisma = new PrismaClient();
  const createdIds: string[] = [];
  let runCounter = 0;

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  });

  it("a second insert with the same email is rejected with P2002", async () => {
    const runPrefix = `pbt${Date.now()}`;
    await fc.assert(
      fc.asyncProperty(emailArb, async (email) => {
        // Unique per run so generated emails never collide with existing rows.
        const uniqueEmail = `${runPrefix}x${runCounter++}.${email}`;

        const first = await prisma.user.create({
          data: { email: uniqueEmail, password: "fake-hash", role: "USER" },
        });
        createdIds.push(first.id);

        let error: unknown = null;
        try {
          const dup = await prisma.user.create({
            data: { email: uniqueEmail, password: "fake-hash", role: "USER" },
          });
          createdIds.push(dup.id); // should never happen
        } catch (e) {
          error = e;
        }

        expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
        expect(
          (error as Prisma.PrismaClientKnownRequestError).code,
        ).toBe("P2002");
      }),
      { numRuns: 10 },
    );
  });
});
