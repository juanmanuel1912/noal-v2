import { Text, View } from 'react-native'

const COLORS = [
    { bg: '#1a0a2e', border: '#7c3aed', text: '#a78bfa' },
    { bg: '#0a1a2e', border: '#2563eb', text: '#60a5fa' },
    { bg: '#0a2e1a', border: '#059669', text: '#34d399' },
    { bg: '#2e0a1a', border: '#db2777', text: '#f472b6' },
    { bg: '#2e1a0a', border: '#d97706', text: '#fbbf24' },
    { bg: '#1a2e0a', border: '#65a30d', text: '#a3e635' },
    { bg: '#2e0a2e', border: '#9333ea', text: '#c084fc' },
    { bg: '#0a2e2e', border: '#0891b2', text: '#22d3ee' },
]

function getColorFromName(name: string) {
    if (!name) return COLORS[0]
    const index = name.charCodeAt(0) % COLORS.length
    return COLORS[index]
}

function getInitials(name: string) {
    if (!name) return '?'
    const parts = name.trim().split(' ')
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
}

interface AvatarProps {
    name: string
    size?: number
    fontSize?: number
}

export function Avatar({ name, size = 56, fontSize = 20 }: AvatarProps) {
    const color = getColorFromName(name)
    const initials = getInitials(name)

    return (
        <View style={{
            width: size, height: size,
            borderRadius: size / 2,
            backgroundColor: color.bg,
            borderWidth: 2, borderColor: color.border,
            alignItems: 'center', justifyContent: 'center',
        }}>
            <Text style={{
                color: color.text,
                fontSize: fontSize,
                fontWeight: '700',
                letterSpacing: 1,
            }}>
                {initials}
            </Text>
        </View>
    )
}