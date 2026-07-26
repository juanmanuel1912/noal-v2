import {
    fetchMyInvitations,
    fetchMyRequests,
    formatInvitationDate,
    STATE_LABELS,
    TYPE_LABELS,
    type InvitationState,
    type MyInvitation,
    type MyRequest,
} from '@/lib/invitations'
import { useQuery } from '@tanstack/react-query'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// Display order and badge styling per state.
const STATE_ORDER: InvitationState[] = [
    'AVAILABLE',
    'CLOSED',
    'CONFIRMED',
    'FINISHED',
    'CANCELLED',
    'DRAFT',
]

const STATE_BADGE: Record<InvitationState, { bg: string; text: string }> = {
    AVAILABLE: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
    CLOSED: { bg: 'bg-amber-50', text: 'text-amber-600' },
    CONFIRMED: { bg: 'bg-pink-50', text: 'text-pink-600' },
    FINISHED: { bg: 'bg-gray-100', text: 'text-gray-500' },
    CANCELLED: { bg: 'bg-red-50', text: 'text-red-500' },
    DRAFT: { bg: 'bg-gray-100', text: 'text-gray-500' },
}

type Tab = 'created' | 'requested'

export default function InvitationsScreen() {
    const [tab, setTab] = useState<Tab>('created')

    const myQuery = useQuery({
        queryKey: ['invitations', 'mine'],
        queryFn: fetchMyInvitations,
    })
    const requestsQuery = useQuery({
        queryKey: ['requests', 'mine'],
        queryFn: fetchMyRequests,
    })

    // Keep both lists fresh when returning from create/detail screens
    // (responding to a selection changes the requests list too).
    useFocusEffect(
        useCallback(() => {
            myQuery.refetch()
            requestsQuery.refetch()
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, []),
    )

    const activeQuery = tab === 'created' ? myQuery : requestsQuery

    const grouped = STATE_ORDER.map((state) => ({
        state,
        items: (myQuery.data ?? []).filter((inv) => inv.state === state),
    })).filter((group) => group.items.length > 0)

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView
                contentContainerStyle={{ paddingBottom: 32 }}
                refreshControl={
                    <RefreshControl
                        refreshing={activeQuery.isRefetching}
                        onRefresh={() => activeQuery.refetch()}
                        tintColor="#EC4899"
                    />
                }
            >
                <View className="px-5 pt-4 flex-row items-center justify-between">
                    <View className="flex-1 gap-1 pr-3">
                        <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                            My invitations
                        </Text>
                        <Text className="text-gray-500 text-base">
                            {tab === 'created'
                                ? "Dates you're hosting and who wants to join."
                                : "Dates you've asked to join and where you stand."}
                        </Text>
                    </View>
                    <Pressable
                        testID="invitations-create-button"
                        onPress={() => router.push('/invitations/create')}
                        className="w-12 h-12 bg-pink-500 rounded-full items-center justify-center"
                        style={{ shadowColor: '#EC4899', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 }}
                    >
                        <Text className="text-white text-2xl" style={{ lineHeight: 28 }}>+</Text>
                    </Pressable>
                </View>

                <View className="mx-5 mt-4 flex-row bg-gray-200 rounded-xl p-1">
                    <TabToggle
                        testID="invitations-tab-toggle-created"
                        label="Created"
                        active={tab === 'created'}
                        onPress={() => setTab('created')}
                    />
                    <TabToggle
                        testID="invitations-tab-toggle-requested"
                        label="Requested"
                        active={tab === 'requested'}
                        onPress={() => setTab('requested')}
                    />
                </View>

                {activeQuery.isLoading && (
                    <View className="py-16 items-center">
                        <ActivityIndicator size="large" color="#EC4899" />
                    </View>
                )}

                {activeQuery.isError && (
                    <View className="items-center mt-10 px-8 gap-2">
                        <Text style={{ fontSize: 36 }}>😕</Text>
                        <Text className="text-gray-400 text-sm text-center">
                            {tab === 'created'
                                ? 'Could not load your invitations. Pull to refresh.'
                                : 'Could not load your requests. Pull to refresh.'}
                        </Text>
                    </View>
                )}

                {tab === 'created' && (
                    <>
                        {myQuery.isSuccess && (myQuery.data?.length ?? 0) === 0 && (
                            <View className="items-center mt-10 px-8 gap-2">
                                <Text style={{ fontSize: 36 }}>✉️</Text>
                                <Text className="text-gray-900 font-semibold text-base text-center">
                                    No invitations yet
                                </Text>
                                <Text className="text-gray-400 text-sm text-center">
                                    Tap + to invite someone to a real lunch or dinner.
                                </Text>
                            </View>
                        )}

                        {grouped.map((group) => (
                            <View key={group.state} className="px-5 mt-6 gap-3">
                                <Text className="text-gray-500 text-sm font-semibold uppercase">
                                    {STATE_LABELS[group.state]}
                                </Text>
                                {group.items.map((inv) => (
                                    <InvitationRow key={inv.id} invitation={inv} />
                                ))}
                            </View>
                        ))}
                    </>
                )}

                {tab === 'requested' && (
                    <>
                        {requestsQuery.isSuccess &&
                            (requestsQuery.data?.length ?? 0) === 0 && (
                                <View className="items-center mt-10 px-8 gap-2">
                                    <Text style={{ fontSize: 36 }}>🙋</Text>
                                    <Text className="text-gray-900 font-semibold text-base text-center">
                                        No requests yet
                                    </Text>
                                    <Text className="text-gray-400 text-sm text-center">
                                        Swipe right on an invitation you like to ask to join.
                                    </Text>
                                </View>
                            )}

                        <View className="px-5 mt-6 gap-3">
                            {(requestsQuery.data ?? []).map((request) => (
                                <RequestRow key={request.requestId} request={request} />
                            ))}
                        </View>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    )
}

function TabToggle({
    testID,
    label,
    active,
    onPress,
}: {
    testID: string
    label: string
    active: boolean
    onPress: () => void
}) {
    return (
        <Pressable
            testID={testID}
            onPress={onPress}
            className={`flex-1 py-2 rounded-lg items-center ${active ? 'bg-white' : ''}`}
            style={
                active
                    ? { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 }
                    : undefined
            }
        >
            <Text
                className={`text-sm font-semibold ${active ? 'text-gray-900' : 'text-gray-500'}`}
            >
                {label}
            </Text>
        </Pressable>
    )
}

function InvitationRow({ invitation }: { invitation: MyInvitation }) {
    const badge = STATE_BADGE[invitation.state]
    return (
        <Pressable
            testID={`invitations-card-${invitation.id}`}
            onPress={() =>
                router.push({ pathname: '/invitations/[id]', params: { id: invitation.id } })
            }
            className="bg-white rounded-2xl p-4 flex-row items-center gap-3 border border-gray-100"
            style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
        >
            <View className="w-12 h-12 bg-pink-50 rounded-xl items-center justify-center">
                <Text style={{ fontSize: 22 }}>
                    {invitation.type === 'LUNCH' ? '🥗' : '🍷'}
                </Text>
            </View>
            <View className="flex-1">
                <Text className="text-gray-900 font-semibold text-base">
                    {TYPE_LABELS[invitation.type]} at {invitation.restaurant.name}
                </Text>
                <Text className="text-gray-500 text-sm mt-0.5">
                    {formatInvitationDate(invitation.date)}
                    {invitation.pendingRequestCount > 0
                        ? ` · ${invitation.pendingRequestCount} request${invitation.pendingRequestCount === 1 ? '' : 's'}`
                        : ''}
                </Text>
            </View>
            <View className={`${badge.bg} rounded-full px-3 py-1`}>
                <Text className={`${badge.text} text-xs font-semibold`}>
                    {STATE_LABELS[invitation.state]}
                </Text>
            </View>
        </Pressable>
    )
}

// Status badge for the requester-side list. "Selected" (host picked you,
// awaiting your answer) takes precedence over the raw PENDING status; the
// accept/reject actions live on the invitation detail screen.
function requestBadge(request: MyRequest): { label: string; bg: string; text: string } {
    if (request.isSelected && request.status === 'PENDING') {
        return { label: 'You were selected!', bg: 'bg-pink-50', text: 'text-pink-600' }
    }
    switch (request.status) {
        case 'PENDING':
            return { label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-600' }
        case 'ACCEPTED':
            return { label: 'Accepted', bg: 'bg-emerald-50', text: 'text-emerald-600' }
        case 'REJECTED':
            return { label: 'Rejected', bg: 'bg-red-50', text: 'text-red-500' }
        case 'WITHDRAWN':
            return { label: 'Withdrawn', bg: 'bg-gray-100', text: 'text-gray-500' }
    }
}

function RequestRow({ request }: { request: MyRequest }) {
    const badge = requestBadge(request)
    const { invitation } = request
    const creatorLabel = [
        invitation.creator.name ?? 'Someone',
        invitation.creator.age != null ? `${invitation.creator.age}` : null,
    ]
        .filter(Boolean)
        .join(', ')
    return (
        <Pressable
            testID={`requests-card-${request.requestId}`}
            onPress={() =>
                router.push({ pathname: '/invitations/[id]', params: { id: invitation.id } })
            }
            className="bg-white rounded-2xl p-4 gap-2 border border-gray-100"
            style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
        >
            {/* BR-DIRECT-12: this wasn't a request the user made — the inviter
                targeted them directly — so it gets a distinct header instead of
                the normal "you requested to join" framing below. Still taps
                through to the same invitation detail screen for accept/reject. */}
            {request.isDirect && (
                <View
                    testID={`invitations-requested-direct-badge-${request.requestId}`}
                    className="self-start flex-row items-center gap-1 bg-amber-50 rounded-full px-3 py-1"
                >
                    <Text className="text-amber-600 text-xs font-bold">
                        ✨ {creatorLabel} wants to invite you!
                    </Text>
                </View>
            )}
            <View className="flex-row items-center gap-3">
                <View className="w-12 h-12 bg-pink-50 rounded-xl items-center justify-center">
                    <Text style={{ fontSize: 22 }}>
                        {invitation.type === 'LUNCH' ? '🥗' : '🍷'}
                    </Text>
                </View>
                <View className="flex-1">
                    <Text className="text-gray-900 font-semibold text-base">
                        {TYPE_LABELS[invitation.type]} at {invitation.restaurant.name}
                    </Text>
                    <Text className="text-gray-500 text-sm mt-0.5">
                        {formatInvitationDate(invitation.date)}
                        {request.isDirect ? '' : ` · with ${creatorLabel}`}
                    </Text>
                </View>
                <View className={`${badge.bg} rounded-full px-3 py-1`}>
                    <Text className={`${badge.text} text-xs font-semibold`}>
                        {badge.label}
                    </Text>
                </View>
            </View>
        </Pressable>
    )
}
