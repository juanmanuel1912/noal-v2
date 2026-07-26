import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { RatingSummaryBadge } from '@/components/ui/RatingSummaryBadge'
import {
    apiErrorMessage,
    cancelInvitation,
    fetchInvitation,
    fetchInvitationRequests,
    formatInvitationDate,
    requestToJoin,
    selectRequest,
    STATE_LABELS,
    TYPE_LABELS,
    type RequestSummary,
} from '@/lib/invitations'
import { respondToRequest } from '@/lib/matches'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function InvitationDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>()
    const queryClient = useQueryClient()

    const detailQuery = useQuery({
        queryKey: ['invitations', id],
        queryFn: () => fetchInvitation(id!),
        enabled: !!id,
    })

    const invitation = detailQuery.data

    // Owner-only: pending requests with requester summaries.
    const requestsQuery = useQuery({
        queryKey: ['invitations', id, 'requests'],
        queryFn: () => fetchInvitationRequests(id!),
        enabled: !!id && invitation?.isOwner === true,
    })

    function invalidateAll() {
        queryClient.invalidateQueries({ queryKey: ['invitations'] })
    }

    const joinMutation = useMutation({
        mutationFn: () => requestToJoin(id!),
        onSuccess: () => {
            invalidateAll()
            Alert.alert('Request sent', 'The host will review your request.')
        },
        onError: (error) => Alert.alert('Could not send request', apiErrorMessage(error)),
    })

    const selectMutation = useMutation({
        mutationFn: (requestId: string) => selectRequest(id!, requestId),
        onSuccess: () => {
            invalidateAll()
            Alert.alert('Participant selected', 'Waiting for them to confirm.')
        },
        onError: (error) => Alert.alert('Could not select', apiErrorMessage(error)),
    })

    // Unit 4: the selected participant accepts/rejects the host's selection.
    const respondMutation = useMutation({
        mutationFn: (accept: boolean) =>
            respondToRequest(invitation!.myRequest!.id, accept),
        onSuccess: (result) => {
            invalidateAll()
            queryClient.invalidateQueries({ queryKey: ['matches'] })
            if (result.matchId) {
                router.replace({ pathname: '/matches/[id]', params: { id: result.matchId } })
            } else {
                Alert.alert('Invitation declined', 'The host has been notified.', [
                    { text: 'OK', onPress: () => router.replace('/(tabs)/invitations') },
                ])
            }
        },
        onError: (error) => Alert.alert('Could not respond', apiErrorMessage(error)),
    })

    const cancelMutation = useMutation({
        mutationFn: () => cancelInvitation(id!),
        onSuccess: () => {
            invalidateAll()
            router.back()
        },
        onError: (error) => Alert.alert('Could not cancel', apiErrorMessage(error)),
    })

    function confirmCancel() {
        Alert.alert('Cancel invitation', 'This cannot be undone. Cancel this invitation?', [
            { text: 'Keep it', style: 'cancel' },
            {
                text: 'Cancel invitation',
                style: 'destructive',
                onPress: () => cancelMutation.mutate(),
            },
        ])
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}>
                <View className="flex-1 px-5 py-4">
                    <Pressable
                        onPress={() => router.back()}
                        className="w-9 h-9 items-center justify-center -ml-2"
                        testID="invitation-detail-back-button"
                    >
                        <Text className="text-gray-900 text-xl">←</Text>
                    </Pressable>

                    {detailQuery.isLoading && (
                        <View className="py-24 items-center">
                            <ActivityIndicator size="large" color="#EC4899" />
                        </View>
                    )}

                    {detailQuery.isError && (
                        <View className="items-center mt-16 px-8 gap-2">
                            <Text style={{ fontSize: 36 }}>😕</Text>
                            <Text className="text-gray-400 text-sm text-center">
                                Could not load this invitation.
                            </Text>
                        </View>
                    )}

                    {invitation && (
                        <View className="gap-5 mt-4">
                            <View
                                className="bg-white rounded-2xl p-5 gap-4 border border-gray-100"
                                style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                            >
                                <View className="flex-row items-center justify-between">
                                    <View className="w-14 h-14 bg-pink-50 rounded-xl items-center justify-center">
                                        <Text style={{ fontSize: 26 }}>
                                            {invitation.type === 'LUNCH' ? '🥗' : '🍷'}
                                        </Text>
                                    </View>
                                    <View className="bg-pink-50 rounded-full px-3 py-1">
                                        <Text className="text-pink-600 text-xs font-semibold">
                                            {STATE_LABELS[invitation.state]}
                                        </Text>
                                    </View>
                                </View>
                                <View className="flex-row items-center gap-3">
                                    <Avatar
                                        name={invitation.creator.name ?? 'Someone'}
                                        photoUrl={invitation.creator.photos[0]}
                                        size={44}
                                        fontSize={16}
                                    />
                                    <View className="gap-1 flex-1">
                                        <Text className="text-gray-900 font-bold" style={{ fontSize: 24 }}>
                                            {TYPE_LABELS[invitation.type]} at {invitation.restaurant.name}
                                        </Text>
                                        <Text className="text-gray-500 text-base">
                                            Hosted by {invitation.creator.name ?? 'Someone'}
                                            {invitation.creator.age !== null ? `, ${invitation.creator.age}` : ''}
                                        </Text>
                                        <RatingSummaryBadge
                                            userId={invitation.creator.id}
                                            ratingSummary={invitation.creator.ratingSummary}
                                        />
                                    </View>
                                </View>
                                <View className="gap-2">
                                    <Text className="text-gray-600 text-sm">
                                        📍 {invitation.restaurant.address}
                                        {invitation.distanceKm !== null
                                            ? ` · ${invitation.distanceKm} km away`
                                            : ''}
                                    </Text>
                                    <Text className="text-gray-600 text-sm">
                                        🗓️ {formatInvitationDate(invitation.date)}
                                    </Text>
                                </View>
                                {invitation.message && (
                                    <Text className="text-gray-500 text-sm leading-5">
                                        “{invitation.message}”
                                    </Text>
                                )}
                            </View>

                            {invitation.isOwner ? (
                                <OwnerSection
                                    requests={requestsQuery.data}
                                    requestsLoading={requestsQuery.isLoading}
                                    canAct={invitation.state === 'AVAILABLE'}
                                    canCancel={
                                        invitation.state !== 'FINISHED' &&
                                        invitation.state !== 'CANCELLED'
                                    }
                                    selecting={selectMutation.isPending}
                                    cancelling={cancelMutation.isPending}
                                    onSelect={(requestId) => selectMutation.mutate(requestId)}
                                    onCancel={confirmCancel}
                                />
                            ) : (
                                <NonOwnerSection
                                    state={invitation.state}
                                    myRequestStatus={invitation.myRequest?.status ?? null}
                                    isSelected={invitation.myRequest?.isSelected ?? false}
                                    joining={joinMutation.isPending}
                                    responding={respondMutation.isPending}
                                    onJoin={() => joinMutation.mutate()}
                                    onRespond={(accept) => respondMutation.mutate(accept)}
                                />
                            )}
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    )
}

function OwnerSection({
    requests,
    requestsLoading,
    canAct,
    canCancel,
    selecting,
    cancelling,
    onSelect,
    onCancel,
}: {
    requests: RequestSummary[] | undefined
    requestsLoading: boolean
    canAct: boolean
    canCancel: boolean
    selecting: boolean
    cancelling: boolean
    onSelect: (requestId: string) => void
    onCancel: () => void
}) {
    return (
        <View className="gap-4">
            <View className="gap-2">
                <Text className="text-gray-900 font-semibold text-lg">Requests to join</Text>
                {requestsLoading && (
                    <View className="py-6 items-center">
                        <ActivityIndicator color="#EC4899" />
                    </View>
                )}
                {!requestsLoading && (requests?.length ?? 0) === 0 && (
                    <Text className="text-gray-400 text-sm">
                        No pending requests yet. They&apos;ll show up here.
                    </Text>
                )}
                {requests?.map((request) => (
                    <View
                        key={request.requestId}
                        className="bg-white rounded-2xl p-4 border border-gray-100 gap-3"
                        style={{ shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }}
                    >
                        <View className="flex-row items-center gap-3">
                            <Avatar
                                name={request.requester.name ?? 'Someone'}
                                photoUrl={request.requester.photos[0]}
                                size={44}
                                fontSize={16}
                            />
                            <View className="flex-1 gap-1">
                                <Text className="text-gray-900 font-semibold text-base">
                                    {request.requester.name ?? 'Someone'}
                                    {request.requester.age !== null ? `, ${request.requester.age}` : ''}
                                </Text>
                                <RatingSummaryBadge
                                    userId={request.requester.id}
                                    ratingSummary={request.requester.ratingSummary}
                                />
                                {request.requester.hobbies.length > 0 && (
                                    <Text className="text-gray-500 text-xs mt-0.5" numberOfLines={1}>
                                        {request.requester.hobbies.join(' · ')}
                                    </Text>
                                )}
                            </View>
                        </View>
                        {request.requester.bio && (
                            <Text className="text-gray-500 text-sm" numberOfLines={2}>
                                {request.requester.bio}
                            </Text>
                        )}
                        {request.isSelected ? (
                            <View
                                className="bg-pink-50 rounded-full px-3 py-1 self-start"
                                testID={`invitation-request-pending-${request.requestId}`}
                            >
                                <Text className="text-pink-600 text-xs font-semibold">
                                    Waiting for their response
                                </Text>
                            </View>
                        ) : (
                            canAct && (
                                <Button
                                    label="Select"
                                    testID={`invitation-request-select-${request.requestId}`}
                                    loading={selecting}
                                    onPress={() => onSelect(request.requestId)}
                                />
                            )
                        )}
                    </View>
                ))}
            </View>

            {canCancel && (
                <Button
                    label="Cancel invitation"
                    variant="outline"
                    testID="invitation-detail-cancel-button"
                    loading={cancelling}
                    onPress={onCancel}
                />
            )}
        </View>
    )
}

function NonOwnerSection({
    state,
    myRequestStatus,
    isSelected,
    joining,
    responding,
    onJoin,
    onRespond,
}: {
    state: string
    myRequestStatus: string | null
    isSelected: boolean
    joining: boolean
    responding: boolean
    onJoin: () => void
    onRespond: (accept: boolean) => void
}) {
    // Unit 4: this viewer's request is the one the host selected — respond now.
    if (myRequestStatus === 'PENDING' && isSelected) {
        return (
            <View
                className="bg-pink-50 rounded-2xl p-5 gap-4"
                testID="invitation-respond-section"
            >
                <View className="items-center gap-1">
                    <Text style={{ fontSize: 32 }}>🎉</Text>
                    <Text className="text-pink-600 font-bold text-lg">You were selected!</Text>
                    <Text className="text-pink-400 text-sm text-center">
                        The host picked you for this date. Confirm to make it official.
                    </Text>
                </View>
                <Button
                    label="Accept — it's a date!"
                    testID="invitation-respond-accept-button"
                    loading={responding}
                    onPress={() => onRespond(true)}
                />
                <Button
                    label="Decline"
                    variant="outline"
                    testID="invitation-respond-reject-button"
                    loading={responding}
                    onPress={() => onRespond(false)}
                />
            </View>
        )
    }
    if (myRequestStatus === 'PENDING') {
        return (
            <View
                className="bg-pink-50 rounded-2xl p-4 items-center"
                testID="invitation-detail-request-status"
            >
                <Text className="text-pink-600 font-semibold">Request sent ✓</Text>
                <Text className="text-pink-400 text-xs mt-1">
                    The host will review your request.
                </Text>
            </View>
        )
    }
    if (myRequestStatus !== null) {
        return (
            <View className="bg-gray-100 rounded-2xl p-4 items-center">
                <Text className="text-gray-500 font-semibold">
                    You already requested this invitation
                </Text>
            </View>
        )
    }
    if (state !== 'AVAILABLE') {
        return (
            <View className="bg-gray-100 rounded-2xl p-4 items-center">
                <Text className="text-gray-500 font-semibold">No longer available</Text>
            </View>
        )
    }
    return (
        <Button
            label="Request to join"
            testID="invitation-detail-request-button"
            loading={joining}
            onPress={onJoin}
        />
    )
}