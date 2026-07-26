import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function NameScreen() {
    const { name, setName } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={1} total={7} />
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-5 justify-between py-8">
                    <View className="gap-6">
                        <View className="gap-2">
                            <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                What's your name?
                            </Text>
                            <Text className="text-gray-500 text-base">
                                This is how you'll appear on your invitations.
                            </Text>
                        </View>
                        <Input
                            value={name}
                            onChangeText={setName}
                            placeholder="Your first name"
                            autoCapitalize="words"
                            testID="onboarding-name-input"
                        />
                    </View>
                    <Button
                        label="Continue"
                        testID="onboarding-name-continue"
                        onPress={() => router.push('/onboarding/birthday')}
                        disabled={name.trim().length < 2}
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
