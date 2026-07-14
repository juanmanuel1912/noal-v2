import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function PhoneScreen() {
    const [phone, setPhone] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const isValid = phone.replace(/\s/g, '').length === 10

    async function handleSendOtp() {
        setError('')
        setLoading(true)
        try {
            await api.post('/auth/send-otp', { phone: `+91${phone}` })
            router.push({ pathname: '/(auth)/otp', params: { phone } })
        } catch (e: any) {
            setError(e?.response?.data?.message ?? 'Something went wrong')
        } finally {
            setLoading(false)
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-6 justify-center gap-8">

                    {/* Header */}
                    <View className="gap-2">
                        <Text className="text-white text-4xl font-bold">Hey there 👋</Text>
                        <Text className="text-zinc-400 text-base">
                            Enter your phone number to get started
                        </Text>
                    </View>

                    {/* Input */}
                    <View className="gap-4">
                        <View className="flex-row items-center gap-3">
                            <View className="bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-4">
                                <Text className="text-white text-base">🇮🇳 +91</Text>
                            </View>
                            <View className="flex-1">
                                <Input
                                    value={phone}
                                    onChangeText={(t) => {
                                        setPhone(t.replace(/\D/g, '').slice(0, 10))
                                        setError('')
                                    }}
                                    placeholder="98765 43210"
                                    keyboardType="phone-pad"
                                    error={error}
                                />
                            </View>
                        </View>
                    </View>

                    {/* CTA */}
                    <Button
                        label="Send OTP"
                        onPress={handleSendOtp}
                        loading={loading}
                        disabled={!isValid}
                    />

                    <Text className="text-zinc-600 text-xs text-center">
                        By continuing you agree to our Terms & Privacy Policy
                    </Text>

                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}