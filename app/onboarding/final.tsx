import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { api } from '@/lib/api'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function FinalScreen() {
    const store = useOnboardingStore()
    const [submitting, setSubmitting] = useState(false)
    const [errors, setErrors] = useState<string[]>([])

    async function handleSubmit() {
        setSubmitting(true)
        setErrors([])
        try {
            await api.patch('/profile/onboard', {
                name: store.name,
                birthDate: store.birthDate,
                gender: store.gender,
                hobbies: store.hobbies,
                ...(store.bio.trim() ? { bio: store.bio.trim() } : {}),
                city: store.city,
                latitude: store.latitude,
                longitude: store.longitude,
            })
            store.reset()
            router.replace('/(tabs)')
        } catch (error: any) {
            const data = error?.response?.data
            if (error?.response?.status === 400 && data) {
                const fieldErrors = Object.entries(data.errors ?? {}).flatMap(
                    ([field, messages]) =>
                        (messages as string[]).map((m) => `${field}: ${m}`),
                )
                const formErrors: string[] = data.formErrors ?? []
                const all = [...fieldErrors, ...formErrors]
                setErrors(all.length > 0 ? all : ['Please review your answers and try again.'])
            } else {
                setErrors(['Something went wrong. Check your connection and try again.'])
            }
        } finally {
            setSubmitting(false)
        }
    }

    const summary: { label: string; value: string }[] = [
        { label: 'Name', value: store.name || '—' },
        { label: 'Birthday', value: store.birthDate ?? '—' },
        { label: 'Gender', value: store.gender ? store.gender.replace('_', '-') : '—' },
        { label: 'Interests', value: store.hobbies.length > 0 ? store.hobbies.join(', ') : 'None' },
        { label: 'City', value: store.city || '—' },
    ]

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={7} total={7} />
            <View className="flex-1 px-5 justify-between py-8">
                <ScrollView showsVerticalScrollIndicator={false}>
                    <View className="gap-6">
                        <View className="gap-2">
                            <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                Almost there{store.name ? `, ${store.name}` : ''}!
                            </Text>
                            <Text className="text-gray-500 text-base">
                                Review your profile and create it.
                            </Text>
                        </View>

                        <View className="bg-white border border-gray-200 rounded-xl px-4 py-1">
                            {summary.map((row, index) => (
                                <View
                                    key={row.label}
                                    className={`py-3 gap-0.5 ${index > 0 ? 'border-t border-gray-100' : ''}`}
                                >
                                    <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
                                        {row.label}
                                    </Text>
                                    <Text className="text-gray-900 text-base">{row.value}</Text>
                                </View>
                            ))}
                        </View>

                        {errors.length > 0 && (
                            <View
                                className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 gap-1"
                                testID="onboarding-final-errors"
                            >
                                {errors.map((message) => (
                                    <Text key={message} className="text-red-600 text-sm">
                                        • {message}
                                    </Text>
                                ))}
                            </View>
                        )}
                    </View>
                </ScrollView>
                <Button
                    label="Create my profile"
                    testID="onboarding-final-submit-button"
                    loading={submitting}
                    onPress={handleSubmit}
                />
            </View>
        </SafeAreaView>
    )
}
