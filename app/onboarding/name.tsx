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
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={1} total={6} />
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-6 justify-between py-8">
                    <View className="gap-6">
                        <View className="gap-2">
                            <Text className="text-white font-bold" style={{ fontSize: 32 }}>
                                What's your name?
                            </Text>
                            <Text className="text-zinc-500 text-base">
                                This is how you'll appear to others
                            </Text>
                        </View>
                        <Input
                            value={name}
                            onChangeText={setName}
                            placeholder="Your first name"
                            autoFocus
                            autoCapitalize="words"
                        />
                    </View>
                    <Button
                        label="Continue"
                        onPress={() => router.push('/onboarding/age')}
                        disabled={name.trim().length < 2}
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}