import { useEffect, useRef } from 'react'
import {
    Animated, Dimensions,
    Pressable,
    Text,
    View
} from 'react-native'

const { width, height } = Dimensions.get('window')

interface Props {
    visible: boolean
    matchedUser: { name: string; age: number; gender: string }
    onContinue: () => void
    onChat: () => void
}

export function MatchAnimation({ visible, matchedUser, onContinue, onChat }: Props) {
    const opacity = useRef(new Animated.Value(0)).current
    const scale = useRef(new Animated.Value(0.7)).current
    const titleY = useRef(new Animated.Value(40)).current
    const cardsScale = useRef(new Animated.Value(0.8)).current

    useEffect(() => {
        if (!visible) return

        // Reset
        opacity.setValue(0)
        scale.setValue(0.7)
        titleY.setValue(40)
        cardsScale.setValue(0.8)

        // Animate in
        Animated.sequence([
            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 1, duration: 300,
                    useNativeDriver: true,
                }),
                Animated.spring(scale, {
                    toValue: 1, tension: 65, friction: 7,
                    useNativeDriver: true,
                }),
            ]),
            Animated.parallel([
                Animated.spring(titleY, {
                    toValue: 0, tension: 65, friction: 8,
                    useNativeDriver: true,
                }),
                Animated.spring(cardsScale, {
                    toValue: 1, tension: 65, friction: 7,
                    useNativeDriver: true,
                }),
            ]),
        ]).start()
    }, [visible])

    if (!visible) return null

    const avatarEmoji = matchedUser.gender === 'male' ? '👨'
        : matchedUser.gender === 'female' ? '👩' : '🧑'

    return (
        <Animated.View style={{
            position: 'absolute', top: 0, left: 0,
            width, height, zIndex: 999,
            backgroundColor: 'rgba(0,0,0,0.95)',
            alignItems: 'center', justifyContent: 'center',
            opacity,
        }}>
            {/* Floating particles */}
            <Particles />

            <Animated.View style={{
                alignItems: 'center', paddingHorizontal: 32,
                transform: [{ scale }],
            }}>
                {/* It's a match text */}
                <Animated.View style={{
                    transform: [{ translateY: titleY }],
                    alignItems: 'center', marginBottom: 40,
                }}>
                    <Text style={{
                        fontSize: 14, color: '#ec4899',
                        fontWeight: '600', letterSpacing: 3,
                        textTransform: 'uppercase', marginBottom: 8,
                    }}>
                        It's a match
                    </Text>
                    <Text style={{
                        fontSize: 42, color: '#fff',
                        fontWeight: '800', textAlign: 'center',
                        lineHeight: 48,
                    }}>
                        You both{'\n'}liked each{'\n'}other ✦
                    </Text>
                    <Text style={{
                        fontSize: 16, color: '#71717a',
                        marginTop: 12, textAlign: 'center',
                    }}>
                        Start a conversation with {matchedUser.name}
                    </Text>
                </Animated.View>

                {/* Avatar cards */}
                <Animated.View style={{
                    flexDirection: 'row', gap: 20,
                    marginBottom: 48,
                    transform: [{ scale: cardsScale }],
                }}>
                    {/* Your card */}
                    <View style={{
                        width: 110, height: 130,
                        backgroundColor: '#1a1a1a',
                        borderRadius: 20, borderWidth: 2,
                        borderColor: '#333',
                        alignItems: 'center', justifyContent: 'center', gap: 8,
                    }}>
                        <Text style={{ fontSize: 46 }}>🧑</Text>
                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>You</Text>
                    </View>

                    {/* Heart */}
                    <View style={{ alignSelf: 'center' }}>
                        <PulsingHeart />
                    </View>

                    {/* Their card */}
                    <View style={{
                        width: 110, height: 130,
                        backgroundColor: '#1a1a1a',
                        borderRadius: 20, borderWidth: 2,
                        borderColor: '#ec4899',
                        alignItems: 'center', justifyContent: 'center', gap: 8,
                    }}>
                        <Text style={{ fontSize: 46 }}>{avatarEmoji}</Text>
                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>
                            {matchedUser.name}
                        </Text>
                    </View>
                </Animated.View>

                {/* Buttons */}
                <View style={{ width: '100%', gap: 12 }}>
                    <Pressable
                        onPress={onChat}
                        style={{
                            backgroundColor: '#ec4899',
                            borderRadius: 18, paddingVertical: 16,
                            alignItems: 'center',
                        }}
                    >
                        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                            Send a message ✦
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={onContinue}
                        style={{
                            backgroundColor: 'transparent',
                            borderRadius: 18, paddingVertical: 16,
                            alignItems: 'center',
                        }}
                    >
                        <Text style={{ color: '#52525b', fontSize: 15 }}>
                            Keep discovering
                        </Text>
                    </Pressable>
                </View>
            </Animated.View>
        </Animated.View>
    )
}

// Pulsing heart between the two cards
function PulsingHeart() {
    const scale = useRef(new Animated.Value(1)).current

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scale, {
                    toValue: 1.3, duration: 600,
                    useNativeDriver: true,
                }),
                Animated.timing(scale, {
                    toValue: 1, duration: 600,
                    useNativeDriver: true,
                }),
            ])
        ).start()
    }, [])

    return (
        <Animated.Text style={{
            fontSize: 28, transform: [{ scale }],
        }}>
            ♥
        </Animated.Text>
    )
}

// Floating sparkle particles
function Particles() {
    const particles = Array.from({ length: 8 }, (_, i) => ({
        id: i,
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 6 + 4,
        opacity: useRef(new Animated.Value(0)).current,
        translateY: useRef(new Animated.Value(0)).current,
    }))

    useEffect(() => {
        particles.forEach((p, i) => {
            Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 200),
                    Animated.parallel([
                        Animated.timing(p.opacity, {
                            toValue: 0.6, duration: 1000,
                            useNativeDriver: true,
                        }),
                        Animated.timing(p.translateY, {
                            toValue: -60, duration: 2000,
                            useNativeDriver: true,
                        }),
                    ]),
                    Animated.timing(p.opacity, {
                        toValue: 0, duration: 500,
                        useNativeDriver: true,
                    }),
                ])
            ).start()
        })
    }, [])

    return (
        <View style={{ position: 'absolute', width, height, pointerEvents: 'none' }}>
            {particles.map((p) => (
                <Animated.View
                    key={p.id}
                    style={{
                        position: 'absolute',
                        left: p.x, top: p.y,
                        width: p.size, height: p.size,
                        borderRadius: p.size / 2,
                        backgroundColor: '#ec4899',
                        opacity: p.opacity,
                        transform: [{ translateY: p.translateY }],
                    }}
                />
            ))}
        </View>
    )
}