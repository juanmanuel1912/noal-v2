import { Text, TextInput, TextInputProps, View } from 'react-native'

interface InputProps extends TextInputProps {
    label?: string
    error?: string
}

export function Input({ label, error, ...props }: InputProps) {
    return (
        <View className="w-full gap-1">
            {label && (
                <Text className="text-gray-600 text-sm font-medium mb-1">{label}</Text>
            )}
            <TextInput
                className={`
          w-full bg-white border rounded-xl px-4 py-4
          text-gray-900 text-base
          ${error ? 'border-red-500' : 'border-gray-200'}
        `}
                placeholderTextColor="#9CA3AF"
                selectionColor="#EC4899"
                {...props}
            />
            {error && (
                <Text className="text-red-500 text-xs mt-1">{error}</Text>
            )}
        </View>
    )
}
