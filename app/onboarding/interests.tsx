import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { INTERESTS } from '@/lib/constants'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function InterestsScreen() {
    const { hobbies, toggleHobby } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={4} total={7} />
            <View className="flex-1 px-5 justify-between py-8">
                <View className="flex-1 gap-6">
                    <View className="gap-2">
                        <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                            What are you into?
                        </Text>
                        <Text className="text-gray-500 text-base">
                            Pick up to 8 hobbies and interests. You can also skip this.
                        </Text>
                    </View>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View className="flex-row flex-wrap gap-2 pb-6">
                            {INTERESTS.map((interest) => {
                                const selected = hobbies.includes(interest)
                                return (
                                    <Pressable
                                        key={interest}
                                        onPress={() => toggleHobby(interest)}
                                        testID={`onboarding-interest-${interest}`}
                                        className={`rounded-full border px-4 py-2.5 ${
                                            selected
                                                ? 'bg-pink-50 border-pink-500'
                                                : 'bg-white border-gray-200'
                                        }`}
                                    >
                                        <Text className={`text-sm font-medium ${selected ? 'text-pink-600' : 'text-gray-600'}`}>
                                            {interest}
                                        </Text>
                                    </Pressable>
                                )
                            })}
                        </View>
                    </ScrollView>
                </View>
                <Button
                    label={hobbies.length > 0 ? `Continue (${hobbies.length} selected)` : 'Continue'}
                    testID="onboarding-interests-continue"
                    onPress={() => router.push('/onboarding/photo')}
                />
            </View>
        </SafeAreaView>
    )
}
