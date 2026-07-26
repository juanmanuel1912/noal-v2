import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { fetchProfile } from '@/lib/profile'
import { useAuthStore } from '@/store/auth.store'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { router } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { loginSchema, type LoginInput } from 'shared-validation'

export default function LoginScreen() {
    const setTokens = useAuthStore((s) => s.setTokens)
    const [serverError, setServerError] = useState<string | null>(null)

    const {
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '' },
    })

    async function onSubmit(values: LoginInput) {
        setServerError(null)
        try {
            const { data } = await api.post('/auth/login', values)
            await setTokens(data.accessToken, data.refreshToken)
            // Unit 2: resume onboarding if the profile was never completed.
            const profile = await fetchProfile().catch(() => null)
            if (profile && !profile.isOnboarded) {
                router.replace('/onboarding/name')
            } else {
                router.replace('/(tabs)')
            }
        } catch (error) {
            if (isAxiosError(error) && error.response?.status === 401) {
                setServerError('Invalid email or password')
            } else {
                setServerError('Something went wrong. Please try again.')
            }
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View className="flex-1 px-5 justify-between py-8">
                    <View className="gap-6">
                        <Pressable
                            onPress={() => router.back()}
                            className="w-9 h-9 items-center justify-center -ml-2"
                            testID="login-back-button"
                        >
                            <Text className="text-gray-900 text-xl">←</Text>
                        </Pressable>
                        <View className="gap-2">
                            <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                Welcome back
                            </Text>
                            <Text className="text-gray-500 text-base">
                                Log in with your email and password.
                            </Text>
                        </View>
                        <View className="gap-4">
                            <Controller
                                control={control}
                                name="email"
                                render={({ field: { value, onChange, onBlur } }) => (
                                    <Input
                                        label="Email"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        error={errors.email && 'Enter a valid email address'}
                                        placeholder="you@example.com"
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoComplete="email"
                                        testID="login-email-input"
                                    />
                                )}
                            />
                            <Controller
                                control={control}
                                name="password"
                                render={({ field: { value, onChange, onBlur } }) => (
                                    <Input
                                        label="Password"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        error={errors.password && 'Password must be at least 8 characters'}
                                        placeholder="Your password"
                                        secureTextEntry
                                        testID="login-password-input"
                                    />
                                )}
                            />
                            {serverError && (
                                <Text className="text-red-500 text-sm" testID="login-server-error">
                                    {serverError}
                                </Text>
                            )}
                        </View>
                    </View>
                    <View className="gap-3">
                        <Button
                            label="Log in"
                            testID="login-submit-button"
                            loading={isSubmitting}
                            onPress={handleSubmit(onSubmit)}
                        />
                        <Pressable
                            onPress={() => router.replace('/(auth)/register')}
                            className="py-2 items-center"
                            testID="login-goto-register-button"
                        >
                            <Text className="text-gray-500 text-sm">
                                No account yet?{' '}
                                <Text className="text-pink-500 font-medium">Register</Text>
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
