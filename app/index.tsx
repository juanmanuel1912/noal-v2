import { ActivityIndicator, View } from 'react-native'

export default function IndexScreen() {
    // This screen only shows briefly on launch.
    // NavigationGuard in _layout.tsx redirects to /welcome immediately.
    return (
        <View className="flex-1 bg-gray-50 items-center justify-center">
            <ActivityIndicator color="#EC4899" size="large" />
        </View>
    )
}
