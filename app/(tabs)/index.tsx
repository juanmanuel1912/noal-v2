import { Avatar } from '@/components/ui/Avatar'
import { api } from '@/lib/api'
import type { DiscoverProfile } from '@/types'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Dimensions, Pressable, ScrollView, Text, View } from 'react-native'
import Swiper from 'react-native-deck-swiper'
import { SafeAreaView } from 'react-native-safe-area-context'

const { height: SCREEN_HEIGHT } = Dimensions.get('window')

export default function DiscoverScreen() {
  const [profiles, setProfiles] = useState<DiscoverProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [cardIndex, setCardIndex] = useState(0)
  const swiperRef = useRef<Swiper<DiscoverProfile>>(null)

  useEffect(() => { fetchProfiles() }, [])

  async function fetchProfiles() {
    try {
      const { data } = await api.get('/user/discover')
      setProfiles(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleSwipe(index: number, action: 'like' | 'pass') {
    const profile = profiles[index]
    if (!profile) return
    try {
      await api.post('/match/swipe', {
        targetUserId: String(profile.id),
        action,
      })
    } catch (e: any) {
      console.error('Swipe error:', e?.response?.data)
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#ec4899" size="large" />
      </View>
    )
  }

  if (profiles.length === 0 || cardIndex >= profiles.length) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
        <Text style={{ fontSize: 40, marginBottom: 16 }}>✦</Text>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
          You're all caught up
        </Text>
        <Text style={{ color: '#52525b', fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 22 }}>
          No more profiles right now.{'\n'}Check back later!
        </Text>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#09090b' }}>
      {/* Header */}
      <View style={{
        paddingHorizontal: 24, paddingTop: 8, paddingBottom: 4,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>✦ chance</Text>
        <Text style={{ color: '#3f3f46', fontSize: 13 }}>{profiles.length - cardIndex} left</Text>
      </View>

      {/* Swiper */}
      <View style={{ flex: 1 }}>
        <Swiper
          ref={swiperRef}
          cards={profiles}
          cardIndex={cardIndex}
          renderCard={(profile) => (
            <ProfileCard
              profile={profile}
              onLike={() => swiperRef.current?.swipeRight()}
              onPass={() => swiperRef.current?.swipeLeft()}
            />
          )}
          onSwipedRight={(i) => { setCardIndex(i + 1); handleSwipe(i, 'like') }}
          onSwipedLeft={(i) => { setCardIndex(i + 1); handleSwipe(i, 'pass') }}
          backgroundColor="transparent"
          stackSize={2}
          stackScale={6}
          stackSeparation={14}
          disableTopSwipe
          disableBottomSwipe
          animateOverlayLabelsOpacity
          overlayLabels={{
            left: {
              title: 'PASS',
              style: {
                label: {
                  color: '#ef4444', fontSize: 26, fontWeight: '800',
                  borderColor: '#ef4444', borderWidth: 2.5,
                  borderRadius: 8, padding: 8,
                },
                wrapper: {
                  flexDirection: 'column', alignItems: 'flex-end',
                  justifyContent: 'flex-start', marginTop: 48, marginLeft: -16,
                },
              },
            },
            right: {
              title: 'LIKE',
              style: {
                label: {
                  color: '#ec4899', fontSize: 26, fontWeight: '800',
                  borderColor: '#ec4899', borderWidth: 2.5,
                  borderRadius: 8, padding: 8,
                },
                wrapper: {
                  flexDirection: 'column', alignItems: 'flex-start',
                  justifyContent: 'flex-start', marginTop: 48, marginRight: -16,
                },
              },
            },
          }}
          cardHorizontalMargin={12}
          cardVerticalMargin={6}
        />
      </View>
    </SafeAreaView>
  )
}

function ProfileCard({
  profile,
  onLike,
  onPass,
}: {
  profile: DiscoverProfile
  onLike: () => void
  onPass: () => void
}) {
  const CARD_HEIGHT = SCREEN_HEIGHT * 0.78

  const goalMap: Record<string, string> = {
    long_term: 'Long-term relationship',
    casual: 'Casual dating',
    friendship: 'Friendship first',
    figuring_out: 'Still figuring out',
  }

  return (
    <View style={{
      height: CARD_HEIGHT,
      backgroundColor: '#0f0f0f',
      borderRadius: 24,
      borderWidth: 0.5,
      borderColor: '#1f1f1f',
      overflow: 'hidden',
    }}>

      {/* Top — avatar + name */}
      <View style={{
        backgroundColor: '#141414',
        paddingTop: 28, paddingBottom: 20,
        paddingHorizontal: 24,
        alignItems: 'center',
        borderBottomWidth: 0.5,
        borderBottomColor: '#1f1f1f',
        gap: 10,
      }}>
        <Avatar name={profile.name} size={82} fontSize={30} />

        <View style={{ alignItems: 'center', gap: 3 }}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>
            {profile.name}, {profile.age}
          </Text>
          {!!profile.location && (
            <Text style={{ color: '#52525b', fontSize: 13 }}>
              {profile.location} · Bengaluru
            </Text>
          )}
          <Text style={{ color: '#71717a', fontSize: 13 }}>
            {goalMap[profile.relationshipGoal] ?? profile.relationshipGoal}
          </Text>
        </View>

        {profile.hasPhoto && (
          <View style={{
            backgroundColor: 'rgba(236,72,153,0.08)',
            borderWidth: 1, borderColor: 'rgba(236,72,153,0.2)',
            borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4,
          }}>
            <Text style={{ color: '#f9a8d4', fontSize: 11 }}>
              Photo unlocks after match
            </Text>
          </View>
        )}
      </View>

      {/* Scrollable content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 18, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Bio */}
        {!!profile.bio && (
          <View style={{
            backgroundColor: '#1a1a1a', borderRadius: 12,
            padding: 14, borderLeftWidth: 2, borderLeftColor: '#ec4899',
          }}>
            <Text style={{ color: '#d4d4d8', fontSize: 14, lineHeight: 22, fontStyle: 'italic' }}>
              "{profile.bio}"
            </Text>
          </View>
        )}

        {/* Personality */}
        {profile.personalityTraits?.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{
              color: '#3f3f46', fontSize: 10, fontWeight: '700',
              letterSpacing: 1.4, textTransform: 'uppercase',
            }}>
              Personality
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
              {profile.personalityTraits.map((t) => (
                <View key={t} style={{
                  backgroundColor: 'rgba(236,72,153,0.08)',
                  borderWidth: 1, borderColor: 'rgba(236,72,153,0.2)',
                  borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
                }}>
                  <Text style={{ color: '#f9a8d4', fontSize: 13, fontWeight: '500' }}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Interests */}
        {profile.interests?.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{
              color: '#3f3f46', fontSize: 10, fontWeight: '700',
              letterSpacing: 1.4, textTransform: 'uppercase',
            }}>
              Into
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
              {profile.interests.map((i) => (
                <View key={i} style={{
                  backgroundColor: '#1a1a1a',
                  borderWidth: 1, borderColor: '#272727',
                  borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
                }}>
                  <Text style={{ color: '#a1a1aa', fontSize: 13 }}>{i}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Looking for */}
        <View style={{
          backgroundColor: '#1a1a1a', borderRadius: 12, padding: 14,
          borderWidth: 1, borderColor: '#272727',
        }}>
          <Text style={{ color: '#3f3f46', fontSize: 10, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 6 }}>
            Looking for
          </Text>
          <Text style={{ color: '#a1a1aa', fontSize: 14 }}>
            {goalMap[profile.relationshipGoal] ?? profile.relationshipGoal}
          </Text>
        </View>
      </ScrollView>

      {/* Buttons inside card at bottom */}
      <View style={{
        flexDirection: 'row',
        paddingHorizontal: 20, paddingVertical: 16,
        borderTopWidth: 0.5, borderTopColor: '#1f1f1f',
        backgroundColor: '#0f0f0f',
        gap: 12,
      }}>
        <Pressable
          onPress={onPass}
          style={{
            flex: 1, height: 52, borderRadius: 16,
            backgroundColor: '#1a1a1a',
            borderWidth: 1, borderColor: '#2a2a2a',
            alignItems: 'center', justifyContent: 'center',
            flexDirection: 'row', gap: 8,
          }}
        >
          <Text style={{ color: '#ef4444', fontSize: 18 }}>✕</Text>
          <Text style={{ color: '#71717a', fontSize: 15, fontWeight: '600' }}>Pass</Text>
        </Pressable>

        <Pressable
          onPress={onLike}
          style={{
            flex: 2, height: 52, borderRadius: 16,
            backgroundColor: '#ec4899',
            alignItems: 'center', justifyContent: 'center',
            flexDirection: 'row', gap: 8,
          }}
        >
          <Text style={{ color: '#fff', fontSize: 18 }}>♥</Text>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Like</Text>
        </Pressable>
      </View>

    </View>
  )
}