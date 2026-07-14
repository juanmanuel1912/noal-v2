import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { api } from '@/lib/api'
import { INTERESTS } from '@/lib/constants'
import { useAuthStore } from '@/store/auth.store'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function InterestsScreen() {
    const { interests, toggleInterest, name, age, gender, relationshipGoal, personalityTraits, location } = useOnboardingStore()
    const { setOnboardingComplete } = useAuthStore()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function handleFinish() {
        setLoading(true)
        setError('')
        try {
            const payload = {
                name: name.trim(),
                age: parseInt(age, 10),
                gender,
                bio: '',
                relationshipGoal,
                personalityTraits,
                interests,
                location,
            }

            console.log('Sending onboard payload:', JSON.stringify(payload))

            await api.post('/user/onboard', payload)

            // Don't depend on response data — just mark done and move on
            await setOnboardingComplete()
            await setOnboardingComplete()
            // Verify it actually saved
            const check = await SecureStore.getItemAsync('onboarding_done')
            console.log('onboarding_done after save:', check)
            router.replace('/(tabs)')
            router.replace('/(tabs)')
        } catch (e: any) {
            console.error('Full error:', JSON.stringify({
                message: e?.message,
                code: e?.code,
                response: e?.response?.data,
                status: e?.response?.status,
            }))
            setError(e?.response?.data?.message ?? 'Something went wrong')
        } finally {
            setLoading(false)
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={6} total={6} />
            <View className="flex-1 px-6 py-4">
                <View className="gap-2 mb-6">
                    <Text className="text-white font-bold" style={{ fontSize: 32 }}>
                        Your interests
                    </Text>
                    <Text className="text-zinc-500 text-base">
                        Pick up to 8 things you love
                    </Text>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
                    <View className="flex-row flex-wrap gap-3">
                        {INTERESTS.map((item) => {
                            const selected = interests.includes(item)
                            const maxed = interests.length >= 8 && !selected
                            return (
                                <Pressable
                                    key={item}
                                    onPress={() => toggleInterest(item)}
                                    disabled={maxed}
                                    className={`px-4 py-3 rounded-2xl border ${selected
                                        ? 'border-pink-500 bg-pink-500/10'
                                        : maxed
                                            ? 'border-zinc-800 bg-zinc-900 opacity-40'
                                            : 'border-zinc-800 bg-zinc-900'
                                        }`}
                                >
                                    <Text className={`font-medium ${selected ? 'text-pink-400' : 'text-white'}`}>
                                        {item}
                                    </Text>
                                </Pressable>
                            )
                        })}
                    </View>
                </ScrollView>

                {error ? <Text className="text-red-400 text-sm text-center mt-2">{error}</Text> : null}

                <View className="pt-4">
                    <Text className="text-zinc-600 text-sm text-center mb-3">
                        {interests.length}/8 selected
                    </Text>
                    <Button
                        label={loading ? 'Setting up your profile...' : "Let's go ✦"}
                        onPress={handleFinish}
                        disabled={interests.length === 0 || loading}
                        loading={loading}
                    />
                </View>
            </View>
        </SafeAreaView>
    )
}