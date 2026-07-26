import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useOnboardingStore } from '@/store/onboarding.store'
import * as Location from 'expo-location'
import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// Location is mandatory (BR-PROF-06/07/12): the user cannot proceed
// without granting permission and resolving coordinates + city.
export default function LocationScreen() {
    const { city, latitude, longitude, setCity, setCoordinates } = useOnboardingStore()
    const [status, setStatus] = useState<'idle' | 'loading' | 'denied' | 'error' | 'done'>(
        city && latitude !== null && longitude !== null ? 'done' : 'idle',
    )

    async function requestLocation() {
        setStatus('loading')
        try {
            const { status: permission } = await Location.requestForegroundPermissionsAsync()
            if (permission !== 'granted') {
                setStatus('denied')
                return
            }
            const position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            })
            const { latitude: lat, longitude: lng } = position.coords
            setCoordinates(lat, lng)

            const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng })
            const place = places[0]
            const cityName =
                place?.city || place?.subregion || place?.region || 'Unknown city'
            setCity(cityName)
            setStatus('done')
        } catch {
            setStatus('error')
        }
    }

    const resolved = status === 'done' && city && latitude !== null && longitude !== null

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ProgressBar step={6} total={7} />
            <View className="flex-1 px-5 justify-between py-8">
                <View className="gap-6">
                    <View className="gap-2">
                        <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                            Where are you?
                        </Text>
                        <Text className="text-gray-500 text-base">
                            We'll show you invitations to restaurants near you. Location
                            is required to use Chance.
                        </Text>
                    </View>

                    {status === 'idle' && (
                        <Button
                            label="📍 Share my location"
                            variant="outline"
                            testID="onboarding-location-grant-button"
                            onPress={requestLocation}
                        />
                    )}

                    {status === 'loading' && (
                        <Button
                            label="Locating…"
                            variant="outline"
                            loading
                            testID="onboarding-location-grant-button"
                            onPress={() => {}}
                        />
                    )}

                    {(status === 'denied' || status === 'error') && (
                        <View className="gap-3">
                            <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                                <Text className="text-red-600 text-sm">
                                    {status === 'denied'
                                        ? 'Location permission was denied. Chance needs your location to show nearby invitations — you can\'t continue without it.'
                                        : 'We couldn\'t get your location. Please try again.'}
                                </Text>
                            </View>
                            <Button
                                label="Try Again"
                                variant="outline"
                                testID="onboarding-location-retry-button"
                                onPress={requestLocation}
                            />
                        </View>
                    )}

                    {resolved && (
                        <View className="bg-pink-50 border border-pink-200 rounded-xl px-4 py-4 gap-1">
                            <Text className="text-pink-600 font-semibold text-base">📍 {city}</Text>
                            <Text className="text-gray-500 text-xs">
                                {latitude!.toFixed(4)}, {longitude!.toFixed(4)}
                            </Text>
                        </View>
                    )}
                </View>

                <Button
                    label="Continue"
                    testID="onboarding-location-continue"
                    onPress={() => router.push('/onboarding/final')}
                    disabled={!resolved}
                />
            </View>
        </SafeAreaView>
    )
}
