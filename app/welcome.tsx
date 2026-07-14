import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function WelcomeScreen() {
    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <View className="flex-1 px-6 justify-between py-8">
                <View className="mt-10 gap-6">
                    <View className="w-16 h-16 bg-pink-500 rounded-2xl items-center justify-center">
                        <Text style={{ fontSize: 28 }}>✦</Text>
                    </View>
                    <View className="gap-2">
                        <Text className="text-white font-bold" style={{ fontSize: 40, lineHeight: 46 }}>
                            Find your{'\n'}
                            <Text className="text-pink-500">person</Text>,{'\n'}
                            not just a{'\n'}
                            face.
                        </Text>
                        <Text className="text-zinc-500 text-base mt-3 leading-6">
                            Personality-first dating.{'\n'}
                            Photos come after the spark.
                        </Text>
                    </View>
                    <View className="flex-row flex-wrap gap-2 mt-2">
                        {['✦ Introvert friendly', '✦ No ghosting', '✦ Bengaluru'].map((tag) => (
                            <View key={tag} className="bg-zinc-900 border border-zinc-800 rounded-full px-4 py-2">
                                <Text className="text-zinc-400 text-xs">{tag}</Text>
                            </View>
                        ))}
                    </View>
                </View>
                <View className="gap-3">
                    <Pressable
                        className="bg-pink-500 rounded-2xl py-4 items-center"
                        onPress={() => router.push('/(auth)/phone')}
                    >
                        <Text className="text-white font-bold text-base">Get started</Text>
                    </Pressable>
                    <Pressable className="py-4 items-center" onPress={() => router.push('/(auth)/phone')}>
                        <Text className="text-zinc-500 text-sm">
                            Already have an account?{' '}
                            <Text className="text-pink-500 font-medium">Sign in</Text>
                        </Text>
                    </Pressable>
                </View>
            </View>
        </SafeAreaView>
    )
}