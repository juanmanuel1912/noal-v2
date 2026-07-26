import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// BR-PROF-08 (MVP): photos are a fixed placeholder set by the server —
// no real picker/upload in this unit, just a preview of the placeholder.
export default function PhotoScreen() {
    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={5} total={7} />
            <View className="flex-1 px-5 justify-between py-8">
                <View className="gap-6">
                    <View className="gap-2">
                        <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                            Your profile photo
                        </Text>
                        <Text className="text-gray-500 text-base">
                            For now everyone gets this placeholder avatar — real photo
                            uploads are coming soon.
                        </Text>
                    </View>
                    <View className="self-center w-48 h-48 rounded-2xl items-center justify-center bg-pink-50 border-2 border-pink-200">
                        <Text style={{ fontSize: 56 }}>🙂</Text>
                        <Text className="text-pink-600 text-sm font-medium mt-2">
                            Placeholder avatar
                        </Text>
                    </View>
                </View>
                <Button
                    label="Continue"
                    testID="onboarding-photo-continue-button"
                    onPress={() => router.push('/onboarding/location')}
                />
            </View>
        </SafeAreaView>
    )
}
