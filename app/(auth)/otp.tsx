import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { router, useLocalSearchParams } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function OtpScreen() {
    const { phone } = useLocalSearchParams<{ phone: string }>()
    const [otp, setOtp] = useState(['', '', '', '', '', ''])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [resendTimer, setResendTimer] = useState(30)
    const inputs = useRef<TextInput[]>([])
    const { setTokens } = useAuthStore()

    useEffect(() => {
        if (resendTimer <= 0) return
        const t = setTimeout(() => setResendTimer((s) => s - 1), 1000)
        return () => clearTimeout(t)
    }, [resendTimer])

    function handleChange(val: string, idx: number) {
        const next = [...otp]
        next[idx] = val.slice(-1)
        setOtp(next)
        setError('')
        if (val && idx < 5) inputs.current[idx + 1]?.focus()
        if (!val && idx > 0) inputs.current[idx - 1]?.focus()
    }

    async function handleVerify() {
        const code = otp.join('')
        if (code.length < 6) return
        setLoading(true)
        setError('')
        try {
            const { data } = await api.post('/auth/verify-otp', {
                phone: `+91${phone}`,
                otp: code,
            })

            await setTokens(data.accessToken, data.refreshToken)

            if (data.isOnboarded) {
                // Returning user — mark onboarding done locally and go to tabs
                await SecureStore.setItemAsync('onboarding_done', 'true')
                router.replace('/(tabs)')
            } else {
                // New user or incomplete onboarding
                router.replace('/onboarding/name')
            }
        } catch (e: any) {
            setError(e?.response?.data?.message ?? 'Invalid OTP')
            setOtp(['', '', '', '', '', ''])
            inputs.current[0]?.focus()
        } finally {
            setLoading(false)
        }
    }

    async function handleResend() {
        if (resendTimer > 0) return
        await api.post('/auth/send-otp', { phone: `+91${phone}` })
        setResendTimer(30)
    }

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-6 justify-center gap-8">

                    <View className="gap-2">
                        <Text className="text-white text-4xl font-bold">Check your SMS</Text>
                        <Text className="text-zinc-400 text-base">
                            We sent a 6-digit code to +91 {phone}
                        </Text>
                    </View>

                    {/* OTP boxes */}
                    <View className="flex-row gap-3 justify-center">
                        {otp.map((digit, idx) => (
                            <TextInput
                                key={idx}
                                ref={(r) => { if (r) inputs.current[idx] = r }}
                                className={`
                  w-12 h-14 bg-zinc-900 rounded-xl text-white text-xl
                  font-bold text-center border
                  ${error ? 'border-red-500' : digit ? 'border-pink-500' : 'border-zinc-800'}
                `}
                                value={digit}
                                onChangeText={(v) => handleChange(v, idx)}
                                keyboardType="number-pad"
                                maxLength={1}
                                selectionColor="#ec4899"
                                autoFocus={idx === 0}
                            />
                        ))}
                    </View>

                    {error ? (
                        <Text className="text-red-400 text-sm text-center">{error}</Text>
                    ) : null}

                    <Button
                        label="Verify"
                        onPress={handleVerify}
                        loading={loading}
                        disabled={otp.join('').length < 6}
                    />

                    {/* Resend */}
                    <Pressable onPress={handleResend} disabled={resendTimer > 0}>
                        <Text className="text-zinc-400 text-sm text-center">
                            {resendTimer > 0
                                ? `Resend OTP in ${resendTimer}s`
                                : <Text className="text-pink-500">Resend OTP</Text>
                            }
                        </Text>
                    </Pressable>

                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}