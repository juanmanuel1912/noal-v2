import {
    apiErrorMessage,
    fetchAvailableInvitations,
    fetchOpenToInvite,
    formatInvitationDate,
    requestToJoin,
    TYPE_LABELS,
    type InvitationCard,
    type OpenToInviteUser,
} from '@/lib/invitations'
import { RatingSummaryBadge } from '@/components/ui/RatingSummaryBadge'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Animated, Dimensions, Pressable, Text, View } from 'react-native'
import Swiper from 'react-native-deck-swiper'
import { SafeAreaView } from 'react-native-safe-area-context'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

// Matches the swiper's default `horizontalThreshold` (width / 4) — the exact
// drag distance at which releasing counts as a completed swipe. All of the
// in-progress visual/haptic feedback below is tuned relative to this value so
// it lines up with when the swipe would actually register.
const SWIPE_COMPLETE_DISTANCE = SCREEN_WIDTH / 4
// Feedback starts almost the instant a drag begins — just a few pixels in —
// per repeated user feedback that the like/pass direction needs to be
// obvious immediately, not after a noticeable drag.
const EARLY_SIGNAL_DISTANCE = SWIPE_COMPLETE_DISTANCE * 0.05
const MAX_TINT_OPACITY = 0.45

function clamp01(value: number) {
    return Math.min(Math.max(value, 0), 1)
}

// Direct/Targeted Invitations: the Discover deck merges two card kinds —
// tagged with `kind` so the swipe/tap handlers can branch without a runtime
// shape check (functional design's mixed-deck approach, simple concatenation).
type DeckCard =
    | ({ kind: 'invitation' } & InvitationCard)
    | ({ kind: 'person' } & OpenToInviteUser)

// 0 until the early threshold, ramping linearly to 1 exactly at the distance
// that would complete the swipe on release.
function dragProgress(offsetX: number) {
    return clamp01(
        (Math.abs(offsetX) - EARLY_SIGNAL_DISTANCE) / (SWIPE_COMPLETE_DISTANCE - EARLY_SIGNAL_DISTANCE),
    )
}

// Real discovery deck (Unit 3): swipe right to request to join, swipe left to
// skip, tap a card to open the invitation detail.
export default function HomeScreen() {
    const queryClient = useQueryClient()
    const [deckExhausted, setDeckExhausted] = useState(false)

    const feedQuery = useQuery({
        queryKey: ['invitations', 'available'],
        queryFn: fetchAvailableInvitations,
        // The deck consumes cards destructively — don't refetch mid-swipe.
        staleTime: Infinity,
    })

    // Direct/Targeted Invitations (BR-DIRECT-08): the "people" feed, merged
    // client-side into the same deck as the open-invitations feed above.
    const peopleQuery = useQuery({
        queryKey: ['users', 'open-to-invite'],
        queryFn: fetchOpenToInvite,
        staleTime: Infinity,
    })

    // Refresh the deck whenever the tab regains focus with no cards loaded.
    useFocusEffect(
        useCallback(() => {
            if (deckExhausted) {
                setDeckExhausted(false)
                feedQuery.refetch()
                peopleQuery.refetch()
            }
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [deckExhausted]),
    )

    const requestMutation = useMutation({
        mutationFn: (invitationId: string) => requestToJoin(invitationId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['invitations'] })
        },
        onError: (error) => {
            // BR-INV-17/18/19 error cases surface as a friendly alert, not a crash.
            Alert.alert('Could not send request', apiErrorMessage(error))
        },
    })

    // Simple concatenation is enough for the MVP — invitation cards first,
    // then opted-in people (functional design: "a light touch, not critical
    // to get perfectly even").
    const cards: DeckCard[] = [
        ...(feedQuery.data ?? []).map((c): DeckCard => ({ kind: 'invitation', ...c })),
        ...(peopleQuery.data ?? []).map((p): DeckCard => ({ kind: 'person', ...p })),
    ]

    const isLoading = feedQuery.isLoading || peopleQuery.isLoading
    const isError = feedQuery.isError || peopleQuery.isError
    const isSuccess = feedQuery.isSuccess && peopleQuery.isSuccess

    // Tracks which card in `cards` is currently on top plus its live drag
    // offset, so the front card can render a continuous color tint and the
    // icon/text stamp can appear early (see EARLY_SIGNAL_DISTANCE above).
    const [activeIndex, setActiveIndex] = useState(0)
    const [dragX, setDragX] = useState(0)
    const prevDragXRef = useRef(0)

    // A fresh fetch replaces the whole deck — reset drag tracking so a stale
    // tint/index from the previous deck can't leak onto the new one.
    useEffect(() => {
        setActiveIndex(0)
        setDragX(0)
        prevDragXRef.current = 0
    }, [feedQuery.dataUpdatedAt, peopleQuery.dataUpdatedAt])

    function handleRefresh() {
        setDeckExhausted(false)
        feedQuery.refetch()
        peopleQuery.refetch()
    }

    function handleSwiping(x: number) {
        // Fire a single light haptic tick the moment the drag crosses the
        // early-signal threshold, as an additional non-visual cue.
        const wasBelow = Math.abs(prevDragXRef.current) <= EARLY_SIGNAL_DISTANCE
        const isAbove = Math.abs(x) > EARLY_SIGNAL_DISTANCE
        if (wasBelow && isAbove) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        }
        prevDragXRef.current = x
        setDragX(x)
    }

    function handleSwiped(index: number) {
        setActiveIndex(index + 1)
        setDragX(0)
        prevDragXRef.current = 0
    }

    function handleSwipeAborted() {
        setDragX(0)
        prevDragXRef.current = 0
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <View className="px-5 pt-4 gap-1">
                <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                    Discover
                </Text>
                <Text className="text-gray-500 text-base">
                    Swipe right to request a seat at the table.
                </Text>
            </View>

            {isLoading && (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color="#EC4899" />
                </View>
            )}

            {!isLoading && isError && (
                <View className="flex-1 items-center justify-center px-8 gap-3">
                    <Text style={{ fontSize: 36 }}>😕</Text>
                    <Text className="text-gray-500 text-center">
                        Could not load invitations.
                    </Text>
                    <Pressable
                        onPress={handleRefresh}
                        className="bg-pink-500 rounded-xl px-6 py-3"
                        testID="home-feed-retry-button"
                    >
                        <Text className="text-white font-semibold">Try again</Text>
                    </Pressable>
                </View>
            )}

            {isSuccess && (cards.length === 0 || deckExhausted) && (
                <View className="flex-1 items-center justify-center px-8 gap-3">
                    <Text style={{ fontSize: 36 }}>🍽️</Text>
                    <Text className="text-gray-900 font-semibold text-lg text-center">
                        No invitations right now
                    </Text>
                    <Text className="text-gray-500 text-sm text-center">
                        Check back soon, or create your own invitation.
                    </Text>
                    <Pressable
                        onPress={handleRefresh}
                        className="bg-pink-500 rounded-xl px-6 py-3 mt-2"
                        testID="home-feed-refresh-button"
                    >
                        <Text className="text-white font-semibold">Refresh</Text>
                    </Pressable>
                </View>
            )}

            {isSuccess && cards.length > 0 && !deckExhausted && (
                <View className="flex-1">
                    <Swiper<DeckCard>
                        key={`${feedQuery.dataUpdatedAt}-${peopleQuery.dataUpdatedAt}`}
                        cards={cards}
                        renderCard={(card, index) =>
                            card ? (
                                card.kind === 'invitation' ? (
                                    <DeckCard
                                        card={card}
                                        // Only the current front card is being dragged — every
                                        // other stacked card behind it stays untinted.
                                        dragX={index === activeIndex ? dragX : 0}
                                    />
                                ) : (
                                    <PersonCard
                                        card={card}
                                        dragX={index === activeIndex ? dragX : 0}
                                    />
                                )
                            ) : null
                        }
                        onSwipedRight={(index) => {
                            const card = cards[index]
                            if (!card) return
                            if (card.kind === 'invitation') {
                                requestMutation.mutate(card.id)
                            } else {
                                // Direct/Targeted Invitations: swiping right on a person
                                // card doesn't call an API — it opens the pre-filled
                                // create-invitation form instead (BR-DIRECT flow).
                                router.push({
                                    pathname: '/invitations/create',
                                    params: {
                                        targetUserId: card.id,
                                        targetName: card.name ?? '',
                                        targetPhoto: card.photos[0] ?? '',
                                    },
                                })
                            }
                        }}
                        onTapCard={(index) => {
                            const card = cards[index]
                            if (card && card.kind === 'invitation') {
                                router.push({
                                    pathname: '/invitations/[id]',
                                    params: { id: card.id },
                                })
                            }
                        }}
                        onSwiping={handleSwiping}
                        onSwiped={handleSwiped}
                        onSwipedAborted={handleSwipeAborted}
                        onSwipedAll={() => setDeckExhausted(true)}
                        backgroundColor="transparent"
                        stackSize={3}
                        stackSeparation={14}
                        cardVerticalMargin={24}
                        verticalSwipe={false}
                        animateCardOpacity
                        animateOverlayLabelsOpacity
                        // Lowers the point at which the label starts fading in (default is
                        // width/4) so the stamp begins appearing at EARLY_SIGNAL_DISTANCE —
                        // just ~5% of the way to a completed swipe — instead of only near the end.
                        overlayOpacityHorizontalThreshold={EARLY_SIGNAL_DISTANCE}
                        // Ramp opacity from 0 at EARLY_SIGNAL_DISTANCE up to fully visible
                        // exactly at SWIPE_COMPLETE_DISTANCE, the point a release registers
                        // as a swipe. Default range only started the ramp at width/4.
                        inputOverlayLabelsOpacityRangeX={[
                            -SWIPE_COMPLETE_DISTANCE,
                            -EARLY_SIGNAL_DISTANCE,
                            0,
                            EARLY_SIGNAL_DISTANCE,
                            SWIPE_COMPLETE_DISTANCE,
                        ]}
                        overlayLabels={{
                            left: {
                                style: {
                                    // Wrapper is absolutely positioned at 100% width/height of the
                                    // card (see react-native-deck-swiper's default
                                    // overlayLabelWrapperStyle), so centering alignItems/
                                    // justifyContent here centers the stamp on the card itself
                                    // rather than pinning it to a corner.
                                    wrapper: {
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        transform: [{ rotate: '-10deg' }],
                                    },
                                },
                                // Icon + text stamp (instead of plain rotated text) makes the
                                // NOPE signal readable at a glance, on top of the full-card
                                // tint rendered in DeckCard.
                                element: (
                                    <View
                                        style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            gap: 8,
                                            borderColor: '#EF4444',
                                            borderWidth: 5,
                                            borderRadius: 16,
                                            backgroundColor: 'rgba(239, 68, 68, 0.22)',
                                            paddingVertical: 10,
                                            paddingHorizontal: 20,
                                        }}
                                    >
                                        <MaterialIcons name="cancel" size={36} color="#EF4444" />
                                        <Text
                                            style={{
                                                color: '#EF4444',
                                                fontSize: 34,
                                                fontWeight: '900',
                                                letterSpacing: 3,
                                            }}
                                        >
                                            NOPE
                                        </Text>
                                    </View>
                                ),
                            },
                            right: {
                                style: {
                                    wrapper: {
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        transform: [{ rotate: '10deg' }],
                                    },
                                },
                                element: (
                                    <View
                                        style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            gap: 8,
                                            borderColor: '#10B981',
                                            borderWidth: 5,
                                            borderRadius: 16,
                                            backgroundColor: 'rgba(16, 185, 129, 0.22)',
                                            paddingVertical: 10,
                                            paddingHorizontal: 20,
                                        }}
                                    >
                                        <MaterialIcons name="favorite" size={34} color="#10B981" />
                                        <Text
                                            style={{
                                                color: '#10B981',
                                                fontSize: 34,
                                                fontWeight: '900',
                                                letterSpacing: 3,
                                            }}
                                        >
                                            LIKE
                                        </Text>
                                    </View>
                                ),
                            },
                        }}
                    />
                </View>
            )}
        </SafeAreaView>
    )
}

// Number of hobby chips shown on a card — space is limited, so only show the
// first few; the full list is still available on the invitation detail screen.
const MAX_VISIBLE_HOBBIES = 5

// Reassurance badge shared by both card kinds — a solid, high-contrast pill
// with a looping pulse dot in the top-right corner. Parameterized by
// label/color so the invitation feed's green "Free Lunch/Dinner" badge and
// the people feed's amber "Invite Me" badge share one implementation
// instead of duplicating the pulse animation.
function PulsingBadge({ label, color, testID }: { label: string; color: string; testID?: string }) {
    const pulseAnim = useRef(new Animated.Value(1)).current
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 0.25,
                    duration: 700,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 700,
                    useNativeDriver: true,
                }),
            ]),
        )
        loop.start()
        return () => loop.stop()
    }, [pulseAnim])

    return (
        <View
            pointerEvents="none"
            testID={testID}
            className="flex-row items-center gap-2 rounded-full px-4 py-2.5"
            style={{
                position: 'absolute',
                top: 12,
                right: 12,
                backgroundColor: color,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 6,
                elevation: 6,
            }}
        >
            <Animated.View
                style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: '#FFFFFF',
                    opacity: pulseAnim,
                }}
            />
            <Text className="text-white font-extrabold" style={{ fontSize: 14, letterSpacing: 0.3 }}>
                {label}
            </Text>
        </View>
    )
}

function DeckCard({ card, dragX = 0 }: { card: InvitationCard; dragX?: number }) {
    const photoUrl = card.creator.photos[0]
    const [imageFailed, setImageFailed] = useState(false)
    const showPhoto = !!photoUrl && !imageFailed

    // Full-card tint that grows continuously with drag distance — green to the
    // right (like), red to the left (pass). This is the primary "unmistakable"
    // signal: unlike the corner stamp it covers the whole card, and it starts
    // fading in at EARLY_SIGNAL_DISTANCE, before the swipe would complete.
    const tintProgress = dragProgress(dragX)
    const tintRgb = dragX >= 0 ? '16, 185, 129' : '239, 68, 68'
    const tintOpacity = tintProgress * MAX_TINT_OPACITY

    const bio = card.creator.bio?.trim()
    const hobbies = card.creator.hobbies.slice(0, MAX_VISIBLE_HOBBIES)

    return (
        <View
            testID={`home-invitation-card-${card.id}`}
            className="bg-white rounded-3xl border border-gray-100 overflow-hidden"
            style={{
                height: '78%',
                shadowColor: '#000',
                shadowOpacity: 0.08,
                shadowRadius: 12,
                elevation: 4,
            }}
        >
            {/* Creator's photo; falls back to the invitation-type emoji when absent
                or when the URL fails to load (BR-PROF-08: photos may be placeholders). */}
            <View className="flex-1 bg-pink-100 items-center justify-center">
                {showPhoto ? (
                    <Image
                        source={{ uri: photoUrl }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="cover"
                        transition={200}
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <Text style={{ fontSize: 64 }}>{card.type === 'LUNCH' ? '🥗' : '🍷'}</Text>
                )}
                {/* "Free lunch/dinner, host pays" signal — every card in this feed is
                    an AVAILABLE invitation by definition, so this both reassures that
                    the swipe-right action will go through AND sells the core hook:
                    it's free for the person swiping, the card creator (host) is the
                    one paying. Solid, high-contrast green + bold white text + a
                    larger pulsing dot makes it the first thing the eye catches on the
                    card. pointerEvents="none" keeps it from intercepting swipe
                    gestures, and it sits in the top-right corner so it never covers
                    the centered LIKE/NOPE stamp. */}
                <PulsingBadge
                    testID="home-invitation-card-open-indicator"
                    color="#059669"
                    label={card.type === 'LUNCH' ? 'Free Lunch' : 'Free Dinner'}
                />
            </View>
            <View className="p-5 gap-2">
                <Text className="text-gray-900 font-bold" style={{ fontSize: 22 }}>
                    {card.creator.name ?? 'Someone'}
                    {card.creator.age !== null ? `, ${card.creator.age}` : ''}
                </Text>
                {card.creator.profession && (
                    <Text className="text-gray-500 text-sm -mt-1">{card.creator.profession}</Text>
                )}
                <RatingSummaryBadge
                    userId={card.creator.id}
                    ratingSummary={card.creator.ratingSummary}
                />
                {/* Fuller pitch, spelled out since the corner badge only has room for
                    "Free Lunch/Dinner" — makes the host-pays angle explicit. */}
                <Text className="text-pink-600 text-sm font-bold -mt-1">
                    {card.type === 'LUNCH'
                        ? "🍽️ Lunch's on them — swipe right"
                        : "🍽️ Dinner's on them — swipe right"}
                </Text>
                <View className="flex-row items-center gap-2">
                    <View className="bg-pink-50 rounded-full px-3 py-1">
                        <Text className="text-pink-600 text-xs font-semibold">
                            {TYPE_LABELS[card.type]}
                        </Text>
                    </View>
                    {card.distanceKm !== null && (
                        <Text className="text-gray-400 text-xs">{card.distanceKm} km away</Text>
                    )}
                </View>
                <Text className="text-gray-600 text-sm">📍 {card.restaurant.name}</Text>
                <Text className="text-gray-600 text-sm">🗓️ {formatInvitationDate(card.date)}</Text>
                {bio ? (
                    <Text className="text-gray-600 text-sm" numberOfLines={2}>
                        {bio}
                    </Text>
                ) : null}
                {hobbies.length > 0 && (
                    <View className="flex-row flex-wrap gap-2 mt-1">
                        {hobbies.map((hobby) => (
                            <View key={hobby} className="bg-pink-50 rounded-full px-3 py-1.5">
                                <Text className="text-pink-600 text-xs font-medium">{hobby}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
            <View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: 24,
                    backgroundColor: `rgba(${tintRgb}, ${tintOpacity})`,
                }}
            />
        </View>
    )
}

// Direct/Targeted Invitations (BR-DIRECT-08/09): "person" card for an
// opted-in user with no invitation of their own. Swiping right navigates to
// the pre-filled create-invitation form instead of calling an API (handled
// by the parent's onSwipedRight branch) — same tint/haptic feedback as
// DeckCard, just no restaurant/date/type since there isn't one yet.
function PersonCard({ card, dragX = 0 }: { card: OpenToInviteUser; dragX?: number }) {
    const photoUrl = card.photos[0]
    const [imageFailed, setImageFailed] = useState(false)
    const showPhoto = !!photoUrl && !imageFailed

    const tintProgress = dragProgress(dragX)
    const tintRgb = dragX >= 0 ? '16, 185, 129' : '239, 68, 68'
    const tintOpacity = tintProgress * MAX_TINT_OPACITY

    const bio = card.bio?.trim()
    const hobbies = card.hobbies.slice(0, MAX_VISIBLE_HOBBIES)

    return (
        <View
            testID={`home-open-to-invite-card-${card.id}`}
            className="bg-white rounded-3xl border border-gray-100 overflow-hidden"
            style={{
                height: '78%',
                shadowColor: '#000',
                shadowOpacity: 0.08,
                shadowRadius: 12,
                elevation: 4,
            }}
        >
            <View className="flex-1 bg-amber-100 items-center justify-center">
                {showPhoto ? (
                    <Image
                        source={{ uri: photoUrl }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="cover"
                        transition={200}
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <Text style={{ fontSize: 64 }}>🙋</Text>
                )}
                {/* Amber "Invite Me" badge — same pulsing-dot mechanism as the
                    invitation feed's green badge, distinct color/copy since this
                    is a person opted in to being invited, not an open invitation. */}
                <PulsingBadge
                    testID="home-open-to-invite-card-badge"
                    color="#D97706"
                    label="Invite Me"
                />
            </View>
            <View className="p-5 gap-2">
                <Text className="text-gray-900 font-bold" style={{ fontSize: 22 }}>
                    {card.name ?? 'Someone'}
                    {card.age !== null ? `, ${card.age}` : ''}
                </Text>
                {card.profession && (
                    <Text className="text-gray-500 text-sm -mt-1">{card.profession}</Text>
                )}
                <RatingSummaryBadge userId={card.id} ratingSummary={card.ratingSummary} />
                <Text className="text-amber-600 text-sm font-bold -mt-1">
                    ✨ Open to being invited — swipe right
                </Text>
                {card.distanceKm !== null && (
                    <Text className="text-gray-400 text-xs">{card.distanceKm} km away</Text>
                )}
                {bio ? (
                    <Text className="text-gray-600 text-sm" numberOfLines={2}>
                        {bio}
                    </Text>
                ) : null}
                {hobbies.length > 0 && (
                    <View className="flex-row flex-wrap gap-2 mt-1">
                        {hobbies.map((hobby) => (
                            <View key={hobby} className="bg-amber-50 rounded-full px-3 py-1.5">
                                <Text className="text-amber-600 text-xs font-medium">{hobby}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
            <View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: 24,
                    backgroundColor: `rgba(${tintRgb}, ${tintOpacity})`,
                }}
            />
        </View>
    )
}