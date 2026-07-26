# Dependencies

## Internal Dependencies

```mermaid
flowchart LR
    App["Expo App (root)"] -->|REST over HTTP| Backend["NestJS Backend"]
    App -->|WebSocket| Backend
    Backend --> Mongo[("MongoDB Atlas")]
```

### Expo App depends on Backend
- **Type**: Runtime (HTTP + WebSocket)
- **Reason**: All data (auth, profiles, discovery, matches, chat) is served by the backend; the app has no local data layer beyond token/onboarding-flag storage

### Backend depends on MongoDB Atlas
- **Type**: Runtime
- **Reason**: Sole persistence layer for all five collections (users, otps, swipes, matches, messages)

No other internal package dependencies exist — this is a 2-package system with a single directional runtime dependency.

## External Dependencies

### expo (~54.0.35)
- **Purpose**: Core mobile app framework/build tooling
- **License**: MIT

### expo-router (~6.0.24)
- **Purpose**: File-based navigation
- **License**: MIT

### react-native-deck-swiper (^2.0.19)
- **Purpose**: Swipeable card deck for the discovery screen
- **License**: MIT

### react-native-reanimated (~4.1.1) / react-native-gesture-handler (~2.28.0) / react-native-worklets (0.5.1)
- **Purpose**: Animation/gesture engine underpinning the swiper and general UI interactions
- **License**: MIT

### nativewind (^4.2.3) + tailwindcss (^3.4.17)
- **Purpose**: Utility-first styling used across most newer screens (auth, onboarding, discover)
- **License**: MIT

### zustand (^5.0.12)
- **Purpose**: Global client state (auth tokens, onboarding form)
- **License**: MIT

### axios (^1.14.0)
- **Purpose**: HTTP client with interceptor-based token attach/refresh
- **License**: MIT

### socket.io-client (^4.8.3) / socket.io (^4.8.3)
- **Purpose**: Real-time chat transport, client and server sides
- **License**: MIT

### @nestjs/* (^11.x)
- **Purpose**: Backend framework (common, core, config, jwt, mongoose, platform-express, platform-socket.io, websockets)
- **License**: MIT

### mongoose (^9.3.3, backend) / bcrypt (^6.0.0, unused currently) / jsonwebtoken (^9.0.3, used indirectly via @nestjs/jwt) / class-validator + class-transformer (^0.15 / ^0.5)
- **Purpose**: Data modeling, password hashing (present but not currently invoked anywhere — no password field exists), JWT signing, DTO validation decorators (`@IsString`)
- **License**: MIT

### dotenv (transitive, via @nestjs/config)
- **Purpose**: Loads `backend/.env` for `MONGODB_URI` / `JWT_SECRET` / `PORT`; also required directly by `backend/src/seed.ts`
- **License**: BSD-2-Clause
