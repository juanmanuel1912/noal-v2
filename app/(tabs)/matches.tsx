import { Avatar } from '@/components/ui/Avatar'
import { MatchAnimation } from '@/components/ui/MatchAnimation'
import { api } from '@/lib/api'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

interface LikeReceived {
    likeId: string
    likedAt: string
    fromUser: {
        id: string
        name: string
        age: number
        bio: string
        gender: string
        location: string        // ← add this
        personalityTraits: string[]
        interests: string[]
        hasPhoto: boolean
        relationshipGoal: string
    }
}

interface Match {
    id: string
    matchedAt: string
    isPhotoUnlocked: boolean
    matchedUser: {
        id: string
        name: string
        age: number
        bio: string
        gender: string
        personalityTraits: string[]
        interests: string[]
        hasPhoto: boolean
    }
}

export default function MatchesScreen() {
    const [likes, setLikes] = useState<LikeReceived[]>([])
    const [matches, setMatches] = useState<Match[]>([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [responding, setResponding] = useState<string | null>(null)
    const [newMatch, setNewMatch] = useState<Match | null>(null)

    useEffect(() => { fetchAll() }, [])

    async function fetchAll() {
        try {
            const [likesRes, matchesRes] = await Promise.all([
                api.get('/match/likes'),
                api.get('/match'),
            ])
            setLikes(likesRes.data)
            setMatches(matchesRes.data)
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    async function handleRespond(likeId: string, accept: boolean, fromUser?: LikeReceived['fromUser']) {
        setResponding(likeId)
        try {
            const { data } = await api.post(`/match/likes/${likeId}/respond`, { accept })
            await fetchAll()

            // Show match animation if accepted
            if (accept && data.matched && fromUser) {
                const matchedData = matches.find(m => m.matchedUser.id === fromUser.id)
                    || {
                    id: data.matchId,
                    matchedAt: new Date().toISOString(),
                    isPhotoUnlocked: false,
                    matchedUser: fromUser,
                }
                setNewMatch(matchedData as Match)
            }
        } catch (e) {
            console.error(e)
        } finally {
            setResponding(null)
        }
    }

    if (loading) {
        return (
            <View className="flex-1 bg-zinc-950 items-center justify-center">
                <ActivityIndicator color="#ec4899" size="large" />
            </View>
        )
    }

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 32 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => { setRefreshing(true); fetchAll() }}
                        tintColor="#ec4899"
                    />
                }
            >
                <View className="px-6 pt-4 pb-2">
                    <Text className="text-white text-2xl font-bold">Matches</Text>
                </View>

                {likes.length > 0 && (
                    <View className="mt-4">
                        <Text className="text-zinc-500 text-xs font-semibold uppercase tracking-wider px-6 mb-3">
                            ♥ {likes.length} {likes.length === 1 ? 'person likes' : 'people like'} you
                        </Text>
                        {likes.map((like) => (
                            <LikeCard
                                key={like.likeId}
                                like={like}
                                responding={responding === like.likeId}
                                onAccept={() => handleRespond(like.likeId, true, like.fromUser)}
                                onDecline={() => handleRespond(like.likeId, false)}
                            />
                        ))}
                    </View>
                )}

                {matches.length > 0 && (
                    <View className="mt-6">
                        <Text className="text-zinc-500 text-xs font-semibold uppercase tracking-wider px-6 mb-3">
                            ✦ {matches.length} {matches.length === 1 ? 'match' : 'matches'}
                        </Text>
                        {matches.map((match) => (
                            <MatchCard key={match.id} match={match} />
                        ))}
                    </View>
                )}

                {likes.length === 0 && matches.length === 0 && (
                    <View className="flex-1 items-center justify-center mt-32 px-8">
                        <Text style={{ fontSize: 48 }}>✦</Text>
                        <Text className="text-white text-xl font-bold mt-4 text-center">
                            No likes yet
                        </Text>
                        <Text className="text-zinc-500 text-base text-center mt-2">
                            Keep discovering people.{'\n'}Likes will show up here.
                        </Text>
                    </View>
                )}
            </ScrollView>

            {/* Match animation overlay */}
            {newMatch && (
                <MatchAnimation
                    visible={!!newMatch}
                    matchedUser={newMatch.matchedUser}
                    onContinue={() => setNewMatch(null)}
                    onChat={() => {
                        setNewMatch(null)
                        router.push({
                            pathname: `/chat/[matchId]`,
                            params: {
                                matchId: newMatch.id,
                                name: newMatch.matchedUser.name,
                                gender: newMatch.matchedUser.gender ?? 'other',
                            },
                        } as any)
                    }}
                />
            )}
        </SafeAreaView>
    )
}

function LikeCard({ like, responding, onAccept, onDecline }: {
    like: LikeReceived
    responding: boolean
    onAccept: () => void
    onDecline: () => void
}) {
    const { fromUser } = like

    return (
        <View style={{
            marginHorizontal: 16, marginBottom: 12,
            backgroundColor: '#0f0f0f',
            borderRadius: 20, borderWidth: 0.5, borderColor: '#1f1f1f',
            overflow: 'hidden',
        }}>
            <View style={{ height: 2, backgroundColor: '#ec4899' }} />

            <View style={{ padding: 16, gap: 14 }}>
                {/* Header row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar name={fromUser.name} size={52} fontSize={18} />

                    <View style={{ flex: 1 }}>
                        <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>
                            {fromUser.name}, {fromUser.age}
                        </Text>
                        <Text style={{ color: '#52525b', fontSize: 13, marginTop: 2 }}>
                            {fromUser.location ? `${fromUser.location} · ` : ''}
                            {goalShort(fromUser.relationshipGoal)}
                        </Text>
                    </View>

                    <View style={{
                        backgroundColor: 'rgba(236,72,153,0.1)',
                        borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
                        borderWidth: 1, borderColor: 'rgba(236,72,153,0.25)',
                    }}>
                        <Text style={{ color: '#f9a8d4', fontSize: 12, fontWeight: '600' }}>Likes you</Text>
                    </View>
                </View>

                {/* Bio */}
                {!!fromUser.bio && (
                    <Text style={{ color: '#71717a', fontSize: 14, lineHeight: 20, fontStyle: 'italic' }}>
                        "{fromUser.bio}"
                    </Text>
                )}

                {/* Traits */}
                {fromUser.personalityTraits?.length > 0 && (
                    <View style={{ gap: 6 }}>
                        <Text style={{ color: '#3f3f46', fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' }}>
                            Personality
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                            {fromUser.personalityTraits.map((t) => (
                                <View key={t} style={{
                                    backgroundColor: 'rgba(236,72,153,0.08)',
                                    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5,
                                    borderWidth: 1, borderColor: 'rgba(236,72,153,0.2)',
                                }}>
                                    <Text style={{ color: '#f9a8d4', fontSize: 12, fontWeight: '500' }}>
                                        {t.charAt(0).toUpperCase() + t.slice(1)}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Interests */}
                {fromUser.interests?.length > 0 && (
                    <View style={{ gap: 6 }}>
                        <Text style={{ color: '#3f3f46', fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' }}>
                            Into
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                            {fromUser.interests.slice(0, 5).map((i) => (
                                <View key={i} style={{
                                    backgroundColor: '#1a1a1a', borderRadius: 8,
                                    paddingHorizontal: 10, paddingVertical: 5,
                                    borderWidth: 1, borderColor: '#2a2a2a',
                                }}>
                                    <Text style={{ color: '#71717a', fontSize: 12 }}>{i}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Buttons */}
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    <Pressable
                        onPress={onDecline}
                        disabled={responding}
                        style={{
                            flex: 1, paddingVertical: 13, borderRadius: 14,
                            backgroundColor: '#1a1a1a',
                            borderWidth: 1, borderColor: '#2a2a2a',
                            alignItems: 'center', opacity: responding ? 0.5 : 1,
                        }}
                    >
                        <Text style={{ color: '#52525b', fontWeight: '600', fontSize: 14 }}>Decline</Text>
                    </Pressable>
                    <Pressable
                        onPress={onAccept}
                        disabled={responding}
                        style={{
                            flex: 2, paddingVertical: 13, borderRadius: 14,
                            backgroundColor: '#ec4899',
                            alignItems: 'center', opacity: responding ? 0.5 : 1,
                        }}
                    >
                        {responding
                            ? <ActivityIndicator color="#fff" size="small" />
                            : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Accept</Text>
                        }
                    </Pressable>
                </View>
            </View>
        </View>
    )
}


function MatchCard({ match }: { match: Match }) {
    return (
        <Pressable
            onPress={() => router.push({
                pathname: `/chat/[matchId]`,
                params: {
                    matchId: match.id,
                    name: match.matchedUser.name,
                    gender: match.matchedUser.gender ?? 'other',
                },
            } as any)}
            style={{
                marginHorizontal: 16, marginBottom: 10,
                backgroundColor: '#0f0f0f',
                borderRadius: 20, borderWidth: 0.5, borderColor: '#1f1f1f',
                padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14,
            }}
        >
            <Avatar name={match.matchedUser.name} size={52} fontSize={18} />

            <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                    {match.matchedUser.name}, {match.matchedUser.age}
                </Text>
                {match.matchedUser.personalityTraits?.length > 0 && (
                    <Text style={{ color: '#52525b', fontSize: 13, marginTop: 3 }}>
                        {match.matchedUser.personalityTraits.slice(0, 2).map(t =>
                            t.charAt(0).toUpperCase() + t.slice(1)
                        ).join(' · ')}
                    </Text>
                )}
                <Text style={{ color: '#3f3f46', fontSize: 12, marginTop: 4 }}>
                    Tap to chat
                </Text>
            </View>

            <View style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: 'rgba(236,72,153,0.1)',
                borderWidth: 1, borderColor: 'rgba(236,72,153,0.3)',
                alignItems: 'center', justifyContent: 'center',
            }}>
                <Text style={{ color: '#ec4899', fontSize: 16 }}>→</Text>
            </View>
        </Pressable>
    )
}
function goalLabel(goal: string) {
    const map: Record<string, string> = {
        long_term: '💍 Long-term',
        casual: '✌️ Casual',
        friendship: '🤝 Friendship',
        figuring_out: '🤔 Figuring out',
    }
    return map[goal] ?? goal
}
function goalShort(goal: string) {
    const map: Record<string, string> = {
        long_term: 'Long-term',
        casual: 'Casual',
        friendship: 'Friendship',
        figuring_out: 'Figuring out',
    }
    return map[goal] ?? goal
}