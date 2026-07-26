import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
    apiErrorMessage,
    createInvitation,
    fetchNearbyRestaurants,
    type InvitationType,
} from '@/lib/invitations'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { invitationSchema } from 'shared-validation'
import { z } from 'zod'

// Accepts "YYYY-MM-DD HH:MM" (or ISO) — normalized before parsing.
function parseDateInput(value: string): Date | null {
    const normalized = value.trim().replace(' ', 'T')
    const date = new Date(normalized)
    return Number.isNaN(date.getTime()) ? null : date
}

// Shared invitationSchema (BR-INV-01..04) with the date field adapted to the
// text input: the form holds a string, converted to ISO on submit; the server
// re-validates with the real invitationSchema.
const createInvitationFormSchema = invitationSchema.extend({
    date: z
        .string()
        .min(1, 'Date is required')
        .refine((value) => {
            const date = parseDateInput(value)
            return date !== null && date.getTime() > Date.now()
        }, 'Enter a valid future date (YYYY-MM-DD HH:MM)'),
})

type CreateInvitationFormValues = z.infer<typeof createInvitationFormSchema>

function defaultDateValue(): string {
    // Prefill tomorrow at 20:00 local time.
    const d = new Date()
    d.setDate(d.getDate() + 1)
    d.setHours(20, 0, 0, 0)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function CreateInvitationScreen() {
    const queryClient = useQueryClient()
    const [serverError, setServerError] = useState<string | null>(null)

    // Direct/Targeted Invitations: when navigated here from a "person" card
    // in Discover, these params pre-fill and lock in the target — the form
    // itself never lets the user edit targetUserId.
    const { targetUserId, targetName, targetPhoto } = useLocalSearchParams<{
        targetUserId?: string
        targetName?: string
        targetPhoto?: string
    }>()
    const isDirect = !!targetUserId

    // Backend sorts by distance using the caller's stored profile coordinates.
    const restaurantsQuery = useQuery({
        queryKey: ['restaurants', 'nearby'],
        queryFn: fetchNearbyRestaurants,
    })

    const {
        control,
        handleSubmit,
        setValue,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<CreateInvitationFormValues>({
        resolver: zodResolver(createInvitationFormSchema),
        defaultValues: {
            date: defaultDateValue(),
            type: 'DINNER',
            restaurantId: '',
            message: '',
        },
    })

    const selectedType = watch('type')
    const selectedRestaurantId = watch('restaurantId')

    async function onSubmit(values: CreateInvitationFormValues) {
        setServerError(null)
        try {
            const date = parseDateInput(values.date)!
            const created = await createInvitation({
                date: date.toISOString(),
                type: values.type,
                restaurantId: values.restaurantId,
                message: values.message?.trim() ? values.message.trim() : undefined,
                ...(targetUserId ? { targetUserId } : {}),
            })
            queryClient.invalidateQueries({ queryKey: ['invitations'] })
            router.replace({ pathname: '/invitations/[id]', params: { id: created.id } })
        } catch (error) {
            setServerError(apiErrorMessage(error))
        }
    }

    function TypeOption({ value, label, emoji }: { value: InvitationType; label: string; emoji: string }) {
        const selected = selectedType === value
        return (
            <Pressable
                testID={`create-invitation-type-${value.toLowerCase()}`}
                onPress={() => setValue('type', value, { shouldValidate: true })}
                className={`flex-1 rounded-xl border py-4 items-center gap-1 ${
                    selected ? 'bg-pink-50 border-pink-500' : 'bg-white border-gray-200'
                }`}
            >
                <Text style={{ fontSize: 22 }}>{emoji}</Text>
                <Text className={selected ? 'text-pink-600 font-semibold' : 'text-gray-600'}>
                    {label}
                </Text>
            </Pressable>
        )
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}>
                    <View className="flex-1 px-5 py-4">
                        <View className="gap-6">
                            <Pressable
                                onPress={() => router.back()}
                                className="w-9 h-9 items-center justify-center -ml-2"
                                testID="create-invitation-back-button"
                            >
                                <Text className="text-gray-900 text-xl">←</Text>
                            </Pressable>
                            <View className="gap-2">
                                <Text className="text-gray-900 font-bold" style={{ fontSize: 28 }}>
                                    {isDirect ? 'Invite them directly' : 'Create an invitation'}
                                </Text>
                                <Text className="text-gray-500 text-base">
                                    {isDirect
                                        ? 'Only they will see this invitation.'
                                        : 'Invite someone to a real lunch or dinner. You pick who joins.'}
                                </Text>
                            </View>

                            {isDirect && (
                                <View
                                    testID="create-invitation-target-banner"
                                    className="flex-row items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3"
                                >
                                    <View className="w-12 h-12 rounded-full bg-amber-100 items-center justify-center overflow-hidden">
                                        {targetPhoto ? (
                                            <Image
                                                source={{ uri: targetPhoto }}
                                                style={{ width: '100%', height: '100%' }}
                                                contentFit="cover"
                                            />
                                        ) : (
                                            <Text style={{ fontSize: 20 }}>🙋</Text>
                                        )}
                                    </View>
                                    <Text className="text-amber-700 text-base font-semibold flex-1">
                                        Inviting {targetName?.trim() ? targetName : 'them'} to...
                                    </Text>
                                </View>
                            )}

                            <View className="gap-4">
                                <View className="gap-1">
                                    <Text className="text-gray-600 text-sm font-medium mb-1">Type</Text>
                                    <View className="flex-row gap-3">
                                        <TypeOption value="LUNCH" label="Lunch" emoji="🥗" />
                                        <TypeOption value="DINNER" label="Dinner" emoji="🍷" />
                                    </View>
                                </View>

                                <Controller
                                    control={control}
                                    name="date"
                                    render={({ field: { value, onChange, onBlur } }) => (
                                        <Input
                                            label="Date & time"
                                            value={value}
                                            onChangeText={onChange}
                                            onBlur={onBlur}
                                            error={errors.date?.message}
                                            placeholder="YYYY-MM-DD HH:MM"
                                            testID="create-invitation-date-input"
                                        />
                                    )}
                                />

                                <View className="gap-1">
                                    <Text className="text-gray-600 text-sm font-medium mb-1">
                                        Restaurant
                                    </Text>
                                    {restaurantsQuery.isLoading && (
                                        <View className="py-6 items-center">
                                            <ActivityIndicator color="#EC4899" />
                                        </View>
                                    )}
                                    {restaurantsQuery.isError && (
                                        <Text className="text-red-500 text-sm">
                                            Could not load restaurants. Pull to retry.
                                        </Text>
                                    )}
                                    <View className="gap-2">
                                        {restaurantsQuery.data?.map((restaurant) => {
                                            const selected = selectedRestaurantId === restaurant.id
                                            return (
                                                <Pressable
                                                    key={restaurant.id}
                                                    testID={`create-invitation-restaurant-${restaurant.id}`}
                                                    onPress={() =>
                                                        setValue('restaurantId', restaurant.id, {
                                                            shouldValidate: true,
                                                        })
                                                    }
                                                    className={`rounded-xl border px-4 py-3 flex-row items-center justify-between ${
                                                        selected
                                                            ? 'bg-pink-50 border-pink-500'
                                                            : 'bg-white border-gray-200'
                                                    }`}
                                                >
                                                    <View className="flex-1 pr-2">
                                                        <Text
                                                            className={`text-base font-semibold ${
                                                                selected ? 'text-pink-600' : 'text-gray-900'
                                                            }`}
                                                        >
                                                            {restaurant.name}
                                                        </Text>
                                                        <Text className="text-gray-500 text-xs mt-0.5">
                                                            {restaurant.address}
                                                        </Text>
                                                    </View>
                                                    {restaurant.distanceKm !== null && (
                                                        <Text className="text-gray-400 text-xs">
                                                            {restaurant.distanceKm} km
                                                        </Text>
                                                    )}
                                                </Pressable>
                                            )
                                        })}
                                    </View>
                                    {errors.restaurantId && (
                                        <Text className="text-red-500 text-xs mt-1">
                                            Pick a restaurant
                                        </Text>
                                    )}
                                </View>

                                <Controller
                                    control={control}
                                    name="message"
                                    render={({ field: { value, onChange, onBlur } }) => (
                                        <Input
                                            label="Message (optional)"
                                            value={value ?? ''}
                                            onChangeText={onChange}
                                            onBlur={onBlur}
                                            error={errors.message?.message}
                                            placeholder="Say something about your plan (max 300 chars)"
                                            multiline
                                            numberOfLines={3}
                                            testID="create-invitation-message-input"
                                        />
                                    )}
                                />

                                {serverError && (
                                    <Text className="text-red-500 text-sm" testID="create-invitation-server-error">
                                        {serverError}
                                    </Text>
                                )}
                            </View>
                        </View>

                        <View className="mt-8">
                            <Button
                                label={isDirect ? 'Send invite' : 'Publish invitation'}
                                testID="create-invitation-submit-button"
                                loading={isSubmitting}
                                onPress={handleSubmit(onSubmit)}
                            />
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}