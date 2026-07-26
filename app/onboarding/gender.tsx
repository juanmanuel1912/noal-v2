import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore, type Gender } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// BR-PROF-03: fixed gender enum shared with the backend schema.
const OPTIONS: { value: Gender; label: string; emoji: string }[] = [
    { value: 'female', label: 'Woman', emoji: '👩' },
    { value: 'male', label: 'Man', emoji: '👨' },
    { value: 'non_binary', label: 'Non-binary', emoji: '🧑' },
    { value: 'other', label: 'Other', emoji: '🌈' },
]

export default function GenderScreen() {
    const { gender, setGender } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={3} total={7} />
            <View className="flex-1 px-5 justify-between py-8">
                <View className="gap-6">
                    <View className="gap-2">
                        <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                            How do you identify?
                        </Text>
                        <Text className="text-gray-500 text-base">
                            Pick the option that fits you best.
                        </Text>
                    </View>
                    <View className="gap-3">
                        {OPTIONS.map((option) => {
                            const selected = gender === option.value
                            return (
                                <Pressable
                                    key={option.value}
                                    onPress={() => setGender(option.value)}
                                    testID={`onboarding-gender-${option.value}`}
                                    className={`flex-row items-center gap-3 rounded-xl border px-4 py-4 ${
                                        selected
                                            ? 'bg-pink-50 border-pink-500'
                                            : 'bg-white border-gray-200'
                                    }`}
                                >
                                    <Text style={{ fontSize: 22 }}>{option.emoji}</Text>
                                    <Text className={`text-base font-semibold ${selected ? 'text-pink-600' : 'text-gray-900'}`}>
                                        {option.label}
                                    </Text>
                                </Pressable>
                            )
                        })}
                    </View>
                </View>
                <Button
                    label="Continue"
                    testID="onboarding-gender-continue"
                    onPress={() => router.push('/onboarding/interests')}
                    disabled={!gender}
                />
            </View>
        </SafeAreaView>
    )
}
