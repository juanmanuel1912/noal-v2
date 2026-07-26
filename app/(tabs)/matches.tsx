import { countdownLabel, fetchMyMatches } from '@/lib/matches'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// Unit 4: confirmed matches (both sides said yes) with countdown to the date.
export default function MatchesScreen() {
    const matchesQuery = useQuery({
        queryKey: ['matches', 'mine'],
        queryFn: fetchMyMatches,
    })

    const matches = matchesQuery.data ?? []

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
                <View className="px-5 pt-4 gap-1">
                    <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                        Matches
                    </Text>
                    <Text className="text-gray-500 text-base">
                        Confirmed dates — see the details and countdown.
                    </Text>
                </View>

                {matchesQuery.isLoading && (
                    <View className="py-24 items-center">
                        <ActivityIndicator size="large" color="#EC4899" />
                    </View>
                )}

                {matchesQuery.isError && (
                    <View className="items-center mt-16 px-8 gap-2">
                        <Text style={{ fontSize: 36 }}>😕</Text>
                        <Text className="text-gray-400 text-sm text-center">
                            Could not load your matches. Pull to refresh or try again later.
                        </Text>
                    </View>
                )}

                <View className="px-5 mt-6 gap-3">
                    {matches.map((match) => (
                        <Pressable
                            key={match.id}
                            testID={`matches-card-${match.id}`}
                            onPress={() =>
                                router.push({ pathname: '/matches/[id]', params: { id: match.id } })
                            }
                            className="bg-white rounded-2xl p-4 flex-row items-center gap-3 border border-gray-100"
                            style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                        >
                            <View className="w-12 h-12 bg-pink-100 rounded-full items-center justify-center">
                                <Text style={{ fontSize: 22 }}>👤</Text>
                            </View>
                            <View className="flex-1">
                                <Text className="text-gray-900 font-semibold text-base">
                                    {match.otherUser.name ?? 'Someone'}
                                    {match.otherUser.age !== null ? `, ${match.otherUser.age}` : ''}
                                </Text>
                                <Text className="text-gray-500 text-sm mt-0.5" numberOfLines={1}>
                                    {match.restaurant.name}
                                </Text>
                            </View>
                            <View className="bg-pink-50 rounded-full px-3 py-1">
                                <Text className="text-pink-600 text-xs font-semibold">
                                    {countdownLabel(match.date)}
                                </Text>
                            </View>
                        </Pressable>
                    ))}
                </View>

                {matchesQuery.isSuccess && matches.length === 0 && (
                    <View className="items-center mt-10 px-8 gap-2">
                        <Text style={{ fontSize: 36 }}>💘</Text>
                        <Text className="text-gray-400 text-sm text-center">
                            No confirmed dates yet. When you and a host both say yes, your match
                            shows up here.
                        </Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    )
}