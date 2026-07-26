import { api } from './api'

// Post-Date Reviews (BR-REVIEW-01..12): shared rating type, aggregate
// summary shape, and the submit helper — following the lib/matches.ts /
// lib/invitations.ts pattern for typed API helpers.

export type Rating = 'BAD' | 'NORMAL' | 'EXCELLENT'

// BR-REVIEW-05/06/07: dominantRating is null when totalRatings is 0 — no
// fabricated default, and callers should render nothing in that case.
export interface RatingSummary {
    dominantRating: Rating | null
    totalRatings: number
}

export interface SubmitReviewResult {
    id: string
    rating: Rating
}

// BR-REVIEW-01/02/03/12: the backend enforces FINISHED-only, one-per-match,
// participant-only, and a valid rating value — errors surface via
// apiErrorMessage same as every other mutation in this app.
export async function submitReview(
    matchId: string,
    rating: Rating,
): Promise<SubmitReviewResult> {
    const { data } = await api.post<SubmitReviewResult>(`/matches/${matchId}/review`, {
        rating,
    })
    return data
}

// UI helpers shared by every place a rating-summary badge is rendered
// (DeckCard, PersonCard, invitation detail's creator/requesters).
export const RATING_FACE: Record<Rating, string> = {
    BAD: '😞',
    NORMAL: '😐',
    EXCELLENT: '😃',
}

const RATING_LABEL: Record<Rating, string> = {
    BAD: 'mostly rough',
    NORMAL: 'mostly decent',
    EXCELLENT: 'mostly excellent',
}

// BR-REVIEW-07: returns null when there's nothing to show — callers should
// render nothing (not a fabricated "no reviews yet" placeholder) in that case.
export function ratingSummaryLabel(summary: RatingSummary | null | undefined): string | null {
    if (!summary || summary.totalRatings === 0 || !summary.dominantRating) return null
    return `${RATING_FACE[summary.dominantRating]} ${RATING_LABEL[summary.dominantRating]} (${summary.totalRatings})`
}
