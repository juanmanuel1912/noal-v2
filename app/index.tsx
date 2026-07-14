import { ActivityIndicator, View } from 'react-native'

export default function IndexScreen() {
    // This screen only shows briefly during hydration
    // NavigationGuard in _layout.tsx will redirect away immediately
    return (
        <View style={{ flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color="#ec4899" size="large" />
        </View>
    )
}