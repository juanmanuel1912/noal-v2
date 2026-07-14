import { useAuthStore } from '@/store/auth.store'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Slot, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import '../global.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 1000 * 60 * 5 },
  },
})

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Slot />
      <NavigationGuard />
    </QueryClientProvider>
  )
}

function NavigationGuard() {
  const { hydrate, isHydrated, token, hasCompletedOnboarding } = useAuthStore()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    hydrate().then(() => setReady(true))
  }, [])

  useEffect(() => {
    if (!ready || !isHydrated) return

    const route = !token
      ? '/welcome'
      : !hasCompletedOnboarding
        ? '/onboarding/name'
        : '/(tabs)'

    // Use requestAnimationFrame to ensure navigator is mounted
    requestAnimationFrame(() => {
      router.replace(route as any)
    })
  }, [ready, isHydrated])

  return null
}