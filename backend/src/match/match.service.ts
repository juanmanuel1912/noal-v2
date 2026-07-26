import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { InvitationState, ReviewRating } from "@prisma/client";
import { computeAge } from "shared-validation";
import { PrismaService } from "../common/prisma.service";
import { computeEffectiveState } from "../invitation/invitation.service";

// Unit 4 (Match): the selected participant's accept/reject flow and the
// confirmed-match read endpoints. BR-MATCH-01..15.

// Post-Date Reviews (BR-REVIEW-12): the 3 valid rating values, single source
// of truth shared by the service-level defensive check and the controller.
export const VALID_REVIEW_RATINGS: ReviewRating[] = ["BAD", "NORMAL", "EXCELLENT"];

type UserSummary = {
  id: string;
  name: string | null;
  birthDate: Date | null;
  photos: string[];
};

// Same read-time age computation convention as profile/invitation (BR-PROF-09).
function toUserSummary(user: UserSummary) {
  return {
    id: user.id,
    name: user.name,
    age: user.birthDate ? computeAge(user.birthDate) : null,
    photos: user.photos,
  };
}

// BR-MATCH-08: countdown is client-side; the backend only supplies the raw
// date plus a convenience secondsUntil snapshot.
function secondsUntil(date: Date, now: Date = new Date()): number {
  return Math.max(0, Math.floor((date.getTime() - now.getTime()) / 1000));
}

@Injectable()
export class MatchService {
  constructor(private readonly prisma: PrismaService) {}

  // BR-MATCH-01/02/03/04/05/12/13/14: the selected participant accepts or
  // rejects the invitation owner's selection.
  async respond(requestId: string, userId: string, accept: boolean) {
    const request = await this.prisma.request.findUnique({
      where: { id: requestId },
      include: { invitation: true },
    });
    // BR-MATCH-12: non-existent request -> 400.
    if (!request) throw new BadRequestException("Request not found");

    // BR-MATCH-02/13: only the requester themselves may respond.
    if (request.userId !== userId) {
      throw new ForbiddenException("You can only respond to your own request");
    }

    // BR-MATCH-01/12: only the currently-selected request can be responded to.
    if (request.invitation.selectedRequestId !== requestId) {
      throw new BadRequestException(
        "This request has not been selected by the host",
      );
    }

    // BR-MATCH-03/14: a request can only be responded to once.
    if (request.status !== "PENDING") {
      throw new BadRequestException("This request has already been answered.");
    }

    // Defense in depth: select leaves the invitation CLOSED; anything else
    // (e.g. cancelled meanwhile) means responding no longer makes sense.
    if (request.invitation.state !== "CLOSED") {
      throw new BadRequestException(
        "This invitation can no longer be responded to",
      );
    }

    if (accept) {
      // BR-MATCH-04: accept -> ACCEPTED, siblings REJECTED, Match created,
      // invitation CONFIRMED — all atomically.
      const match = await this.prisma.$transaction(async (tx) => {
        await tx.request.update({
          where: { id: requestId },
          data: { status: "ACCEPTED" },
        });
        await tx.request.updateMany({
          where: {
            invitationId: request.invitationId,
            id: { not: requestId },
            status: "PENDING",
          },
          data: { status: "REJECTED" },
        });
        // BR-MATCH-06: this is the ONLY code path that creates a Match.
        const created = await tx.match.create({
          data: {
            invitationId: request.invitationId,
            requestId,
            user1Id: request.invitation.creatorId,
            user2Id: request.userId,
          },
        });
        await tx.invitation.update({
          where: { id: request.invitationId },
          data: { state: "CONFIRMED" },
        });
        return created;
      });
      return {
        matchId: match.id,
        requestStatus: "ACCEPTED" as const,
        invitationState: "CONFIRMED" as const,
      };
    }

    // BR-MATCH-05: reject -> only this request REJECTED, siblings untouched,
    // invitation back to AVAILABLE (selection cleared; owner re-selects
    // manually — no auto-advance).
    // BR-DIRECT-11: EXCEPTION — a direct invitation has nobody else to
    // select, so rejecting sends it to CANCELLED instead, so it never leaks
    // back into the general discovery feed (BR-DIRECT-06's gap).
    const isDirect = request.invitation.targetUserId != null;
    const rejectedInvitationState = isDirect ? "CANCELLED" : "AVAILABLE";
    await this.prisma.$transaction(async (tx) => {
      await tx.request.update({
        where: { id: requestId },
        data: { status: "REJECTED" },
      });
      await tx.invitation.update({
        where: { id: request.invitationId },
        data: { state: rejectedInvitationState, selectedRequestId: null },
      });
    });
    return {
      matchId: null,
      requestStatus: "REJECTED" as const,
      invitationState: rejectedInvitationState as "AVAILABLE" | "CANCELLED",
    };
  }

  // BR-MATCH-15: only the two matched users can view a match.
  async getMatch(matchId: string, userId: string) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: {
        invitation: { include: { restaurant: true } },
        user1: true,
        user2: true,
      },
    });
    if (!match) throw new NotFoundException("Match not found");
    if (match.user1Id !== userId && match.user2Id !== userId) {
      throw new ForbiddenException("You are not part of this match");
    }
    return this.toMatchDetail(match, userId);
  }

  async getMyMatches(userId: string) {
    const matches = await this.prisma.match.findMany({
      where: { OR: [{ user1Id: userId }, { user2Id: userId }] },
      include: {
        invitation: { include: { restaurant: true } },
        user1: true,
        user2: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return Promise.all(matches.map((m) => this.toMatchDetail(m, userId)));
  }

  // Post-Date Reviews (BR-REVIEW-01/02/03/04/12): submit a rating for the
  // other participant once the match's invitation is effectively FINISHED.
  async submitReview(matchId: string, reviewerId: string, rating: string) {
    // BR-REVIEW-12: invalid rating value -> 400. Defensive here too since
    // this service method is reachable independently of the controller's
    // Zod pipe (e.g. directly from tests).
    if (!VALID_REVIEW_RATINGS.includes(rating as ReviewRating)) {
      throw new BadRequestException(
        "Invalid rating value — must be BAD, NORMAL, or EXCELLENT",
      );
    }

    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: { invitation: true },
    });
    if (!match) throw new NotFoundException("Match not found");

    // BR-REVIEW-03/11: only the two matched participants may review.
    if (match.user1Id !== reviewerId && match.user2Id !== reviewerId) {
      throw new ForbiddenException("You are not part of this match");
    }

    // BR-REVIEW-01/09: reviewing is only allowed once the invitation is
    // effectively FINISHED — reuse Unit 3's date-math helper, don't
    // reimplement it.
    const effectiveState = computeEffectiveState(
      match.invitation.state,
      match.invitation.date,
    );
    if (effectiveState !== "FINISHED") {
      throw new BadRequestException(
        "You can review this date once it's happened",
      );
    }

    // BR-REVIEW-04: defensive — unreachable in practice since user1Id !==
    // user2Id is already guaranteed by BR-MATCH-04.
    const revieweeId =
      match.user1Id === reviewerId ? match.user2Id : match.user1Id;
    if (revieweeId === reviewerId) {
      throw new BadRequestException("You cannot review yourself");
    }

    try {
      const review = await this.prisma.review.create({
        data: {
          matchId,
          reviewerId,
          revieweeId,
          rating: rating as ReviewRating,
        },
      });
      return { id: review.id, rating: review.rating };
    } catch (error) {
      // BR-REVIEW-02/10: the DB's (matchId, reviewerId) unique constraint is
      // the source of truth — a violation here means a duplicate submission.
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException("You've already reviewed this date");
      }
      throw error;
    }
  }

  // MatchDetail value object: otherUser is whichever side is NOT the viewer.
  private async toMatchDetail(
    match: {
      id: string;
      user1Id: string;
      user1: UserSummary;
      user2: UserSummary;
      invitation: {
        date: Date;
        state: InvitationState;
        restaurant: { name: string; address: string };
      };
    },
    viewerId: string,
  ) {
    const otherUser =
      match.user1Id === viewerId ? match.user2 : match.user1;

    // Post-Date Reviews (BR-REVIEW-01): lets the client know when to swap
    // the countdown for the "How was your date?" prompt, and whether the
    // viewer already submitted their review for this match.
    const effectiveState = computeEffectiveState(
      match.invitation.state,
      match.invitation.date,
    );
    const existingReview = await this.prisma.review.findUnique({
      where: { matchId_reviewerId: { matchId: match.id, reviewerId: viewerId } },
    });
    const hasReviewed = existingReview !== null;

    return {
      id: match.id,
      restaurant: {
        name: match.invitation.restaurant.name,
        address: match.invitation.restaurant.address,
      },
      date: match.invitation.date,
      secondsUntil: secondsUntil(match.invitation.date),
      invitationState: effectiveState,
      hasReviewed,
      canReview: effectiveState === "FINISHED" && !hasReviewed,
      otherUser: toUserSummary(otherUser),
    };
  }
}

// Prisma throws a generic Error with this message shape on a unique
// constraint violation (see match.service.spec.ts's mock for the same
// convention used by Match creation's BR-MATCH-07 check).
function isUniqueConstraintViolation(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("Unique constraint failed")
  );
}