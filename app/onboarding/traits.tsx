import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import type { PersonalityTrait } from '@/types'
import { router } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const TRAITS: { value: PersonalityTrait; label: string; desc: string }[] = [
    { value: 'introvert', label: 'Introvert', desc: 'Recharge alone' },
    { value: 'extrovert', label: 'Extrovert', desc: 'Energised by people' },
    { value: 'ambivert', label: 'Ambivert', desc: 'Bit of both' },
    { value: 'adventurous', label: 'Adventurous', desc: 'Love new experiences' },
    { value: 'homebody', label: 'Homebody', desc: 'Cosy is best' },
    { value: 'creative', label: 'Creative', desc: 'Art, music, ideas' },
    { value: 'analytical', label: 'Analytical', desc: 'Logic first' },
    { value: 'empathetic', label: 'Empathetic', desc: 'Feel deeply' },
    { value: 'ambitious', label: 'Ambitious', desc: 'Always building' },
    { value: 'spontaneous', label: 'Spontaneous', desc: 'Live in the moment' },
]

export default function TraitsScreen() {
    const { personalityTraits, toggleTrait } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={5} total={7} />
            <View className="flex-1 px-6 py-4">
                <View style={{ gap: 4, marginBottom: 20 }}>
                    <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>
                        Your personality
                    </Text>
                    <Text style={{ color: '#52525b', fontSize: 14, marginTop: 4 }}>
                        Pick up to 3 — be honest, not aspirational
                    </Text>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                        {TRAITS.map((trait) => {
                            const selected = personalityTraits.includes(trait.value)
                            const maxed = personalityTraits.length >= 3 && !selected
                            return (
                                <Pressable
                                    key={trait.value}
                                    onPress={() => toggleTrait(trait.value)}
                                    disabled={maxed}
                                    style={{
                                        paddingHorizontal: 16, paddingVertical: 12,
                                        borderRadius: 14,
                                        backgroundColor: selected ? 'rgba(236,72,153,0.1)' : '#111111',
                                        borderWidth: selected ? 1.5 : 1,
                                        borderColor: selected ? '#ec4899' : '#27272a',
                                        opacity: maxed ? 0.35 : 1,
                                        minWidth: '44%', flex: 1,
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 15, fontWeight: '600',
                                        color: selected ? '#f9a8d4' : '#fff',
                                        marginBottom: 2,
                                    }}>
                                        {trait.label}
                                    </Text>
                                    <Text style={{ fontSize: 12, color: '#52525b' }}>
                                        {trait.desc}
                                    </Text>
                                </Pressable>
                            )
                        })}
                    </View>
                </ScrollView>

                <View style={{ paddingTop: 12 }}>
                    <Text style={{
                        color: '#3f3f46', fontSize: 12,
                        textAlign: 'center', marginBottom: 12,
                    }}>
                        {personalityTraits.length} of 3 selected
                    </Text>
                    <Button
                        label="Continue"
                        onPress={() => router.push('/onboarding/location')}
                        disabled={personalityTraits.length === 0}
                    />
                </View>
            </View>
        </SafeAreaView>
    )
}