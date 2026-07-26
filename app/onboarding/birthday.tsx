import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { computeAge } from 'shared-validation'

// Simple text-based date input (YYYY-MM-DD) — avoids adding a native
// date-picker dependency for the MVP.
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function parseBirthDate(value: string): Date | null {
    if (!DATE_RE.test(value)) return null
    const date = new Date(`${value}T00:00:00`)
    if (Number.isNaN(date.getTime())) return null
    // Reject overflow like 2000-02-31 (JS would roll it to March 2)
    const [y, m, d] = value.split('-').map(Number)
    if (date.getFullYear() !== y || date.getMonth() + 1 !== m || date.getDate() !== d) {
        return null
    }
    return date
}

export default function BirthdayScreen() {
    const { birthDate, setBirthDate } = useOnboardingStore()
    const value = birthDate ?? ''

    const parsed = parseBirthDate(value)
    const age = parsed ? computeAge(parsed) : null
    const isUnder18 = age !== null && age < 18

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={2} total={7} />
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-5 justify-between py-8">
                    <View className="gap-6">
                        <View className="gap-2">
                            <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                When's your birthday?
                            </Text>
                            <Text className="text-gray-500 text-base">
                                Only your age will be visible to others.
                            </Text>
                        </View>
                        <Input
                            value={value}
                            onChangeText={(text) => setBirthDate(text || null)}
                            placeholder="YYYY-MM-DD (e.g. 1998-04-23)"
                            keyboardType="numbers-and-punctuation"
                            maxLength={10}
                            testID="onboarding-birthday-input"
                            error={
                                value.length === 10 && !parsed
                                    ? 'Enter a valid date as YYYY-MM-DD'
                                    : undefined
                            }
                        />
                        {isUnder18 && (
                            <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                                <Text className="text-red-600 text-sm">
                                    You must be at least 18 to use Chance. This will be
                                    rejected when you submit your profile.
                                </Text>
                            </View>
                        )}
                        {age !== null && !isUnder18 && (
                            <Text className="text-gray-500 text-sm">You're {age} years old.</Text>
                        )}
                    </View>
                    <Button
                        label="Continue"
                        testID="onboarding-birthday-continue"
                        onPress={() => router.push('/onboarding/gender')}
                        disabled={!parsed}
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
