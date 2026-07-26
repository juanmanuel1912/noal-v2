import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { router } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { registrationSchema } from 'shared-validation'
import { z } from 'zod'

// Shared schema (email + password) extended with a client-only confirm check.
const registerFormSchema = registrationSchema
    .extend({ confirmPassword: z.string() })
    .refine((data) => data.password === data.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    })

type RegisterFormValues = z.infer<typeof registerFormSchema>

export default function RegisterScreen() {
    const setTokens = useAuthStore((s) => s.setTokens)
    const [serverError, setServerError] = useState<string | null>(null)
    const [emailTaken, setEmailTaken] = useState(false)

    const {
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormValues>({
        resolver: zodResolver(registerFormSchema),
        defaultValues: { email: '', password: '', confirmPassword: '' },
    })

    async function onSubmit(values: RegisterFormValues) {
        setServerError(null)
        setEmailTaken(false)
        try {
            const { data } = await api.post('/auth/register', {
                email: values.email,
                password: values.password,
            })
            await setTokens(data.accessToken, data.refreshToken)
            router.replace('/onboarding/name')
        } catch (error) {
            if (isAxiosError(error) && error.response?.status === 409) {
                setEmailTaken(true)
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
                            testID="register-back-button"
                        >
                            <Text className="text-gray-900 text-xl">←</Text>
                        </Pressable>
                        <View className="gap-2">
                            <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                Create your account
                            </Text>
                            <Text className="text-gray-500 text-base">
                                Sign up with your email to start inviting people to real dates.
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
                                        testID="register-email-input"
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
                                        placeholder="At least 8 characters"
                                        secureTextEntry
                                        testID="register-password-input"
                                    />
                                )}
                            />
                            <Controller
                                control={control}
                                name="confirmPassword"
                                render={({ field: { value, onChange, onBlur } }) => (
                                    <Input
                                        label="Confirm password"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        error={errors.confirmPassword && 'Passwords do not match'}
                                        placeholder="Repeat your password"
                                        secureTextEntry
                                        testID="register-confirm-password-input"
                                    />
                                )}
                            />
                            {emailTaken && (
                                <View className="gap-1" testID="register-email-taken-error">
                                    <Text className="text-red-500 text-sm">
                                        Email already registered.
                                    </Text>
                                    <Pressable onPress={() => router.replace('/(auth)/login')}>
                                        <Text className="text-pink-500 text-sm font-medium">
                                            Log in instead
                                        </Text>
                                    </Pressable>
                                </View>
                            )}
                            {serverError && (
                                <Text className="text-red-500 text-sm" testID="register-server-error">
                                    {serverError}
                                </Text>
                            )}
                        </View>
                    </View>
                    <View className="gap-3">
                        <Button
                            label="Register"
                            testID="register-submit-button"
                            loading={isSubmitting}
                            onPress={handleSubmit(onSubmit)}
                        />
                        <Pressable
                            onPress={() => router.replace('/(auth)/login')}
                            className="py-2 items-center"
                            testID="register-goto-login-button"
                        >
                            <Text className="text-gray-500 text-sm">
                                Already have an account?{' '}
                                <Text className="text-pink-500 font-medium">Log in</Text>
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
