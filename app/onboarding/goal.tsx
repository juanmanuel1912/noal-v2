import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import type { RelationshipGoal } from '@/types'
import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const OPTIONS: { value: RelationshipGoal; label: string; sub: string }[] = [
    { value: 'long_term', label: 'Long-term relationship', sub: 'Looking for something real and lasting' },
    { value: 'casual', label: 'Casual dating', sub: 'Keep things light and fun' },
    { value: 'friendship', label: 'Friendship first', sub: 'Start as friends, see where it goes' },
    { value: 'figuring_out', label: 'Still figuring out', sub: 'Open to whatever feels right' },
]

export default function GoalScreen() {
    const { relationshipGoal, setRelationshipGoal } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={4} total={7} />
            <View className="flex-1 px-6 justify-between py-6">
                <View className="gap-6">
                    <View className="gap-1">
                        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', lineHeight: 36 }}>
                            What are you{'\n'}looking for?
                        </Text>
                        <Text style={{ color: '#52525b', fontSize: 14, marginTop: 6 }}>
                            Be honest — it leads to better matches
                        </Text>
                    </View>

                    <View style={{ gap: 10 }}>
                        {OPTIONS.map((opt) => {
                            const selected = relationshipGoal === opt.value
                            return (
                                <Pressable
                                    key={opt.value}
                                    onPress={() => setRelationshipGoal(opt.value)}
                                    style={{
                                        flexDirection: 'row', alignItems: 'center',
                                        padding: 16, borderRadius: 16,
                                        backgroundColor: selected ? 'rgba(236,72,153,0.08)' : '#111111',
                                        borderWidth: selected ? 1.5 : 1,
                                        borderColor: selected ? '#ec4899' : '#27272a',
                                    }}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text style={{
                                            fontSize: 15, fontWeight: '600',
                                            color: selected ? '#f9a8d4' : '#fff',
                                        }}>
                                            {opt.label}
                                        </Text>
                                        <Text style={{ fontSize: 13, color: '#52525b', marginTop: 3 }}>
                                            {opt.sub}
                                        </Text>
                                    </View>
                                    <View style={{
                                        width: 22, height: 22, borderRadius: 11,
                                        borderWidth: 2,
                                        borderColor: selected ? '#ec4899' : '#3f3f46',
                                        backgroundColor: selected ? '#ec4899' : 'transparent',
                                        alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        {selected && (
                                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</Text>
                                        )}
                                    </View>
                                </Pressable>
                            )
                        })}
                    </View>
                </View>

                <Button
                    label="Continue"
                    onPress={() => router.push('/onboarding/traits')}
                    disabled={!relationshipGoal}
                />
            </View>
        </SafeAreaView>
    )
}