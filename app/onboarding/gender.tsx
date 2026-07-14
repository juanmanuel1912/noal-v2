import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import type { Gender } from '@/types'
import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const OPTIONS: { value: Gender; label: string; sub: string }[] = [
    { value: 'male', label: 'Man', sub: 'He / Him' },
    { value: 'female', label: 'Woman', sub: 'She / Her' },
    { value: 'non_binary', label: 'Non-binary', sub: 'They / Them' },
    { value: 'other', label: 'Prefer not to say', sub: 'Stay private' },
]

export default function GenderScreen() {
    const { gender, setGender } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={3} total={7} />
            <View className="flex-1 px-6 justify-between py-6">
                <View className="gap-6">
                    <View className="gap-1">
                        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', lineHeight: 36 }}>
                            How do you{'\n'}identify?
                        </Text>
                        <Text style={{ color: '#52525b', fontSize: 14, marginTop: 6 }}>
                            Helps us find the right people for you
                        </Text>
                    </View>

                    <View style={{ gap: 10 }}>
                        {OPTIONS.map((opt) => {
                            const selected = gender === opt.value
                            return (
                                <Pressable
                                    key={opt.value}
                                    onPress={() => setGender(opt.value)}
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
                                            fontSize: 16, fontWeight: '600',
                                            color: selected ? '#f9a8d4' : '#fff',
                                        }}>
                                            {opt.label}
                                        </Text>
                                        <Text style={{ fontSize: 13, color: '#52525b', marginTop: 2 }}>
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
                    onPress={() => router.push('/onboarding/goal')}
                    disabled={!gender}
                />
            </View>
        </SafeAreaView>
    )
}