# Code Structure

## Build System

- **Frontend**: npm + Expo CLI (`expo start`, `expo install`), Metro bundler, TypeScript, NativeWind/Tailwind for styling, Expo Router file-based routing
- **Backend**: npm + NestJS CLI conventions, `ts-node`/`nodemon` for dev, `tsc` for build (`dist/`)
- **Configuration**: `package.json` (root + `backend/`), `tsconfig.json` (root + `backend/`, kept separate — root excludes `backend/`), `app.json` (Expo config), `babel.config.js`, `metro.config.js`, `tailwind.config.js`

## Module Hierarchy

```mermaid
graph TD
    Root["Project Root (Expo app)"]
    Root --> app["app/ (file-based routes)"]
    Root --> components["components/ui/"]
    Root --> store["store/ (zustand)"]
    Root --> lib["lib/ (api, socket, constants)"]
    Root --> types["types/index.ts"]
    Root --> backend["backend/ (NestJS API)"]

    backend --> auth["src/auth/"]
    backend --> user["src/user/"]
    backend --> match["src/match/"]
    backend --> chat["src/chat/"]
    backend --> common["src/common/guards/"]
```

## Existing Files Inventory

### Frontend — routes (`app/`)
- `app/index.tsx` — entry redirect
- `app/welcome.tsx` — pre-auth landing screen
- `app/(auth)/phone.tsx` — phone number entry (Peru +51, 9-digit)
- `app/(auth)/otp.tsx` — 6-digit OTP entry/verify
- `app/(auth)/_layout.tsx` — auth stack layout
- `app/onboarding/name.tsx`, `age.tsx`, `gender.tsx`, `goal.tsx`, `traits.tsx`, `interests.tsx`, `location.tsx` — onboarding steps (no photo step exists yet)
- `app/onboarding/_layout.tsx` — onboarding stack layout
- `app/(tabs)/index.tsx` — Discover/swipe deck (react-native-deck-swiper)
- `app/(tabs)/matches.tsx` — matches list
- `app/(tabs)/profile.tsx` — user's own profile
- `app/(tabs)/_layout.tsx` — bottom tab bar (Discover, Matches, Profile)
- `app/chat/[matchId].tsx` — 1:1 chat screen
- `app/modal.tsx` — generic modal route (Expo Router template leftover)
- `app/_layout.tsx` — root layout: React Query provider, auth hydration, route guard

### Frontend — shared code
- `components/ui/Avatar.tsx`, `Button.tsx`, `Input.tsx`, `ProgressBar.tsx`, `MatchAnimation.tsx` — reusable UI primitives
- `components/*` (external-link, haptic-tab, hello-wave, parallax-scroll-view, themed-text, themed-view, icon-symbol*, collapsible) — Expo template defaults, mostly unused by app screens
- `store/auth.store.ts` — token, onboarding flag, hydrate/logout (Zustand + SecureStore/AsyncStorage)
- `store/onboarding.store.ts` — in-progress onboarding form state
- `lib/api.ts` — axios instance with auth header + 401 refresh-retry interceptor
- `lib/socket.ts` — socket.io-client singleton with auth token
- `lib/constants.ts` — `DEV_IP`, `API_URL`, `SOCKET_URL`, `INTERESTS` list
- `types/index.ts` — shared TS types (Gender, RelationshipGoal, PersonalityTrait, UserProfile, DiscoverProfile, Match, Message, etc.)

### Backend (`backend/src/`)
- `main.ts` — Nest bootstrap, CORS `origin: "*"`, listens on port 3000
- `app.module.ts` — root module; Mongoose connection via `ConfigService` (`MONGODB_URI` env var)
- `auth/auth.controller.ts`, `auth.service.ts`, `auth.module.ts`, `otp.schema.ts` — OTP send/verify, JWT sign/refresh, fixed test-account bypass (`+51999999999` / `123456`)
- `user/user.controller.ts`, `user.service.ts`, `user.module.ts`, `user.schema.ts` — profile onboarding, `/user/me`, `/user/discover`
- `match/match.controller.ts`, `match.service.ts`, `match.module.ts`, `match.schema.ts`, `swipe.schema.ts` — swipe recording, likes-received, respond-to-like, matches list
- `chat/chat.controller.ts`, `chat.gateway.ts`, `chat.service.ts`, `chat.module.ts`, `message.schema.ts` — message history REST endpoint + Socket.IO gateway (join/leave room, send_message, mark_seen)
- `common/guards/jwt.guard.ts` — `JwtAuthGuard` used on all protected routes
- `seed.ts` — standalone script (run via `npm run seed`) that upserts 5 sample onboarded profiles for QA

**These are candidates for modification/extension when implementing the new Stitch-based design** (see `stitch_noal_app_date/` for target screens).

## Design Patterns

### Repository-less Active Record (Mongoose models directly in services)
- **Location**: All `*.service.ts` files inject Mongoose models directly via `@InjectModel`
- **Purpose**: Simplicity for a small app — no repository abstraction layer
- **Implementation**: Services call `this.xModel.find/create/findByIdAndUpdate` directly

### Guard-based route protection
- **Location**: `common/guards/jwt.guard.ts`, applied per-route via `@UseGuards(JwtAuthGuard)`
- **Purpose**: Stateless JWT auth without a global interceptor
- **Implementation**: Reads `Authorization: Bearer` header, verifies via `JwtService`, attaches `req.user`

### Client-side route guarding
- **Location**: `app/_layout.tsx` `NavigationGuard` component
- **Purpose**: Redirect based on auth/onboarding state after Zustand store hydration
- **Implementation**: `useEffect` + `router.replace` once `isHydrated` is true

## Critical Dependencies

### expo-router (~6.0.24)
- **Usage**: File-based navigation for the entire app
- **Purpose**: Routing, deep linking, layouts

### @nestjs/mongoose + mongoose (~11 / ~9.3)
- **Usage**: All backend data access
- **Purpose**: MongoDB ODM

### zustand (^5.0.12)
- **Usage**: `auth.store.ts`, `onboarding.store.ts`
- **Purpose**: Lightweight global client state

### socket.io / socket.io-client (^4.8.3)
- **Usage**: Real-time chat (`chat.gateway.ts` ↔ `lib/socket.ts`)
- **Purpose**: Bidirectional messaging, room-based delivery

### react-native-deck-swiper (^2.0.19)
- **Usage**: `app/(tabs)/index.tsx` discovery deck
- **Purpose**: Tinder-style swipeable card stack
