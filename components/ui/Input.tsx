import { Text, TextInput, TextInputProps, View } from 'react-native'

interface InputProps extends TextInputProps {
    label?: string
    error?: string
}

export function Input({ label, error, ...props }: InputProps) {
    return (
        <View className="w-full gap-1">
            {label && (
                <Text className="text-zinc-400 text-sm font-medium mb-1">{label}</Text>
            )}
            <TextInput
                className={`
          w-full bg-zinc-900 border rounded-2xl px-4 py-4
          text-white text-base
          ${error ? 'border-red-500' : 'border-zinc-800'}
        `}
                placeholderTextColor="#71717a"
                selectionColor="#ec4899"
                {...props}
            />
            {error && (
                <Text className="text-red-400 text-xs mt-1">{error}</Text>
            )}
        </View>
    )
}