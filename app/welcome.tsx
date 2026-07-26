import { Button } from '@/components/ui/Button'
import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function WelcomeScreen() {
    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <View className="flex-1 px-5 justify-between py-8">
                <View className="mt-12 gap-6">
                    <View className="w-16 h-16 bg-pink-500 rounded-2xl items-center justify-center">
                        <Text style={{ fontSize: 28 }}>🍽️</Text>
                    </View>
                    <View className="gap-3">
                        <Text className="text-gray-900 font-bold" style={{ fontSize: 36, lineHeight: 42, letterSpacing: -0.5 }}>
                            Skip the chat.{'\n'}
                            <Text className="text-pink-500">Meet for real.</Text>
                        </Text>
                        <Text className="text-gray-500 text-base leading-6">
                            NOAL is invitations to real dates: create or join a lunch or
                            dinner at a restaurant, get matched, and meet in person.
                        </Text>
                    </View>
                    <View className="flex-row flex-wrap gap-2 mt-1">
                        {['🍕 Real restaurants', '📅 Real dates', '💬 No endless chat'].map((tag) => (
                            <View key={tag} className="bg-white border border-gray-200 rounded-full px-4 py-2">
                                <Text className="text-gray-500 text-xs font-medium">{tag}</Text>
                            </View>
                        ))}
                    </View>
                </View>
                <View className="gap-3">
                    <Button
                        label="Register"
                        testID="welcome-register-button"
                        onPress={() => router.push('/(auth)/register')}
                    />
                    <Button
                        label="Log in"
                        variant="outline"
                        testID="welcome-login-button"
                        onPress={() => router.push('/(auth)/login')}
                    />
                </View>
            </View>
        </SafeAreaView>
    )
}
