import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { INTERESTS } from '@/lib/constants'
import { fetchProfile } from '@/lib/profile'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Switch,
    Text,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const GENDER_OPTIONS = [
    { value: 'female', label: 'Woman' },
    { value: 'male', label: 'Man' },
    { value: 'non_binary', label: 'Non-binary' },
    { value: 'other', label: 'Other' },
] as const

export default function EditProfileScreen() {
    const queryClient = useQueryClient()
    const { data: profile, isLoading } = useQuery({
        queryKey: ['profile', 'me'],
        queryFn: fetchProfile,
    })

    const [name, setName] = useState('')
    const [bio, setBio] = useState('')
    const [city, setCity] = useState('')
    const [profession, setProfession] = useState('')
    const [gender, setGender] = useState('')
    const [hobbies, setHobbies] = useState<string[]>([])
    const [openToInvite, setOpenToInvite] = useState(false)
    const [prefilled, setPrefilled] = useState(false)
    const [errors, setErrors] = useState<string[]>([])

    useEffect(() => {
        if (profile && !prefilled) {
            setName(profile.name ?? '')
            setBio(profile.bio ?? '')
            setCity(profile.city ?? '')
            setProfession(profile.profession ?? '')
            setGender(profile.gender ?? '')
            setHobbies(profile.hobbies)
            setOpenToInvite(profile.openToInvite)
            setPrefilled(true)
        }
    }, [profile, prefilled])

    const mutation = useMutation({
        mutationFn: async () => {
            const { data } = await api.patch('/profile/me', {
                name: name.trim(),
                bio: bio.trim(),
                city: city.trim(),
                ...(profession.trim() ? { profession: profession.trim() } : {}),
                ...(gender ? { gender } : {}),
                hobbies,
                openToInvite,
            })
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['profile', 'me'] })
            router.back()
        },
        onError: (error: any) => {
            const data = error?.response?.data
            if (error?.response?.status === 400 && data) {
                const fieldErrors = Object.entries(data.errors ?? {}).flatMap(
                    ([field, messages]) =>
                        (messages as string[]).map((m) => `${field}: ${m}`),
                )
                setErrors(fieldErrors.length > 0 ? fieldErrors : ['Please review your changes.'])
            } else {
                setErrors(['Something went wrong. Try again.'])
            }
        },
    })

    function toggleHobby(hobby: string) {
        setHobbies((current) =>
            current.includes(hobby)
                ? current.filter((h) => h !== hobby)
                : current.length < 8
                    ? [...current, hobby]
                    : current,
        )
    }

    if (isLoading && !profile) {
        return (
            <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
                <ActivityIndicator color="#EC4899" size="large" />
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
                    <View className="gap-6">
                        <View className="flex-row items-center justify-between">
                            <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                Edit Profile
                            </Text>
                            <Pressable onPress={() => router.back()} hitSlop={12}>
                                <Text className="text-gray-500 text-base">Cancel</Text>
                            </Pressable>
                        </View>

                        <Input label="Name" value={name} onChangeText={setName} placeholder="Your name" />
                        <Input
                            label="Bio"
                            value={bio}
                            onChangeText={setBio}
                            placeholder="A few words about you (max 500 chars)"
                            multiline
                            numberOfLines={4}
                            maxLength={500}
                            style={{ minHeight: 96, textAlignVertical: 'top' }}
                        />
                        <Input label="City" value={city} onChangeText={setCity} placeholder="Your city" />
                        <Input
                            label="Profession"
                            value={profession}
                            onChangeText={setProfession}
                            placeholder="What do you do?"
                        />

                        <View className="gap-2">
                            <Text className="text-gray-600 text-sm font-medium">Gender</Text>
                            <View className="flex-row flex-wrap gap-2">
                                {GENDER_OPTIONS.map((option) => {
                                    const selected = gender === option.value
                                    return (
                                        <Pressable
                                            key={option.value}
                                            onPress={() => setGender(option.value)}
                                            className={`rounded-full border px-4 py-2.5 ${
                                                selected ? 'bg-pink-50 border-pink-500' : 'bg-white border-gray-200'
                                            }`}
                                        >
                                            <Text className={`text-sm font-medium ${selected ? 'text-pink-600' : 'text-gray-600'}`}>
                                                {option.label}
                                            </Text>
                                        </Pressable>
                                    )
                                })}
                            </View>
                        </View>

                        <View className="gap-2">
                            <Text className="text-gray-600 text-sm font-medium">Interests</Text>
                            <View className="flex-row flex-wrap gap-2">
                                {INTERESTS.map((interest) => {
                                    const selected = hobbies.includes(interest)
                                    return (
                                        <Pressable
                                            key={interest}
                                            onPress={() => toggleHobby(interest)}
                                            className={`rounded-full border px-4 py-2.5 ${
                                                selected ? 'bg-pink-50 border-pink-500' : 'bg-white border-gray-200'
                                            }`}
                                        >
                                            <Text className={`text-sm font-medium ${selected ? 'text-pink-600' : 'text-gray-600'}`}>
                                                {interest}
                                            </Text>
                                        </Pressable>
                                    )
                                })}
                            </View>
                        </View>

                        <View className="flex-row items-center justify-between bg-white rounded-xl border border-gray-200 px-4 py-3.5">
                            <View className="flex-1 pr-3 gap-0.5">
                                <Text className="text-gray-900 font-semibold text-base">
                                    Open to being invited
                                </Text>
                                <Text className="text-gray-500 text-sm">
                                    Let others invite you directly to a lunch or dinner.
                                </Text>
                            </View>
                            <Switch
                                testID="profile-edit-open-to-invite-toggle"
                                value={openToInvite}
                                onValueChange={setOpenToInvite}
                                trackColor={{ false: '#E5E7EB', true: '#F9A8D4' }}
                                thumbColor={openToInvite ? '#EC4899' : '#F3F4F6'}
                            />
                        </View>

                        {errors.length > 0 && (
                            <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 gap-1">
                                {errors.map((message) => (
                                    <Text key={message} className="text-red-600 text-sm">
                                        • {message}
                                    </Text>
                                ))}
                            </View>
                        )}

                        <Button
                            label="Save"
                            testID="profile-edit-save-button"
                            loading={mutation.isPending}
                            disabled={name.trim().length === 0 || city.trim().length === 0}
                            onPress={() => {
                                setErrors([])
                                mutation.mutate()
                            }}
                        />
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
