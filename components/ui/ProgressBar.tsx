import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

interface Props {
    step: number   // 1-based
    total: number
    onBack?: () => void
}

export function ProgressBar({ step, total, onBack }: Props) {
    return (
        <View className="px-5 pt-4 pb-2 gap-3">
            <View className="flex-row items-center gap-3">
                <Pressable
                    onPress={onBack ?? (() => router.back())}
                    className="w-9 h-9 items-center justify-center"
                    testID="onboarding-back-button"
                >
                    <Text className="text-gray-900 text-xl">←</Text>
                </Pressable>
                <View className="flex-1 flex-row gap-1">
                    {Array.from({ length: total }).map((_, i) => (
                        <View
                            key={i}
                            className={`flex-1 h-1 rounded-full ${i < step ? 'bg-pink-500' : 'bg-gray-200'}`}
                        />
                    ))}
                </View>
            </View>
            <Text className="text-gray-400 text-xs text-right">{step} of {total}</Text>
        </View>
    )
}
