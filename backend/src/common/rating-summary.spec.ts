import type { ReviewRating } from "@prisma/client";
import { computeRatingSummary, getRatingSummary } from "./rating-summary";

// Tests for the shared Post-Date Reviews aggregation helper (BR-REVIEW-05/06/07).

describe("computeRatingSummary (BR-REVIEW-05/06/07)", () => {
  it("returns dominantRating: null and totalRatings: 0 for a user with zero reviews", () => {
    expect(computeRatingSummary([])).toEqual({
      dominantRating: null,
      totalRatings: 0,
    });
  });

  it("picks the rating with the most occurrences", () => {
    const ratings: ReviewRating[] = [
      "EXCELLENT",
      "EXCELLENT",
      "EXCELLENT",
      "NORMAL",
      "BAD",
    ];
    expect(computeRatingSummary(ratings)).toEqual({
      dominantRating: "EXCELLENT",
      totalRatings: 5,
    });
  });

  it("BR-REVIEW-05: a tie between EXCELLENT and NORMAL breaks toward EXCELLENT", () => {
    const ratings: ReviewRating[] = ["EXCELLENT", "EXCELLENT", "NORMAL", "NORMAL"];
    expect(computeRatingSummary(ratings)).toEqual({
      dominantRating: "EXCELLENT",
      totalRatings: 4,
    });
  });

  it("BR-REVIEW-05: a tie between NORMAL and BAD breaks toward NORMAL", () => {
    const ratings: ReviewRating[] = ["NORMAL", "BAD"];
    expect(computeRatingSummary(ratings)).toEqual({
      dominantRating: "NORMAL",
      totalRatings: 2,
    });
  });

  it("BR-REVIEW-05: a three-way tie breaks toward EXCELLENT (most positive)", () => {
    const ratings: ReviewRating[] = ["EXCELLENT", "NORMAL", "BAD"];
    expect(computeRatingSummary(ratings)).toEqual({
      dominantRating: "EXCELLENT",
      totalRatings: 3,
    });
  });

  it("BR-REVIEW-06: totalRatings counts every review regardless of dominant value", () => {
    const ratings: ReviewRating[] = ["BAD", "BAD", "BAD", "BAD", "EXCELLENT"];
    const result = computeRatingSummary(ratings);
    expect(result.dominantRating).toBe("BAD");
    expect(result.totalRatings).toBe(5);
  });
});

describe("getRatingSummary (queries reviews where revieweeId = userId)", () => {
  it("only counts reviews where the user is the reviewee, not the reviewer", async () => {
    const allReviews = [
      { revieweeId: "user-a", rating: "EXCELLENT" as ReviewRating },
      { revieweeId: "user-a", rating: "EXCELLENT" as ReviewRating },
      { revieweeId: "user-b", rating: "BAD" as ReviewRating },
    ];
    const prisma: any = {
      review: {
        findMany: async ({ where }: any) =>
          allReviews
            .filter((r) => r.revieweeId === where.revieweeId)
            .map((r) => ({ rating: r.rating })),
      },
    };

    const summaryA = await getRatingSummary(prisma, "user-a");
    expect(summaryA).toEqual({ dominantRating: "EXCELLENT", totalRatings: 2 });

    const summaryC = await getRatingSummary(prisma, "user-c");
    expect(summaryC).toEqual({ dominantRating: null, totalRatings: 0 });
  });
});
