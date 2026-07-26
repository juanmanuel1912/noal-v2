import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import * as fc from "fast-check";
import { InvitationService } from "../invitation/invitation.service";
import { MatchService } from "./match.service";

// Tests for MatchService (BR-MATCH-01..15) against a mocked Prisma layer,
// following the invitation.service.spec.ts conventions. The mock store is
// shared with a real InvitationService instance so flows (request -> select ->
// respond) run through the actual Unit 3 code paths.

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
  const matches = new Map<string, any>();
  const reviews = new Map<string, any>();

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
    if (include?.restaurant) out.restaurant = { ...restaurants.get(inv.restaurantId) };
    if (include?.requests) {
      let reqs = [...requests.values()].filter((r) => r.invitationId === inv.id);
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

  function attachMatch(match: any, include?: any) {
    const out = { ...match };
    if (include?.invitation) {
      out.invitation = attachInvitation(
        invitations.get(match.invitationId),
        include.invitation.include,
      );
    }
    if (include?.user1) out.user1 = { ...users.get(match.user1Id) };
    if (include?.user2) out.user2 = { ...users.get(match.user2Id) };
    return out;
  }

  const prisma: any = {
    user: {
      findUnique: async ({ where }: any) => {
        const user = users.get(where.id);
        return user ? { ...user } : null;
      },
    },
    restaurant: {
      findUnique: async ({ where }: any) => {
        const r = restaurants.get(where.id);
        return r ? { ...r } : null;
      },
    },
    invitation: {
      findUnique: async ({ where, include }: any) => {
        const inv = invitations.get(where.id);
        return inv ? attachInvitation(inv, include) : null;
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
        const request = {
          id: nextId("req"),
          status: "PENDING",
          createdAt: new Date(),
          ...data,
        };
        requests.set(request.id, request);
        return { ...request };
      },
      findUnique: async ({ where, include }: any) => {
        let r: any = null;
        if (where.id) r = requests.get(where.id);
        else if (where.invitationId_userId) {
          const { invitationId, userId } = where.invitationId_userId;
          r = [...requests.values()].find(
            (x) => x.invitationId === invitationId && x.userId === userId,
          );
        }
        if (!r) return null;
        const out = { ...r };
        if (include?.invitation) {
          out.invitation = { ...invitations.get(r.invitationId) };
        }
        return out;
      },
      update: async ({ where, data }: any) => {
        const r = requests.get(where.id);
        if (!r) throw new Error("Record not found");
        Object.assign(r, data);
        return { ...r };
      },
      updateMany: async ({ where, data }: any) => {
        let list = [...requests.values()];
        if (where.invitationId) {
          list = list.filter((r) => r.invitationId === where.invitationId);
        }
        if (where.id?.not) list = list.filter((r) => r.id !== where.id.not);
        if (where.status) list = list.filter((r) => r.status === where.status);
        for (const r of list) Object.assign(r, data);
        return { count: list.length };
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
    match: {
      create: async ({ data }: any) => {
        // Mirror the schema's unique constraints (BR-MATCH-07).
        const dup = [...matches.values()].find(
          (m) =>
            m.invitationId === data.invitationId ||
            m.requestId === data.requestId,
        );
        if (dup) {
          throw new Error(
            "Unique constraint failed on the fields: (invitationId|requestId)",
          );
        }
        const match = { id: nextId("match"), createdAt: new Date(), ...data };
        matches.set(match.id, match);
        return { ...match };
      },
      findUnique: async ({ where, include }: any) => {
        const m = matches.get(where.id);
        return m ? attachMatch(m, include) : null;
      },
      findMany: async ({ where = {}, include }: any = {}) => {
        let list = [...matches.values()];
        if (where.OR) {
          list = list.filter((m) =>
            where.OR.some(
              (cond: any) =>
                (cond.user1Id && m.user1Id === cond.user1Id) ||
                (cond.user2Id && m.user2Id === cond.user2Id),
            ),
          );
        }
        return list.map((m) => attachMatch(m, include));
      },
    },
    review: {
      create: async ({ data }: any) => {
        // Mirror the schema's @@unique([matchId, reviewerId]) (BR-REVIEW-02).
        const dup = [...reviews.values()].find(
          (r) => r.matchId === data.matchId && r.reviewerId === data.reviewerId,
        );
        if (dup) {
          throw new Error(
            "Unique constraint failed on the fields: (matchId, reviewerId)",
          );
        }
        const review = {
          id: nextId("review"),
          createdAt: new Date(),
          ...data,
        };
        reviews.set(review.id, review);
        return { ...review };
      },
      findUnique: async ({ where }: any) => {
        if (where.matchId_reviewerId) {
          const { matchId, reviewerId } = where.matchId_reviewerId;
          const r = [...reviews.values()].find(
            (x) => x.matchId === matchId && x.reviewerId === reviewerId,
          );
          return r ? { ...r } : null;
        }
        if (where.id) {
          const r = reviews.get(where.id);
          return r ? { ...r } : null;
        }
        return null;
      },
      findMany: async ({ where = {} }: any = {}) => {
        let list = [...reviews.values()];
        if (where.revieweeId) {
          list = list.filter((r) => r.revieweeId === where.revieweeId);
        }
        return list.map((r) => ({ ...r }));
      },
    },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(prisma),
  };

  const matchService = new MatchService(prisma);
  const invitationService = new InvitationService(prisma);
  return {
    matchService,
    invitationService,
    users,
    invitations,
    requests,
    matches,
    reviews,
    seedUser,
    seedRestaurant,
    seedInvitation,
  };
}

// Standard fixture: creator's invitation with requests from user-b and user-c,
// and user-b's request selected by the owner (through the real Unit 3 flow).
async function setupSelected() {
  const mocks = makeMocks();
  mocks.seedUser("creator");
  mocks.seedUser("user-b", { birthDate: yearsAgo(30) });
  mocks.seedUser("user-c");
  mocks.seedRestaurant("rest-1");
  mocks.seedInvitation("inv-1", { creatorId: "creator" });
  const reqB = await mocks.invitationService.requestToJoin("inv-1", "user-b");
  const reqC = await mocks.invitationService.requestToJoin("inv-1", "user-c");
  await mocks.invitationService.selectRequest("inv-1", "creator", reqB.id);
  return { ...mocks, requestB: reqB.id, requestC: reqC.id };
}

describe("MatchService.respond — accept (BR-MATCH-04)", () => {
  it("accepts: request ACCEPTED, siblings REJECTED, Match created, invitation CONFIRMED", async () => {
    const mocks = await setupSelected();

    const result = await mocks.matchService.respond(
      mocks.requestB,
      "user-b",
      true,
    );

    expect(result.requestStatus).toBe("ACCEPTED");
    expect(result.invitationState).toBe("CONFIRMED");
    expect(result.matchId).toBeTruthy();

    expect(mocks.requests.get(mocks.requestB).status).toBe("ACCEPTED");
    // BR-MATCH-04: the other pending request became void.
    expect(mocks.requests.get(mocks.requestC).status).toBe("REJECTED");
    expect(mocks.invitations.get("inv-1").state).toBe("CONFIRMED");

    const match = mocks.matches.get(result.matchId!);
    expect(match).toBeTruthy();
    expect(match.invitationId).toBe("inv-1");
    expect(match.requestId).toBe(mocks.requestB);
    expect(match.user1Id).toBe("creator"); // invitation creator
    expect(match.user2Id).toBe("user-b"); // accepted requester
  });
});

describe("MatchService.respond — reject (BR-MATCH-05)", () => {
  it("rejects: only this request REJECTED, siblings untouched, invitation back to AVAILABLE", async () => {
    const mocks = await setupSelected();

    const result = await mocks.matchService.respond(
      mocks.requestB,
      "user-b",
      false,
    );

    expect(result.requestStatus).toBe("REJECTED");
    expect(result.invitationState).toBe("AVAILABLE");
    expect(result.matchId).toBeNull();

    expect(mocks.requests.get(mocks.requestB).status).toBe("REJECTED");
    // Siblings untouched — still selectable by the owner.
    expect(mocks.requests.get(mocks.requestC).status).toBe("PENDING");
    expect(mocks.invitations.get("inv-1").state).toBe("AVAILABLE");
    // Selection cleared — owner must select again manually (no auto-advance).
    expect(mocks.invitations.get("inv-1").selectedRequestId).toBeNull();
    expect(mocks.matches.size).toBe(0);
  });

  it("after a reject the owner can select another pending request and get a match", async () => {
    const mocks = await setupSelected();
    await mocks.matchService.respond(mocks.requestB, "user-b", false);

    await mocks.invitationService.selectRequest(
      "inv-1",
      "creator",
      mocks.requestC,
    );
    const result = await mocks.matchService.respond(
      mocks.requestC,
      "user-c",
      true,
    );

    expect(result.matchId).toBeTruthy();
    expect(mocks.matches.get(result.matchId!).user2Id).toBe("user-c");
    expect(mocks.invitations.get("inv-1").state).toBe("CONFIRMED");
  });
});

// A direct invitation is "born already selected" (functional design's key
// insight) — rather than going through InvitationService.create (whose
// BR-DIRECT-03/04/05 validation needs prisma.user.findMany/request.findFirst
// support this file's minimal mock doesn't provide), these tests seed the
// post-creation shape directly: a CLOSED invitation with targetUserId set and
// its single PENDING request already selected.
function setupDirectSelected() {
  const mocks = makeMocks();
  mocks.seedUser("creator");
  mocks.seedUser("target", { birthDate: yearsAgo(28) });
  mocks.seedRestaurant("rest-1");
  mocks.seedInvitation("inv-1", {
    creatorId: "creator",
    state: "CLOSED",
    targetUserId: "target",
  });
  const request = {
    id: "req-direct-1",
    invitationId: "inv-1",
    userId: "target",
    status: "PENDING",
    createdAt: new Date(),
  };
  mocks.requests.set(request.id, request);
  mocks.invitations.get("inv-1").selectedRequestId = request.id;
  return { ...mocks, requestId: request.id };
}

describe("MatchService.respond — direct invitations (BR-DIRECT-11)", () => {
  it("rejecting a direct invitation's request transitions it to CANCELLED, not AVAILABLE", async () => {
    const mocks = setupDirectSelected();

    const result = await mocks.matchService.respond(
      mocks.requestId,
      "target",
      false,
    );

    expect(result.requestStatus).toBe("REJECTED");
    expect(result.invitationState).toBe("CANCELLED");
    expect(result.matchId).toBeNull();
    expect(mocks.requests.get(mocks.requestId).status).toBe("REJECTED");
    expect(mocks.invitations.get("inv-1").state).toBe("CANCELLED");
    // Selection cleared, same as the normal reject path.
    expect(mocks.invitations.get("inv-1").selectedRequestId).toBeNull();
    // It must never come back as AVAILABLE (which would leak it into the
    // general discovery feed per BR-INV-11 — the gap BR-DIRECT-11 closes).
    expect(mocks.invitations.get("inv-1").state).not.toBe("AVAILABLE");
  });

  it("a NON-direct invitation's reject still goes back to AVAILABLE (unaffected)", async () => {
    const mocks = await setupSelected();
    const result = await mocks.matchService.respond(
      mocks.requestB,
      "user-b",
      false,
    );
    expect(result.invitationState).toBe("AVAILABLE");
  });

  it("accepting a direct invitation's request still creates a Match via the unchanged accept path (BR-DIRECT-10)", async () => {
    const mocks = setupDirectSelected();

    const result = await mocks.matchService.respond(
      mocks.requestId,
      "target",
      true,
    );

    expect(result.requestStatus).toBe("ACCEPTED");
    expect(result.invitationState).toBe("CONFIRMED");
    expect(result.matchId).toBeTruthy();

    const match = mocks.matches.get(result.matchId!);
    expect(match).toBeTruthy();
    expect(match.user1Id).toBe("creator");
    expect(match.user2Id).toBe("target");
    expect(mocks.invitations.get("inv-1").state).toBe("CONFIRMED");
  });
});

describe("MatchService.respond — validation (BR-MATCH-01/02/03/12/13/14)", () => {
  it("responding to a non-selected request -> 400 (BR-MATCH-01/12)", async () => {
    const mocks = await setupSelected();
    // user-c's request exists but was never selected.
    await expect(
      mocks.matchService.respond(mocks.requestC, "user-c", true),
    ).rejects.toThrow(BadRequestException);
    expect(mocks.matches.size).toBe(0);
  });

  it("responding to a non-existent request -> 400 (BR-MATCH-12)", async () => {
    const mocks = await setupSelected();
    await expect(
      mocks.matchService.respond("nope", "user-b", true),
    ).rejects.toThrow(BadRequestException);
  });

  it("responding as a user who doesn't own the request -> 403 (BR-MATCH-02/13)", async () => {
    const mocks = await setupSelected();
    for (const intruder of ["creator", "user-c"]) {
      await expect(
        mocks.matchService.respond(mocks.requestB, intruder, true),
      ).rejects.toThrow(ForbiddenException);
    }
    expect(mocks.requests.get(mocks.requestB).status).toBe("PENDING");
  });

  it("double-responding -> 400 (BR-MATCH-03/14)", async () => {
    const mocks = await setupSelected();
    await mocks.matchService.respond(mocks.requestB, "user-b", true);
    await expect(
      mocks.matchService.respond(mocks.requestB, "user-b", true),
    ).rejects.toThrow(BadRequestException);
    await expect(
      mocks.matchService.respond(mocks.requestB, "user-b", false),
    ).rejects.toThrow(BadRequestException);
    // Still exactly one match.
    expect(mocks.matches.size).toBe(1);
  });

  it("responding after the invitation was cancelled -> 400", async () => {
    const mocks = await setupSelected();
    await mocks.invitationService.cancel("inv-1", "creator");
    await expect(
      mocks.matchService.respond(mocks.requestB, "user-b", true),
    ).rejects.toThrow(BadRequestException);
    expect(mocks.matches.size).toBe(0);
  });
});

describe("MatchService.getMatch (BR-MATCH-15)", () => {
  async function setupMatch() {
    const mocks = await setupSelected();
    const { matchId } = await mocks.matchService.respond(
      mocks.requestB,
      "user-b",
      true,
    );
    return { ...mocks, matchId: matchId! };
  }

  it("a user who is not part of the match -> 403 (BR-MATCH-15)", async () => {
    const mocks = await setupMatch();
    await expect(
      mocks.matchService.getMatch(mocks.matchId, "user-c"),
    ).rejects.toThrow(ForbiddenException);
  });

  it("an unknown match id -> 404", async () => {
    const mocks = await setupMatch();
    await expect(
      mocks.matchService.getMatch("nope", "user-b"),
    ).rejects.toThrow(NotFoundException);
  });

  it("each side sees the OTHER person as otherUser, with restaurant/date/countdown", async () => {
    const mocks = await setupMatch();

    const creatorView = await mocks.matchService.getMatch(
      mocks.matchId,
      "creator",
    );
    expect(creatorView.otherUser.id).toBe("user-b");
    expect(creatorView.otherUser.name).toBe("Name of user-b");
    expect(creatorView.otherUser.age).toBe(30);
    expect(creatorView.otherUser.photos).toEqual(["placeholder-avatar"]);
    expect(creatorView.restaurant).toEqual({
      name: "Restaurant rest-1",
      address: "Av. Test 123, Miraflores, Lima",
    });
    expect(creatorView.secondsUntil).toBeGreaterThan(0);

    const requesterView = await mocks.matchService.getMatch(
      mocks.matchId,
      "user-b",
    );
    expect(requesterView.otherUser.id).toBe("creator");
    expect(requesterView.otherUser.age).toBe(25);
    expect(requesterView.date).toEqual(creatorView.date);
  });

  it("getMyMatches lists the match for both users with the correct otherUser", async () => {
    const mocks = await setupMatch();

    const forCreator = await mocks.matchService.getMyMatches("creator");
    expect(forCreator).toHaveLength(1);
    expect(forCreator[0].id).toBe(mocks.matchId);
    expect(forCreator[0].otherUser.id).toBe("user-b");

    const forRequester = await mocks.matchService.getMyMatches("user-b");
    expect(forRequester).toHaveLength(1);
    expect(forRequester[0].otherUser.id).toBe("creator");

    const forOutsider = await mocks.matchService.getMyMatches("user-c");
    expect(forOutsider).toHaveLength(0);
  });
});

describe("MatchService.submitReview (BR-REVIEW-01..12)", () => {
  async function setupConfirmedMatch() {
    const mocks = await setupSelected();
    const { matchId } = await mocks.matchService.respond(
      mocks.requestB,
      "user-b",
      true,
    );
    return { ...mocks, matchId: matchId! };
  }

  async function setupFinishedMatch() {
    const mocks = await setupConfirmedMatch();
    // Backdate the invitation so it reads as FINISHED (BR-REVIEW-01) — the
    // pragmatic way to get a FINISHED match without waiting in real time.
    mocks.invitations.get("inv-1").date = hoursFromNow(-2);
    return mocks;
  }

  it("rejects a review before the match is FINISHED (BR-REVIEW-01/09)", async () => {
    const mocks = await setupConfirmedMatch();
    await expect(
      mocks.matchService.submitReview(mocks.matchId, "user-b", "EXCELLENT"),
    ).rejects.toThrow(BadRequestException);
    expect(mocks.reviews.size).toBe(0);
  });

  it("allows a review once FINISHED, determining revieweeId as the other participant", async () => {
    const mocks = await setupFinishedMatch();
    const result = await mocks.matchService.submitReview(
      mocks.matchId,
      "user-b",
      "EXCELLENT",
    );
    expect(result.rating).toBe("EXCELLENT");
    expect(mocks.reviews.size).toBe(1);

    const [review]: any[] = [...mocks.reviews.values()];
    expect(review.reviewerId).toBe("user-b");
    expect(review.revieweeId).toBe("creator");
    expect(review.matchId).toBe(mocks.matchId);
  });

  it("rejects a duplicate review by the same user on the same match (BR-REVIEW-02/10)", async () => {
    const mocks = await setupFinishedMatch();
    await mocks.matchService.submitReview(mocks.matchId, "user-b", "EXCELLENT");
    await expect(
      mocks.matchService.submitReview(mocks.matchId, "user-b", "BAD"),
    ).rejects.toThrow(ConflictException);
    // Still exactly one review — the duplicate never landed.
    expect(mocks.reviews.size).toBe(1);
  });

  it("allows BOTH participants to independently review the same match once each", async () => {
    const mocks = await setupFinishedMatch();
    await mocks.matchService.submitReview(mocks.matchId, "user-b", "EXCELLENT");
    await mocks.matchService.submitReview(mocks.matchId, "creator", "NORMAL");
    expect(mocks.reviews.size).toBe(2);
  });

  it("rejects a non-participant (BR-REVIEW-03/11)", async () => {
    const mocks = await setupFinishedMatch();
    await expect(
      mocks.matchService.submitReview(mocks.matchId, "user-c", "EXCELLENT"),
    ).rejects.toThrow(ForbiddenException);
    expect(mocks.reviews.size).toBe(0);
  });

  it("rejects an invalid rating value (BR-REVIEW-12)", async () => {
    const mocks = await setupFinishedMatch();
    await expect(
      mocks.matchService.submitReview(mocks.matchId, "user-b", "GREAT"),
    ).rejects.toThrow(BadRequestException);
    expect(mocks.reviews.size).toBe(0);
  });

  it("an unknown match id -> 404", async () => {
    const mocks = await setupFinishedMatch();
    await expect(
      mocks.matchService.submitReview("nope", "user-b", "EXCELLENT"),
    ).rejects.toThrow(NotFoundException);
  });
});

describe("MatchService.getMatch/getMyMatches — Post-Date Reviews fields", () => {
  it("canReview flips true only once FINISHED, and false again once the viewer has reviewed; hasReviewed is per-viewer", async () => {
    const mocks = await setupSelected();
    const { matchId } = await mocks.matchService.respond(
      mocks.requestB,
      "user-b",
      true,
    );

    let detail = await mocks.matchService.getMatch(matchId!, "user-b");
    expect(detail.invitationState).toBe("CONFIRMED");
    expect(detail.canReview).toBe(false);
    expect(detail.hasReviewed).toBe(false);

    mocks.invitations.get("inv-1").date = hoursFromNow(-2);
    detail = await mocks.matchService.getMatch(matchId!, "user-b");
    expect(detail.invitationState).toBe("FINISHED");
    expect(detail.canReview).toBe(true);
    expect(detail.hasReviewed).toBe(false);

    await mocks.matchService.submitReview(matchId!, "user-b", "EXCELLENT");
    detail = await mocks.matchService.getMatch(matchId!, "user-b");
    expect(detail.canReview).toBe(false);
    expect(detail.hasReviewed).toBe(true);

    // The other participant hasn't reviewed yet — their own view is unaffected
    // (BR-REVIEW: anonymity/no-collusion — one side's submission doesn't leak
    // into the other's canReview/hasReviewed).
    const creatorDetail = await mocks.matchService.getMatch(matchId!, "creator");
    expect(creatorDetail.canReview).toBe(true);
    expect(creatorDetail.hasReviewed).toBe(false);
  });
});

describe("Invariant PBT — BR-MATCH-06: a Match exists iff an accept occurred", () => {
  it("across randomized select/accept/reject sequences, matches == accepts", async () => {
    // For each invitation: 1-3 requesters, then a sequence of rounds where the
    // owner selects a random pending request and the selected user randomly
    // accepts or rejects. Stop when accepted or no pending requests remain.
    const scenarioArb = fc.array(
      fc.record({
        requesterCount: fc.integer({ min: 1, max: 3 }),
        decisions: fc.array(fc.boolean(), { minLength: 1, maxLength: 5 }),
        picks: fc.array(fc.nat({ max: 2 }), { minLength: 1, maxLength: 5 }),
      }),
      { minLength: 1, maxLength: 4 },
    );

    await fc.assert(
      fc.asyncProperty(scenarioArb, async (scenarios) => {
        const mocks = makeMocks();
        mocks.seedRestaurant("rest-1");
        let accepts = 0;

        for (let s = 0; s < scenarios.length; s++) {
          const { requesterCount, decisions, picks } = scenarios[s];
          const creator = `creator-${s}`;
          mocks.seedUser(creator);
          mocks.seedInvitation(`inv-${s}`, { creatorId: creator });

          const requestIds: { id: string; userId: string }[] = [];
          for (let u = 0; u < requesterCount; u++) {
            const userId = `user-${s}-${u}`;
            mocks.seedUser(userId);
            const req = await mocks.invitationService.requestToJoin(
              `inv-${s}`,
              userId,
            );
            requestIds.push({ id: req.id, userId });
          }

          for (let round = 0; round < decisions.length; round++) {
            const pending = requestIds.filter(
              (r) => mocks.requests.get(r.id).status === "PENDING",
            );
            if (pending.length === 0) break;
            const invState = mocks.invitations.get(`inv-${s}`).state;
            if (invState !== "AVAILABLE" && invState !== "CLOSED") break;

            const pick = pending[(picks[round % picks.length] ?? 0) % pending.length];
            await mocks.invitationService.selectRequest(
              `inv-${s}`,
              creator,
              pick.id,
            );
            const accept = decisions[round];
            const result = await mocks.matchService.respond(
              pick.id,
              pick.userId,
              accept,
            );
            if (accept) {
              accepts++;
              // A match id is returned on accept...
              expect(result.matchId).toBeTruthy();
              break; // invitation is CONFIRMED — no further rounds
            }
            // ...and never on reject.
            expect(result.matchId).toBeNull();
          }
        }

        // The invariant: no code path creates a Match except an accept.
        expect(mocks.matches.size).toBe(accepts);
        // And every match corresponds to an ACCEPTED request.
        for (const match of mocks.matches.values()) {
          expect(mocks.requests.get(match.requestId).status).toBe("ACCEPTED");
        }
      }),
      { numRuns: 50 },
    );
  });
});