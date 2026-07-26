import { ratingSummaryLabel, type RatingSummary } from '@/lib/reviews'
import { Text, View } from 'react-native'

interface RatingSummaryBadgeProps {
    userId: string
    ratingSummary?: RatingSummary
    className?: string
}

// Post-Date Reviews (BR-REVIEW-07): a small pill shown wherever a person's
// public info is displayed to someone else — DeckCard/PersonCard on the
// Discover feed, and the creator/requester summaries on invitation detail.
// Renders nothing when there are no reviews yet (no fabricated default),
// and is intentionally separate from the unrelated green/amber pulsing
// "Free Lunch"/"Invite Me" badges on the Discover cards.
export function RatingSummaryBadge({ userId, ratingSummary, className }: RatingSummaryBadgeProps) {
    const label = ratingSummaryLabel(ratingSummary)
    if (!label) return null

    return (
        <View
            testID={`rating-summary-${userId}`}
            className={`self-start bg-gray-100 rounded-full px-3 py-1 ${className ?? ''}`}
        >
            <Text className="text-gray-600 text-xs font-medium">{label}</Text>
        </View>
    )
}
