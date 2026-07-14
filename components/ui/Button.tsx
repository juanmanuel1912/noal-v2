import { ActivityIndicator, Text, TouchableOpacity } from 'react-native'

interface ButtonProps {
    label: string
    onPress: () => void
    loading?: boolean
    disabled?: boolean
    variant?: 'primary' | 'outline' | 'ghost'
    fullWidth?: boolean
}

export function Button({
    label,
    onPress,
    loading = false,
    disabled = false,
    variant = 'primary',
    fullWidth = true,
}: ButtonProps) {
    const isDisabled = disabled || loading

    const containerStyle = {
        primary: `bg-pink-500 rounded-2xl py-4 items-center ${fullWidth ? 'w-full' : ''} ${isDisabled ? 'opacity-50' : ''}`,
        outline: `border border-pink-500 rounded-2xl py-4 items-center ${fullWidth ? 'w-full' : ''} ${isDisabled ? 'opacity-50' : ''}`,
        ghost: `rounded-2xl py-4 items-center ${fullWidth ? 'w-full' : ''} ${isDisabled ? 'opacity-50' : ''}`,
    }

    const labelStyle = {
        primary: 'text-white font-semibold text-base',
        outline: 'text-pink-500 font-semibold text-base',
        ghost: 'text-pink-400 font-semibold text-base',
    }

    return (
        <TouchableOpacity
            className={containerStyle[variant]}
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={0.8}
        >
            {loading
                ? <ActivityIndicator color={variant === 'primary' ? '#fff' : '#ec4899'} />
                : <Text className={labelStyle[variant]}>{label}</Text>
            }
        </TouchableOpacity>
    )
}