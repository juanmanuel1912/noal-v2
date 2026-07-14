import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import { router } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const BENGALURU_AREAS = [
    'Indiranagar', 'Koramangala', 'HSR Layout', 'Whitefield',
    'Jayanagar', 'JP Nagar', 'Bannerghatta Road', 'Electronic City',
    'Hebbal', 'Yelahanka', 'Marathahalli', 'Sarjapur Road',
    'Bellandur', 'BTM Layout', 'Malleswaram', 'Rajajinagar',
    'Basavanagudi', 'Frazer Town', 'MG Road', 'Cunningham Road',
]

export default function LocationScreen() {
    const { location, setLocation } = useOnboardingStore()

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <ProgressBar step={6} total={7} />
            <View className="flex-1 px-6 py-4">
                <View style={{ gap: 4, marginBottom: 20 }}>
                    <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>
                        Where in{'\n'}Bengaluru?
                    </Text>
                    <Text style={{ color: '#52525b', fontSize: 14, marginTop: 4 }}>
                        We'll show you people nearby
                    </Text>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                        {BENGALURU_AREAS.map((area) => {
                            const selected = location === area
                            return (
                                <Pressable
                                    key={area}
                                    onPress={() => setLocation(area)}
                                    style={{
                                        paddingHorizontal: 16, paddingVertical: 11,
                                        borderRadius: 12,
                                        backgroundColor: selected ? 'rgba(236,72,153,0.1)' : '#111111',
                                        borderWidth: selected ? 1.5 : 1,
                                        borderColor: selected ? '#ec4899' : '#27272a',
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 14, fontWeight: selected ? '600' : '400',
                                        color: selected ? '#f9a8d4' : '#a1a1aa',
                                    }}>
                                        {area}
                                    </Text>
                                </Pressable>
                            )
                        })}
                    </View>
                </ScrollView>

                <View style={{ paddingTop: 12 }}>
                    <Button
                        label="Continue"
                        onPress={() => router.push('/onboarding/interests')}
                        disabled={!location}
                    />
                </View>
            </View>
        </SafeAreaView>
    )
}