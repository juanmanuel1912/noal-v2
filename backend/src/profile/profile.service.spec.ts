import { BadRequestException } from "@nestjs/common";
import * as fc from "fast-check";
import { computeAge, profileSchema } from "shared-validation";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { PLACEHOLDER_PHOTO, ProfileService } from "./profile.service";

// Tests for ProfileService against a mocked Prisma layer, plus the
// profileSchema validation used by PATCH /profile/onboard via ZodValidationPipe.

type MockUser = {
  id: string;
  email: string;
  password: string;
  name: string | null;
  birthDate: Date | null;
  gender: string | null;
  hobbies: string[];
  bio: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  photos: string[];
  profession: string | null;
  isOnboarded: boolean;
  openToInvite: boolean;
};

function makeMocks() {
  const users = new Map<string, MockUser>();

  function seedUser(id: string): MockUser {
    const user: MockUser = {
      id,
      email: `${id}@example.com`,
      password: "$2b$10$hashedhashedhashedhashed",
      name: null,
      birthDate: null,
      gender: null,
      hobbies: [],
      bio: null,
      city: null,
      latitude: null,
      longitude: null,
      photos: [],
      profession: null,
      isOnboarded: false,
      openToInvite: false,
    };
    users.set(id, user);
    return user;
  }

  const prisma = {
    user: {
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) => {
        return users.get(where.id) ?? null;
      }),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<MockUser>;
        }) => {
          const user = users.get(where.id);
          if (!user) throw new Error("Record not found");
          Object.assign(user, data);
          return { ...user };
        },
      ),
    },
  };

  const service = new ProfileService(prisma as any);
  return { prisma, service, users, seedUser };
}

function yearsAgo(years: number, extraDays = 0): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setDate(d.getDate() + extraDays);
  d.setHours(0, 0, 0, 0);
  return d;
}

const validOnboarding = {
  name: "Alice",
  birthDate: yearsAgo(25).toISOString(),
  gender: "female",
  hobbies: ["Music", "Travel"],
  bio: "Hi there",
  city: "Bogotá",
  latitude: 4.711,
  longitude: -74.0721,
};

const onboardPipe = new ZodValidationPipe(profileSchema);

describe("profileSchema (onboarding validation)", () => {
  it("accepts valid onboarding data and coerces birthDate to a Date", () => {
    const parsed = onboardPipe.transform(validOnboarding) as any;
    expect(parsed.birthDate).toBeInstanceOf(Date);
    expect(parsed.name).toBe("Alice");
  });

  it("rejects a birthDate making the user under 18 with a 400 (BR-PROF-02/15)", () => {
    const under18 = { ...validOnboarding, birthDate: yearsAgo(17).toISOString() };
    expect(() => onboardPipe.transform(under18)).toThrow(BadRequestException);

    // Just one day short of the 18th birthday is still rejected
    const oneDayShort = {
      ...validOnboarding,
      birthDate: yearsAgo(18, 1).toISOString(),
    };
    expect(() => onboardPipe.transform(oneDayShort)).toThrow(
      BadRequestException,
    );
  });

  it("rejects missing required fields (BR-PROF-01/03/06/07)", () => {
    for (const key of [
      "name",
      "birthDate",
      "gender",
      "city",
      "latitude",
      "longitude",
    ]) {
      const invalid: any = { ...validOnboarding };
      delete invalid[key];
      expect(() => onboardPipe.transform(invalid)).toThrow(BadRequestException);
    }
  });

  it("rejects a bio over 500 characters (BR-PROF-05)", () => {
    const invalid = { ...validOnboarding, bio: "x".repeat(501) };
    expect(() => onboardPipe.transform(invalid)).toThrow(BadRequestException);
  });

  it("partial schema validates only submitted fields (BR-PROF-11)", () => {
    const partialPipe = new ZodValidationPipe(profileSchema.partial());
    expect(partialPipe.transform({ bio: "new bio" })).toEqual({
      bio: "new bio",
    });
    expect(() => partialPipe.transform({ bio: "x".repeat(501) })).toThrow(
      BadRequestException,
    );
    expect(() =>
      partialPipe.transform({ birthDate: yearsAgo(17).toISOString() }),
    ).toThrow(BadRequestException);
  });
});

describe("ProfileService (example-based)", () => {
  it("onboard persists fields, sets isOnboarded=true and placeholder photos (BR-PROF-08/10)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("user-1");

    const data = onboardPipe.transform(validOnboarding) as any;
    const result = await service.onboard("user-1", data);

    expect(result.isOnboarded).toBe(true);
    expect(result.photos).toEqual([PLACEHOLDER_PHOTO]);
    expect(result.name).toBe("Alice");
    expect(result.city).toBe("Bogotá");
  });

  it("onboard ignores client-supplied photos (BR-PROF-08)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("user-1");

    const data = onboardPipe.transform({
      ...validOnboarding,
      photos: ["http://evil.example/injected.jpg"],
    }) as any;
    const result = await service.onboard("user-1", data);
    expect(result.photos).toEqual([PLACEHOLDER_PHOTO]);
  });

  it("getProfile computes age from birthDate (BR-PROF-09): exactly 25 years ago -> 25", async () => {
    const { service, seedUser, users } = makeMocks();
    seedUser("user-1");
    users.get("user-1")!.birthDate = yearsAgo(25);

    const profile = await service.getProfile("user-1");
    expect(profile.age).toBe(25);

    // Day after the 25-years-ago date -> still 24
    users.get("user-1")!.birthDate = yearsAgo(25, 1);
    expect((await service.getProfile("user-1")).age).toBe(24);
  });

  it("getProfile never exposes email/password/latitude/longitude", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("user-1");
    const data = onboardPipe.transform(validOnboarding) as any;
    await service.onboard("user-1", data);

    const profile = await service.getProfile("user-1");
    expect(profile).not.toHaveProperty("email");
    expect(profile).not.toHaveProperty("password");
    expect(profile).not.toHaveProperty("latitude");
    expect(profile).not.toHaveProperty("longitude");
    expect(Object.keys(profile).sort()).toEqual(
      [
        "id",
        "name",
        "age",
        "gender",
        "hobbies",
        "bio",
        "city",
        "photos",
        "profession",
        "isOnboarded",
        "openToInvite",
      ].sort(),
    );
  });

  it("updateProfile only changes submitted fields (BR-PROF-11)", async () => {
    const { service, seedUser, prisma } = makeMocks();
    seedUser("user-1");
    const data = onboardPipe.transform(validOnboarding) as any;
    await service.onboard("user-1", data);

    const updated = await service.updateProfile("user-1", { bio: "New bio" });

    expect(updated.bio).toBe("New bio");
    // Everything else untouched
    expect(updated.name).toBe("Alice");
    expect(updated.city).toBe("Bogotá");
    expect(updated.hobbies).toEqual(["Music", "Travel"]);
    expect(updated.isOnboarded).toBe(true);
    // Prisma was called with ONLY the submitted field
    const lastUpdate =
      prisma.user.update.mock.calls[prisma.user.update.mock.calls.length - 1][0];
    expect(lastUpdate.data).toEqual({ bio: "New bio" });
  });

  it("updateProfile can toggle openToInvite (BR-DIRECT-01/02)", async () => {
    const { service, seedUser } = makeMocks();
    seedUser("user-1");
    const data = onboardPipe.transform(validOnboarding) as any;
    await service.onboard("user-1", data);

    expect((await service.getProfile("user-1")).openToInvite).toBe(false);

    const updated = await service.updateProfile("user-1", {
      openToInvite: true,
    });
    expect(updated.openToInvite).toBe(true);

    const toggledOff = await service.updateProfile("user-1", {
      openToInvite: false,
    });
    expect(toggledOff.openToInvite).toBe(false);
  });
});

describe("ProfileService (property-based, BR-PROF-13 / PBT-03)", () => {
  const now = new Date();
  const eighteenYearsAgo = yearsAgo(18);
  const hundredYearsAgo = yearsAgo(100);

  it("any birthDate >= 18 years ago onboards successfully with computed age >= 18", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.date({
          min: hundredYearsAgo,
          max: eighteenYearsAgo,
          noInvalidDate: true,
        }),
        async (birthDate) => {
          const { service, seedUser } = makeMocks();
          seedUser("user-1");

          const data = onboardPipe.transform({
            ...validOnboarding,
            birthDate: birthDate.toISOString(),
          }) as any;
          const result = await service.onboard("user-1", data);

          expect(result.isOnboarded).toBe(true);
          const profile = await service.getProfile("user-1");
          expect(profile.age).not.toBeNull();
          expect(profile.age!).toBeGreaterThanOrEqual(18);
          expect(profile.age).toBe(computeAge(birthDate));
        },
      ),
      { numRuns: 100 },
    );
  });

  it("any birthDate < 18 years ago is rejected by validation (never onboards)", () => {
    const justUnder18 = yearsAgo(18, 1); // one day short of 18th birthday
    fc.assert(
      fc.property(
        fc.date({ min: justUnder18, max: now, noInvalidDate: true }),
        (birthDate) => {
          expect(() =>
            onboardPipe.transform({
              ...validOnboarding,
              birthDate: birthDate.toISOString(),
            }),
          ).toThrow(BadRequestException);
        },
      ),
      { numRuns: 100 },
    );
  });
});
