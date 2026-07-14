import { useAuthStore } from '@/store/auth.store'
import { useOnboardingStore } from '@/store/onboarding.store'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { Pressable, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function ProfileScreen() {
    const { logout } = useAuthStore()
    const { reset } = useOnboardingStore()

    async function handleLogout() {
        reset()  // ← clear onboarding store
        await logout()
        router.replace('/welcome')
    }

    async function handleNuke() {
        reset()
        await SecureStore.deleteItemAsync('access_token')
        await SecureStore.deleteItemAsync('refresh_token')
        await SecureStore.deleteItemAsync('onboarding_done')
        await AsyncStorage.clear()
        router.replace('/welcome')
    }

    return (
        <SafeAreaView className="flex-1 bg-zinc-950 items-center justify-center px-6">
            <Text className="text-white text-xl font-bold mb-12">Profile</Text>
            <Pressable
                onPress={handleLogout}
                className="w-full bg-red-500/10 border border-red-500/40 rounded-2xl py-4 items-center mb-4"
            >
                <Text className="text-red-400 font-semibold">Log out</Text>
            </Pressable>
            <Pressable
                onPress={handleNuke}
                className="w-full bg-red-900/20 border border-red-900/40 rounded-2xl py-4 items-center"
            >
                <Text className="text-red-600 font-semibold">Clear all data (dev)</Text>
            </Pressable>
        </SafeAreaView>
    )
}