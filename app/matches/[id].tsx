import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { apiErrorMessage, formatInvitationDate } from '@/lib/invitations'
import { countdownLabel, fetchMatch } from '@/lib/matches'
import { scheduleMatchReminders } from '@/lib/notifications'
import { RATING_FACE, submitReview, type Rating } from '@/lib/reviews'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// Unit 4: confirmed match detail — both users, restaurant, date, and a live
// countdown (BR-MATCH-08: computed client-side from the raw date).
export default function MatchDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>()
    const queryClient = useQueryClient()

    const matchQuery = useQuery({
        queryKey: ['matches', id],
        queryFn: () => fetchMatch(id!),
        enabled: !!id,
    })

    const match = matchQuery.data

    // Tick every second so the countdown stays live.
    const [now, setNow] = useState(() => new Date())
    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    // BR-MATCH-09/10: schedule the two local reminders once per match
    // (idempotent via AsyncStorage inside scheduleMatchReminders).
    useEffect(() => {
        if (match && new Date(match.date).getTime() > Date.now()) {
            scheduleMatchReminders(match.id, match.date)
        }
    }, [match])

    // Post-Date Reviews (BR-REVIEW-01..12): once the invitation reads as
    // FINISHED, swap the countdown for a "How was your date?" prompt. Fully
    // optional (BR-REVIEW is never a blocker) — tapping a face just submits
    // and shows a brief "Thanks!" before hiding the prompt.
    const [justReviewed, setJustReviewed] = useState(false)
    const reviewMutation = useMutation({
        mutationFn: (rating: Rating) => submitReview(id!, rating),
        onSuccess: () => {
            setJustReviewed(true)
            queryClient.invalidateQueries({ queryKey: ['matches', id] })
        },
        onError: (error) => {
            Alert.alert('Could not submit review', apiErrorMessage(error))
        },
    })

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}>
                <View className="flex-1 px-5 py-4 justify-between">
                    <View className="gap-6">
                        <Pressable
                            onPress={() => router.back()}
                            className="w-9 h-9 items-center justify-center -ml-2"
                            testID="match-detail-back-button"
                        >
                            <Text className="text-gray-900 text-xl">←</Text>
                        </Pressable>

                        {matchQuery.isLoading && (
                            <View className="py-24 items-center">
                                <ActivityIndicator size="large" color="#EC4899" />
                            </View>
                        )}

                        {matchQuery.isError && (
                            <View className="items-center mt-16 px-8 gap-2">
                                <Text style={{ fontSize: 36 }}>😕</Text>
                                <Text className="text-gray-400 text-sm text-center">
                                    Could not load this match.
                                </Text>
                            </View>
                        )}

                        {match && (
                            <>
                                <View className="items-center gap-4 mt-4">
                                    <View className="flex-row items-center gap-4">
                                        <View className="w-20 h-20 bg-pink-100 rounded-full items-center justify-center">
                                            <Text style={{ fontSize: 34 }}>🧑</Text>
                                        </View>
                                        <Text style={{ fontSize: 34 }}>💘</Text>
                                        <Avatar
                                            name={match.otherUser.name ?? 'Match'}
                                            photoUrl={match.otherUser.photos[0]}
                                            size={80}
                                            fontSize={30}
                                        />
                                    </View>
                                    <Text
                                        className="text-gray-900 font-bold text-center"
                                        style={{ fontSize: 28 }}
                                    >
                                        It&apos;s a date!
                                    </Text>
                                    <Text className="text-gray-500 text-base text-center">
                                        You and {match.otherUser.name ?? 'your match'}
                                        {match.otherUser.age !== null
                                            ? ` (${match.otherUser.age})`
                                            : ''}{' '}
                                        are meeting at {match.restaurant.name}.
                                    </Text>
                                </View>

                                {match.invitationState === 'FINISHED' ? (
                                    match.hasReviewed || justReviewed ? (
                                        <View
                                            className="bg-white rounded-2xl p-5 gap-2 border border-gray-100 items-center"
                                            style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                                        >
                                            <Text style={{ fontSize: 28 }}>🙏</Text>
                                            <Text className="text-gray-500 text-sm text-center">
                                                {justReviewed
                                                    ? 'Thanks for the feedback!'
                                                    : 'Hope you had a great time!'}
                                            </Text>
                                        </View>
                                    ) : (
                                        <View
                                            testID="match-review-prompt"
                                            className="bg-white rounded-2xl p-5 gap-4 border border-gray-100 items-center"
                                            style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                                        >
                                            <Text className="text-gray-900 font-semibold text-base">
                                                How was your date?
                                            </Text>
                                            <View className="flex-row gap-6">
                                                <Pressable
                                                    testID="match-review-face-bad"
                                                    disabled={reviewMutation.isPending}
                                                    onPress={() => reviewMutation.mutate('BAD')}
                                                    className="w-14 h-14 items-center justify-center"
                                                >
                                                    <Text style={{ fontSize: 34 }}>{RATING_FACE.BAD}</Text>
                                                </Pressable>
                                                <Pressable
                                                    testID="match-review-face-normal"
                                                    disabled={reviewMutation.isPending}
                                                    onPress={() => reviewMutation.mutate('NORMAL')}
                                                    className="w-14 h-14 items-center justify-center"
                                                >
                                                    <Text style={{ fontSize: 34 }}>{RATING_FACE.NORMAL}</Text>
                                                </Pressable>
                                                <Pressable
                                                    testID="match-review-face-excellent"
                                                    disabled={reviewMutation.isPending}
                                                    onPress={() => reviewMutation.mutate('EXCELLENT')}
                                                    className="w-14 h-14 items-center justify-center"
                                                >
                                                    <Text style={{ fontSize: 34 }}>{RATING_FACE.EXCELLENT}</Text>
                                                </Pressable>
                                            </View>
                                            {reviewMutation.isPending && (
                                                <ActivityIndicator color="#EC4899" />
                                            )}
                                        </View>
                                    )
                                ) : (
                                    <View
                                        className="bg-white rounded-2xl p-5 gap-3 border border-gray-100 items-center"
                                        style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                                    >
                                        <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
                                            Countdown to your date
                                        </Text>
                                        <Text
                                            className="text-pink-500 font-bold"
                                            style={{ fontSize: 36 }}
                                            testID="match-detail-countdown"
                                        >
                                            {countdownLabel(match.date, now)}
                                        </Text>
                                    </View>
                                )}

                                <View
                                    className="bg-white rounded-2xl p-5 gap-2 border border-gray-100"
                                    style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                                >
                                    <Text className="text-gray-600 text-sm">
                                        📍 {match.restaurant.name} · {match.restaurant.address}
                                    </Text>
                                    <Text className="text-gray-600 text-sm">
                                        🗓️ {formatInvitationDate(match.date)}
                                    </Text>
                                </View>
                            </>
                        )}
                    </View>

                    <View className="mt-8">
                        <Button
                            label="Back to matches"
                            variant="outline"
                            testID="match-detail-back-to-matches-button"
                            onPress={() => router.replace('/(tabs)/matches')}
                        />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    )
}