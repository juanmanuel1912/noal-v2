import { api } from '@/lib/api'
import { getSocket } from '@/lib/socket'
import { router, useLocalSearchParams } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { useEffect, useRef, useState } from 'react'
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView, Platform,
    Pressable,
    Text,
    TextInput,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Socket } from 'socket.io-client'

interface Message {
    id: string
    matchId: string
    senderId: string
    text: string
    seen: boolean
    createdAt: string
}

export default function ChatScreen() {
    const { matchId, name, gender } = useLocalSearchParams<{
        matchId: string
        name: string
        gender: string
    }>()

    const [messages, setMessages] = useState<Message[]>([])
    const [text, setText] = useState('')
    const [loading, setLoading] = useState(true)
    const [myId, setMyId] = useState<string | null>(null)
    const [sending, setSending] = useState(false)
    const socketRef = useRef<Socket | null>(null)
    const flatListRef = useRef<FlatList>(null)

    useEffect(() => {
        init()
        return () => {
            socketRef.current?.emit('leave_room', { matchId })
        }
    }, [])

    async function init() {
        // Get current user ID from token
        const token = await SecureStore.getItemAsync('access_token')
        if (token) {
            const payload = JSON.parse(atob(token.split('.')[1]))
            setMyId(payload.sub)
        }

        // Load existing messages
        try {
            const { data } = await api.get(`/chat/${matchId}/messages`)
            setMessages(data)
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }

        // Connect socket
        const socket = await getSocket()
        socketRef.current = socket

        socket.emit('join_room', { matchId })
        socket.emit('mark_seen', { matchId })

        socket.on('new_message', (msg: Message) => {
            setMessages((prev) => {
                const exists = prev.find((m) => m.id === msg.id)
                if (exists) return prev
                return [...prev, msg]
            })
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100)
        })

        socket.on('messages_seen', () => {
            setMessages((prev) =>
                prev.map((m) => ({ ...m, seen: true }))
            )
        })
    }

    async function sendMessage() {
        if (!text.trim() || sending) return
        setSending(true)
        const msgText = text.trim()
        setText('')

        socketRef.current?.emit('send_message', { matchId, text: msgText })
        setSending(false)
    }

    const avatarEmoji = gender === 'female' ? '👩' : gender === 'male' ? '👨' : '🧑'

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            {/* Header */}
            <View style={{
                flexDirection: 'row', alignItems: 'center',
                paddingHorizontal: 16, paddingVertical: 12,
                borderBottomWidth: 0.5, borderBottomColor: '#2a2a2a',
                gap: 12,
            }}>
                <Pressable
                    onPress={() => router.back()}
                    style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
                >
                    <Text style={{ color: '#fff', fontSize: 20 }}>←</Text>
                </Pressable>

                <View style={{
                    width: 40, height: 40, borderRadius: 20,
                    backgroundColor: '#1e1e1e', borderWidth: 1.5, borderColor: '#ec4899',
                    alignItems: 'center', justifyContent: 'center',
                }}>
                    <Text style={{ fontSize: 20 }}>{avatarEmoji}</Text>
                </View>

                <View>
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>{name}</Text>
                    <Text style={{ color: '#52525b', fontSize: 12 }}>Matched on Chance</Text>
                </View>
            </View>

            {/* Messages */}
            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator color="#ec4899" />
                </View>
            ) : (
                <KeyboardAvoidingView
                    className="flex-1"
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    keyboardVerticalOffset={0}
                >
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(m) => m.id}
                        contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 8 }}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
                        ListEmptyComponent={
                            <View style={{ flex: 1, alignItems: 'center', marginTop: 60, gap: 8 }}>
                                <Text style={{ fontSize: 40 }}>✦</Text>
                                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
                                    You matched with {name}!
                                </Text>
                                <Text style={{ color: '#52525b', fontSize: 14, textAlign: 'center' }}>
                                    Say something genuine.{'\n'}No "hey" allowed 😄
                                </Text>
                            </View>
                        }
                        renderItem={({ item }) => (
                            <MessageBubble
                                message={item}
                                isMe={item.senderId === myId}
                            />
                        )}
                    />

                    {/* Input */}
                    <View style={{
                        flexDirection: 'row', alignItems: 'flex-end',
                        paddingHorizontal: 16, paddingVertical: 12,
                        borderTopWidth: 0.5, borderTopColor: '#2a2a2a', gap: 10,
                    }}>
                        <TextInput
                            value={text}
                            onChangeText={setText}
                            placeholder="Say something..."
                            placeholderTextColor="#52525b"
                            multiline
                            maxLength={500}
                            style={{
                                flex: 1, backgroundColor: '#1a1a1a',
                                borderWidth: 1, borderColor: '#2a2a2a',
                                borderRadius: 20, paddingHorizontal: 16,
                                paddingVertical: 10, color: '#fff',
                                fontSize: 15, maxHeight: 100,
                            }}
                            onSubmitEditing={sendMessage}
                        />
                        <Pressable
                            onPress={sendMessage}
                            disabled={!text.trim() || sending}
                            style={{
                                width: 44, height: 44, borderRadius: 22,
                                backgroundColor: text.trim() ? '#ec4899' : '#1a1a1a',
                                borderWidth: 1, borderColor: text.trim() ? '#ec4899' : '#2a2a2a',
                                alignItems: 'center', justifyContent: 'center',
                            }}
                        >
                            <Text style={{ fontSize: 18, color: text.trim() ? '#fff' : '#52525b' }}>↑</Text>
                        </Pressable>
                    </View>
                </KeyboardAvoidingView>
            )}
        </SafeAreaView>
    )
}

function MessageBubble({ message, isMe }: { message: Message; isMe: boolean }) {
    const time = new Date(message.createdAt).toLocaleTimeString([], {
        hour: '2-digit', minute: '2-digit',
    })

    return (
        <View style={{
            alignSelf: isMe ? 'flex-end' : 'flex-start',
            maxWidth: '78%', marginVertical: 2,
        }}>
            <View style={{
                backgroundColor: isMe ? '#ec4899' : '#1a1a1a',
                borderRadius: 18,
                borderBottomRightRadius: isMe ? 4 : 18,
                borderBottomLeftRadius: isMe ? 18 : 4,
                paddingHorizontal: 14, paddingVertical: 10,
                borderWidth: isMe ? 0 : 1,
                borderColor: '#2a2a2a',
            }}>
                <Text style={{ color: '#fff', fontSize: 15, lineHeight: 20 }}>
                    {message.text}
                </Text>
            </View>
            <View style={{
                flexDirection: 'row', alignItems: 'center',
                justifyContent: isMe ? 'flex-end' : 'flex-start',
                marginTop: 3, paddingHorizontal: 4, gap: 4,
            }}>
                <Text style={{ color: '#52525b', fontSize: 11 }}>{time}</Text>
                {isMe && (
                    <Text style={{ fontSize: 11, color: message.seen ? '#ec4899' : '#52525b' }}>
                        {message.seen ? '✓✓' : '✓'}
                    </Text>
                )}
            </View>
        </View>
    )
}