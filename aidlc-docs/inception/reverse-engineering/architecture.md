# System Architecture

## System Overview

A two-package monorepo: an Expo/React Native mobile app (project root) and a NestJS backend (`backend/`). No infrastructure-as-code, no CI/CD pipeline, no separate admin service — everything runs as two local dev processes talking to a shared MongoDB Atlas cluster over the internet.

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Mobile["Expo Router App (root)"]
        AuthUI["(auth)/ - phone, otp"]
        Onboarding["onboarding/ - name, age, gender, goal, traits, interests, location"]
        Tabs["(tabs)/ - discover, matches, profile"]
        ChatUI["chat/[matchId]"]
        Stores["zustand stores: auth.store, onboarding.store"]
        ApiClient["lib/api.ts (axios + interceptors)"]
        SocketClient["lib/socket.ts (socket.io-client)"]
    end

    subgraph Backend["NestJS Backend (backend/)"]
        AuthMod["AuthModule - OTP + JWT"]
        UserMod["UserModule - profile + discover"]
        MatchMod["MatchModule - swipe/like/match"]
        ChatMod["ChatModule - REST history + WebSocket gateway"]
    end

    DB[("MongoDB Atlas: chance db\nusers, otps, swipes, matches, messages")]

    AuthUI --> ApiClient
    Onboarding --> ApiClient
    Tabs --> ApiClient
    ChatUI --> ApiClient
    ChatUI --> SocketClient

    ApiClient -->|REST :3000| AuthMod
    ApiClient -->|REST :3000| UserMod
    ApiClient -->|REST :3000| MatchMod
    ApiClient -->|REST :3000| ChatMod
    SocketClient -->|WebSocket :3000| ChatMod

    AuthMod --> DB
    UserMod --> DB
    MatchMod --> DB
    ChatMod --> DB
```

## Component Descriptions

### Frontend — Expo Router app
- **Purpose**: Mobile client (iOS/Android/web via react-native-web)
- **Responsibilities**: Screens/navigation, local state (Zustand), server state (React Query), styling (NativeWind/Tailwind)
- **Dependencies**: Backend REST API, Backend WebSocket gateway
- **Type**: Application

### Backend — NestJS API
- **Purpose**: Single monolithic API service
- **Responsibilities**: Auth, user profiles, discovery/matching, chat (REST + WebSocket)
- **Dependencies**: MongoDB Atlas
- **Type**: Application

## Data Flow

```mermaid
sequenceDiagram
    participant U as User (phone)
    participant App as Expo App
    participant API as NestJS Backend
    participant DB as MongoDB

    U->>App: Enter phone number
    App->>API: POST /auth/send-otp
    API->>DB: Upsert OTP doc (or fixed code for test account)
    API-->>App: 200 OK
    U->>App: Enter OTP
    App->>API: POST /auth/verify-otp
    API->>DB: Validate OTP, find/create User
    API-->>App: accessToken, refreshToken, isOnboarded
    App->>App: Store tokens (SecureStore), route to onboarding or tabs

    Note over App,API: Discovery
    App->>API: GET /user/discover (Bearer token)
    API->>DB: Find onboarded users excluding self
    API-->>App: DiscoverProfile[]

    Note over App,API: Swipe & Match
    App->>API: POST /match/swipe {targetUserId, action}
    API->>DB: Create Swipe doc
    App->>API: GET /match/likes (who liked me)
    App->>API: POST /match/likes/:id/respond {accept}
    API->>DB: Update Swipe.accepted, create Match if accepted

    Note over App,API: Chat
    App->>API: WS connect (auth token)
    App->>API: emit join_room {matchId}
    App->>API: emit send_message {matchId, text}
    API->>DB: Persist Message
    API-->>App: broadcast new_message to room
```

## Integration Points

- **External APIs**: None (OTP delivery is stubbed to console.log; no Twilio/SMS provider wired up)
- **Databases**: MongoDB Atlas (single cluster, `chance` database)
- **Third-party Services**: None currently integrated (no payment, push notification, or storage/CDN service for photos)

## Infrastructure Components

- **CDK Stacks**: None
- **Deployment Model**: Not deployed — local dev only (`expo start` + `nodemon`/`ts-node`)
- **Networking**: Backend listens on `0.0.0.0:3000` with CORS `origin: "*"`; mobile app reaches it via LAN IP during dev
