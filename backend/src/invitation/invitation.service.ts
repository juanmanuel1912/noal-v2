import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { InvitationState } from "@prisma/client";
import { computeAge, type InvitationInput } from "shared-validation";
import { haversineDistanceKm, roundKm } from "../common/geo";
import { PrismaService } from "../common/prisma.service";
import { getRatingSummary } from "../common/rating-summary";

// BR-INV-07/15: an invitation may hold at most 4 PENDING requests.
export const MAX_PENDING_REQUESTS = 4;

// BR-INV-10/16: FINISHED is ONLY ever produced by this read-time computation,
// and only from CONFIRMED. No other code path assigns FINISHED.
// Pure function so the state-machine invariant is property-testable.
export function computeEffectiveState(
  state: InvitationState,
  date: Date,
  now: Date = new Date(),
): InvitationState {
  if (state === "CONFIRMED" && date.getTime() < now.getTime()) {
    return "FINISHED";
  }
  return state;
}

type CreatorSummary = {
  id: string;
  name: string | null;
  birthDate: Date | null;
  photos: string[];
  bio: string | null;
  profession: string | null;
  hobbies: string[];
};

// Direct/Targeted Invitations (BR-DIRECT-05/07/08): a target user is
// "already spoken for" if they have any Invitation targeting them whose
// single Request is still PENDING (unanswered). Shared by create() and
// getOpenToInvite() so the two BR-DIRECT-05/08 checks can never drift apart.
async function hasUnansweredDirectInvitation(
  prisma: PrismaService,
  targetUserId: string,
): Promise<boolean> {
  const pending = await prisma.request.findFirst({
    where: {
      status: "PENDING",
      invitation: { targetUserId },
    },
  });
  return pending !== null;
}

type ViewerCoords = { latitude: number | null; longitude: number | null } | null;

function toCreatorSummary(user: CreatorSummary) {
  return {
    id: user.id,
    name: user.name,
    // Age is always computed from birthDate at read time (Unit 2 convention).
    age: user.birthDate ? computeAge(user.birthDate) : null,
    photos: user.photos,
    // Same field selection convention as ProfileService.toPublicProfile.
    bio: user.bio,
    profession: user.profession,
    hobbies: user.hobbies,
  };
}

function distanceFrom(
  viewer: ViewerCoords,
  restaurant: { latitude: number; longitude: number },
): number | null {
  if (viewer?.latitude == null || viewer?.longitude == null) return null;
  return roundKm(
    haversineDistanceKm(
      viewer.latitude,
      viewer.longitude,
      restaurant.latitude,
      restaurant.longitude,
    ),
  );
}

// BR-DIRECT-09: for the open-to-invite feed there's no restaurant yet, so
// distance is viewer <-> candidate stored coordinates directly (both sides
// nullable, unlike distanceFrom's restaurant side).
function distanceBetweenUsers(a: ViewerCoords, b: ViewerCoords): number | null {
  if (a?.latitude == null || a?.longitude == null) return null;
  if (b?.latitude == null || b?.longitude == null) return null;
  return roundKm(haversineDistanceKm(a.latitude, a.longitude, b.latitude, b.longitude));
}

@Injectable()
export class InvitationService {
  constructor(private readonly prisma: PrismaService) {}

  // Post-Date Reviews (BR-REVIEW-05/06/07): attaches the one shared rating
  // aggregation helper to any public-profile-facing summary. N+1 (one query
  // per user in a list) is an accepted tradeoff at this MVP's scale.
  private async withRatingSummary<T extends { id: string }>(user: T) {
    const ratingSummary = await getRatingSummary(this.prisma, user.id);
    return { ...user, ratingSummary };
  }

  // BR-INV-10: lazy read-time transition — a CONFIRMED invitation whose date
  // has passed reads as FINISHED, and the read path persists the transition
  // (no background job).
  private async resolveEffectiveState(invitation: {
    id: string;
    state: InvitationState;
    date: Date;
  }): Promise<InvitationState> {
    const effective = computeEffectiveState(invitation.state, invitation.date);
    if (effective !== invitation.state) {
      await this.prisma.invitation.update({
        where: { id: invitation.id },
        data: { state: effective },
      });
    }
    return effective;
  }

  private async getViewerCoords(userId: string): Promise<ViewerCoords> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { latitude: true, longitude: true },
    });
    return user ?? null;
  }

  // BR-INV-01/03/05: date already validated as future by invitationSchema;
  // restaurant must exist; new invitations start AVAILABLE (Draft unused).
  // Direct/Targeted Invitations (BR-DIRECT-03..07): when input.targetUserId
  // is present, the normal AVAILABLE-then-review flow is skipped entirely —
  // see createDirect below.
  async create(userId: string, input: InvitationInput) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: input.restaurantId },
    });
    if (!restaurant) throw new BadRequestException("Restaurant not found");
    if (input.date.getTime() <= Date.now()) {
      // Defense in depth — the Zod pipe already rejects past dates (BR-INV-01).
      throw new BadRequestException("Invitation date must be in the future");
    }

    if (input.targetUserId) {
      return this.createDirect(userId, input, restaurant);
    }

    const invitation = await this.prisma.invitation.create({
      data: {
        creatorId: userId,
        date: input.date,
        type: input.type,
        restaurantId: input.restaurantId,
        message: input.message ?? null,
        state: "AVAILABLE",
      },
    });

    return {
      id: invitation.id,
      date: invitation.date,
      type: invitation.type,
      state: invitation.state,
      message: invitation.message,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        address: restaurant.address,
      },
    };
  }

  // BR-DIRECT-03/04/05/06: validate the target, then atomically create the
  // Invitation already CLOSED with its single Request auto-selected — the
  // key insight from the functional design: a direct invitation is "born
  // already selected", reusing Unit 4's respond() flow unchanged from here on.
  private async createDirect(
    userId: string,
    input: InvitationInput,
    restaurant: { id: string; name: string; address: string },
  ) {
    const targetUserId = input.targetUserId!;

    // BR-DIRECT-04: cannot target yourself.
    if (targetUserId === userId) {
      throw new BadRequestException(
        "You cannot create a direct invitation targeting yourself",
      );
    }

    // BR-DIRECT-03: target must exist and currently be opted in.
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });
    if (!target || !target.openToInvite) {
      throw new BadRequestException(
        "This person isn't open to invitations right now",
      );
    }

    // BR-DIRECT-05: target may only have one unanswered direct invitation.
    if (await hasUnansweredDirectInvitation(this.prisma, targetUserId)) {
      throw new ConflictException(
        "This person already has a pending invitation",
      );
    }

    const invitation = await this.prisma.$transaction(async (tx) => {
      const created = await tx.invitation.create({
        data: {
          creatorId: userId,
          date: input.date,
          type: input.type,
          restaurantId: input.restaurantId,
          message: input.message ?? null,
          state: "CLOSED",
          targetUserId,
        },
      });
      const request = await tx.request.create({
        data: { invitationId: created.id, userId: targetUserId },
      });
      return tx.invitation.update({
        where: { id: created.id },
        data: { selectedRequestId: request.id },
      });
    });

    return {
      id: invitation.id,
      date: invitation.date,
      type: invitation.type,
      state: invitation.state,
      message: invitation.message,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        address: restaurant.address,
      },
    };
  }

  // BR-INV-11: discovery feed — only AVAILABLE, not the viewer's own,
  // date strictly in the future. Distance uses the viewer's stored coords.
  async getAvailable(viewerId: string) {
    const viewer = await this.getViewerCoords(viewerId);
    const invitations = await this.prisma.invitation.findMany({
      where: {
        state: "AVAILABLE",
        creatorId: { not: viewerId },
        date: { gt: new Date() },
        // BR-ADMIN-05 (Unit 5): suspended creators' invitations are hidden.
        creator: { suspended: false },
      },
      include: { creator: true, restaurant: true },
      orderBy: { date: "asc" },
    });

    return Promise.all(
      invitations.map(async (inv) => ({
        id: inv.id,
        date: inv.date,
        type: inv.type,
        state: inv.state,
        creator: await this.withRatingSummary(toCreatorSummary(inv.creator)),
        restaurant: {
          id: inv.restaurant.id,
          name: inv.restaurant.name,
          address: inv.restaurant.address,
        },
        distanceKm: distanceFrom(viewer, inv.restaurant),
      })),
    );
  }

  // BR-DIRECT-08/09: "people" discovery feed — opted-in users, excluding the
  // viewer, anyone with their own currently AVAILABLE invitation (they're
  // already discoverable via the normal invitation card), and anyone already
  // targeted by an unanswered direct invitation (BR-DIRECT-07).
  async getOpenToInvite(viewerId: string) {
    const viewer = await this.getViewerCoords(viewerId);

    const candidates = await this.prisma.user.findMany({
      where: { openToInvite: true, id: { not: viewerId } },
    });
    if (candidates.length === 0) return [];

    const candidateIds = candidates.map((u) => u.id);

    const ownAvailableInvitations = await this.prisma.invitation.findMany({
      where: { creatorId: { in: candidateIds }, state: "AVAILABLE" },
      select: { creatorId: true },
    });
    const excludedByOwnInvitation = new Set(
      ownAvailableInvitations.map((i) => i.creatorId),
    );

    const pendingDirectRequests = await this.prisma.request.findMany({
      where: {
        status: "PENDING",
        invitation: { targetUserId: { in: candidateIds } },
      },
      select: { invitation: { select: { targetUserId: true } } },
    });
    const excludedByPendingDirect = new Set(
      pendingDirectRequests
        .map((r) => r.invitation.targetUserId)
        .filter((id): id is string => id !== null),
    );

    return Promise.all(
      candidates
        .filter(
          (u) =>
            !excludedByOwnInvitation.has(u.id) &&
            !excludedByPendingDirect.has(u.id),
        )
        .map(async (u) => ({
          ...(await this.withRatingSummary(toCreatorSummary(u))),
          distanceKm: distanceBetweenUsers(viewer, u),
        })),
    );
  }

  // Creator's own invitations, any state, with read-time FINISHED applied.
  async getMine(userId: string) {
    const invitations = await this.prisma.invitation.findMany({
      where: { creatorId: userId },
      include: {
        restaurant: true,
        requests: { where: { status: "PENDING" } },
      },
      orderBy: { createdAt: "desc" },
    });

    return Promise.all(
      invitations.map(async (inv) => ({
        id: inv.id,
        date: inv.date,
        type: inv.type,
        state: await this.resolveEffectiveState(inv),
        message: inv.message,
        restaurant: {
          id: inv.restaurant.id,
          name: inv.restaurant.name,
          address: inv.restaurant.address,
        },
        pendingRequestCount: inv.requests.length,
      })),
    );
  }

  // Detail — same core shape for owner and non-owner; `isOwner` tells the
  // client which mode to render, `myRequest` powers the non-owner status.
  async getById(invitationId: string, viewerId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { id: invitationId },
      include: { creator: true, restaurant: true, requests: true },
    });
    if (!invitation) throw new NotFoundException("Invitation not found");

    const state = await this.resolveEffectiveState(invitation);
    const viewer = await this.getViewerCoords(viewerId);
    const myRequest =
      invitation.requests.find((r) => r.userId === viewerId) ?? null;

    return {
      id: invitation.id,
      date: invitation.date,
      type: invitation.type,
      state,
      message: invitation.message,
      isOwner: invitation.creatorId === viewerId,
      creator: await this.withRatingSummary(toCreatorSummary(invitation.creator)),
      restaurant: {
        id: invitation.restaurant.id,
        name: invitation.restaurant.name,
        address: invitation.restaurant.address,
      },
      distanceKm: distanceFrom(viewer, invitation.restaurant),
      pendingRequestCount: invitation.requests.filter(
        (r) => r.status === "PENDING",
      ).length,
      myRequest: myRequest
        ? {
            id: myRequest.id,
            status: myRequest.status,
            // Unit 4: lets the client render the "You were selected!" state.
            isSelected: invitation.selectedRequestId === myRequest.id,
          }
        : null,
    };
  }

  // Request to join — BR-INV-06/07/13/14/17/18/19.
  async requestToJoin(invitationId: string, userId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException("Invitation not found");

    // BR-INV-13/18: cannot request your own invitation.
    if (invitation.creatorId === userId) {
      throw new BadRequestException(
        "You cannot request to join your own invitation",
      );
    }

    // BR-INV-06/17: only AVAILABLE invitations accept requests; a past-dated
    // invitation is treated the same way (it never shows in the feed).
    const state = await this.resolveEffectiveState(invitation);
    if (state !== "AVAILABLE" || invitation.date.getTime() <= Date.now()) {
      throw new BadRequestException(
        "This invitation is no longer accepting requests.",
      );
    }

    // BR-INV-14/19: one pending request per user per invitation.
    const existing = await this.prisma.request.findUnique({
      where: { invitationId_userId: { invitationId, userId } },
    });
    if (existing) {
      throw new ConflictException(
        "You have already requested to join this invitation",
      );
    }

    // BR-INV-07/15: create the request and auto-close at 4 pending requests
    // in the same operation.
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.request.create({
        data: { invitationId, userId },
      });
      const pendingCount = await tx.request.count({
        where: { invitationId, status: "PENDING" },
      });
      let invitationState: InvitationState = invitation.state;
      if (pendingCount >= MAX_PENDING_REQUESTS) {
        const closed = await tx.invitation.update({
          where: { id: invitationId },
          data: { state: "CLOSED" },
        });
        invitationState = closed.state;
      }
      return {
        id: request.id,
        invitationId,
        status: request.status,
        invitationState,
        pendingRequestCount: pendingCount,
      };
    });
  }

  // Requester-side view: every request the user has made, newest first, with
  // enough invitation context to render a status list. `isSelected` mirrors
  // getById's myRequest.isSelected (Unit 4 convention).
  async getMyRequests(userId: string) {
    const requests = await this.prisma.request.findMany({
      where: { userId },
      include: {
        invitation: { include: { restaurant: true, creator: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return Promise.all(
      requests.map(async (r) => ({
        requestId: r.id,
        status: r.status,
        isSelected: r.invitation.selectedRequestId === r.id,
        // BR-DIRECT-12: true when this request's invitation targeted the
        // caller directly — for a direct invitation r.invitation.creator IS
        // the inviter (r.userId is always the target), so the existing
        // `creator` field already carries the inviter's info; we just add
        // photos and the flag so the client can render it distinctly.
        isDirect: r.invitation.targetUserId === userId,
        invitation: {
          id: r.invitation.id,
          date: r.invitation.date,
          type: r.invitation.type,
          // Same read-time FINISHED computation as every other read path.
          state: await this.resolveEffectiveState(r.invitation),
          restaurant: {
            name: r.invitation.restaurant.name,
            address: r.invitation.restaurant.address,
          },
          creator: {
            name: r.invitation.creator.name,
            age: r.invitation.creator.birthDate
              ? computeAge(r.invitation.creator.birthDate)
              : null,
            photos: r.invitation.creator.photos,
          },
        },
        createdAt: r.createdAt,
      })),
    );
  }

  // Owner-only list of pending requests with requester profile summaries.
  async getRequests(invitationId: string, viewerId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException("Invitation not found");
    if (invitation.creatorId !== viewerId) {
      throw new ForbiddenException("Only the creator can view requests");
    }

    const requests = await this.prisma.request.findMany({
      where: { invitationId, status: "PENDING" },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    });

    return Promise.all(
      requests.map(async (r) => ({
        requestId: r.id,
        requestedAt: r.createdAt,
        // Same isSelected comparison pattern as getById's myRequest and
        // getMyRequests (Unit 4 convention) — lets the owner's client tell
        // which candidate is already locked in awaiting their response.
        isSelected: invitation.selectedRequestId === r.id,
        requester: await this.withRatingSummary({
          id: r.user.id,
          name: r.user.name,
          age: r.user.birthDate ? computeAge(r.user.birthDate) : null,
          bio: r.user.bio,
          hobbies: r.user.hobbies,
          photos: r.user.photos,
        }),
      })),
    );
  }

  // BR-INV-08/20: owner selects one PENDING request; transitions the
  // invitation to CLOSED if it was still AVAILABLE. The chosen request stays
  // PENDING — the selected person's accept/reject is Unit 4's (Match) flow.
  async selectRequest(
    invitationId: string,
    viewerId: string,
    requestId: string,
  ) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException("Invitation not found");
    if (invitation.creatorId !== viewerId) {
      throw new ForbiddenException("Only the creator can select a participant");
    }

    const state = await this.resolveEffectiveState(invitation);
    if (state !== "AVAILABLE" && state !== "CLOSED") {
      throw new BadRequestException(
        "This invitation can no longer select a participant",
      );
    }

    const request = await this.prisma.request.findUnique({
      where: { id: requestId },
    });
    if (!request || request.invitationId !== invitationId) {
      throw new BadRequestException("Request does not belong to this invitation");
    }
    if (request.status !== "PENDING") {
      throw new BadRequestException("Request is no longer pending");
    }

    // Persist which request is selected (Unit 4's BR-MATCH-01 depends on it),
    // transitioning AVAILABLE -> CLOSED in the same update (BR-INV-08).
    const updated = await this.prisma.invitation.update({
      where: { id: invitationId },
      data: {
        selectedRequestId: requestId,
        ...(state === "AVAILABLE" ? { state: "CLOSED" as InvitationState } : {}),
      },
    });

    return {
      id: invitationId,
      state: updated.state,
      selectedRequestId: requestId,
    };
  }

  // BR-INV-12/21: owner-only cancel from AVAILABLE/CLOSED/CONFIRMED.
  async cancel(invitationId: string, viewerId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException("Invitation not found");
    if (invitation.creatorId !== viewerId) {
      throw new ForbiddenException("Only the creator can cancel this invitation");
    }

    const state = await this.resolveEffectiveState(invitation);
    if (state === "FINISHED") {
      throw new BadRequestException("A finished invitation cannot be cancelled");
    }
    if (state === "CANCELLED") {
      throw new BadRequestException("Invitation is already cancelled");
    }

    const cancelled = await this.prisma.invitation.update({
      where: { id: invitationId },
      data: { state: "CANCELLED" },
    });
    return { id: cancelled.id, state: cancelled.state };
  }
}