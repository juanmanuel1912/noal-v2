import type { ReviewRating } from "@prisma/client";
import { PrismaService } from "./prisma.service";

// Post-Date Reviews (BR-REVIEW-05/06/07/08): the ONE aggregation helper,
// reused by every profile-facing response (InvitationService's
// getAvailable/getOpenToInvite/getById) so the query and tie-break logic
// never drift across call sites. Reviews are never exposed individually —
// only this aggregate.
export type RatingSummary = {
  dominantRating: ReviewRating | null;
  totalRatings: number;
};

// BR-REVIEW-05: ties broken toward the more positive rating.
const TIE_BREAK_ORDER: ReviewRating[] = ["EXCELLENT", "NORMAL", "BAD"];

// Pure function so the tie-break rule is directly unit-testable.
export function computeRatingSummary(ratings: ReviewRating[]): RatingSummary {
  if (ratings.length === 0) {
    // BR-REVIEW-07: zero reviews -> no fabricated default, just null.
    return { dominantRating: null, totalRatings: 0 };
  }

  const counts: Record<ReviewRating, number> = { BAD: 0, NORMAL: 0, EXCELLENT: 0 };
  for (const rating of ratings) counts[rating]++;

  let dominant = TIE_BREAK_ORDER[0];
  for (const candidate of TIE_BREAK_ORDER) {
    if (counts[candidate] > counts[dominant]) dominant = candidate;
  }

  return { dominantRating: dominant, totalRatings: ratings.length };
}

// BR-REVIEW-06: totalRatings counts every review ever received, regardless
// of dominant value. Called once per user — acceptable N+1 at this MVP scale
// (see reviews-code-generation-plan.md).
export async function getRatingSummary(
  prisma: PrismaService,
  userId: string,
): Promise<RatingSummary> {
  const reviews = await prisma.review.findMany({
    where: { revieweeId: userId },
    select: { rating: true },
  });
  return computeRatingSummary(reviews.map((r) => r.rating));
}