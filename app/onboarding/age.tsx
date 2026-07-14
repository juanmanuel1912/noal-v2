import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function AgeScreen() {
    const { age, setAge } = useOnboardingStore()
    const ageNum = parseInt(age)
    const isValid = !isNaN(ageNum) && ageNum >= 18 && ageNum <= 60

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={2} total={6} />
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-6 justify-between py-8">
                    <View className="gap-6">
                        <View className="gap-2">
                            <Text className="text-white font-bold" style={{ fontSize: 32 }}>
                                How old are you?
                            </Text>
                            <Text className="text-zinc-500 text-base">
                                You must be 18 or older to use Chance
                            </Text>
                        </View>
                        <Input
                            value={age}
                            onChangeText={(t) => setAge(t.replace(/\D/g, '').slice(0, 2))}
                            placeholder="25"
                            keyboardType="number-pad"
                            autoFocus
                            error={age && !isValid ? 'Must be between 18 and 60' : ''}
                        />
                    </View>
                    <Button
                        label="Continue"
                        onPress={() => router.push('/onboarding/gender')}
                        disabled={!isValid}
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}