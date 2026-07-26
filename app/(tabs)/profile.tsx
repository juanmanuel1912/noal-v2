import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { fetchProfile } from '@/lib/profile'
import { useAuthStore } from '@/store/auth.store'
import { useOnboardingStore } from '@/store/onboarding.store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function ProfileScreen() {
    const logout = useAuthStore((s) => s.logout)
    const resetOnboarding = useOnboardingStore((s) => s.reset)
    const queryClient = useQueryClient()

    const { data: profile, isLoading, isError, refetch } = useQuery({
        queryKey: ['profile', 'me'],
        queryFn: fetchProfile,
    })

    async function handleLogout() {
        resetOnboarding()
        queryClient.clear()
        await logout()
        router.replace('/welcome')
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
                <View className="px-5 pt-4 gap-1">
                    <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                        Profile
                    </Text>
                    <Text className="text-gray-500 text-base">Your public info.</Text>
                </View>

                {isLoading && (
                    <View className="items-center mt-16">
                        <ActivityIndicator color="#EC4899" size="large" />
                    </View>
                )}

                {isError && (
                    <View className="px-5 mt-10 gap-3">
                        <Text className="text-red-600 text-sm text-center">
                            Couldn't load your profile.
                        </Text>
                        <Button label="Retry" variant="outline" onPress={() => refetch()} />
                    </View>
                )}

                {profile && (
                    <>
                        <View className="items-center mt-8 gap-3">
                            <Avatar
                                name={profile.name ?? 'You'}
                                photoUrl={profile.photos[0]}
                                size={96}
                                fontSize={34}
                            />
                            <Text className="text-gray-900 font-bold text-xl">
                                {profile.name ?? 'Your name'}
                                {profile.age !== null ? `, ${profile.age}` : ''}
                            </Text>
                            <Text className="text-gray-500 text-sm">
                                {profile.city ?? 'Your city'}
                                {profile.profession ? ` · ${profile.profession}` : ''}
                            </Text>
                        </View>

                        {profile.bio ? (
                            <View className="px-5 mt-8 gap-2">
                                <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
                                    About
                                </Text>
                                <Text className="text-gray-700 text-base leading-6">{profile.bio}</Text>
                            </View>
                        ) : null}

                        {profile.hobbies.length > 0 && (
                            <View className="px-5 mt-8 gap-3">
                                <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
                                    Interests
                                </Text>
                                <View className="flex-row flex-wrap gap-2">
                                    {profile.hobbies.map((hobby) => (
                                        <View key={hobby} className="bg-pink-50 rounded-full px-3 py-1.5">
                                            <Text className="text-pink-600 text-xs font-medium">{hobby}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}

                        <View className="px-5 mt-10 gap-3">
                            <Button
                                label="Edit Profile"
                                testID="profile-edit-button"
                                onPress={() => router.push('/profile/edit')}
                            />
                            <Button
                                label="Log out"
                                variant="outline"
                                testID="profile-logout-button"
                                onPress={handleLogout}
                            />
                        </View>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    )
}
