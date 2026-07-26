# API Documentation

Base URL (dev): `http://<DEV_IP>:3000`. All protected routes require `Authorization: Bearer <accessToken>` and are guarded by `JwtAuthGuard`.

## REST APIs

### Send OTP
- **Method**: POST
- **Path**: `/auth/send-otp`
- **Purpose**: Generate and "send" (console.log in dev) a 6-digit OTP for a phone number. Fixed test account (`+51999999999`) always gets code `123456`.
- **Request**: `{ phone: string }`
- **Response**: `{ message: string }`

### Verify OTP
- **Method**: POST
- **Path**: `/auth/verify-otp`
- **Purpose**: Validate OTP, find-or-create user, issue tokens
- **Request**: `{ phone: string, otp: string }`
- **Response**: `{ accessToken, refreshToken, isNewUser, isOnboarded }`

### Refresh Token
- **Method**: POST
- **Path**: `/auth/refresh`
- **Purpose**: Exchange a valid refresh token for a new access token
- **Request**: `{ refreshToken: string }`
- **Response**: `{ accessToken: string }`

### Onboard Profile
- **Method**: POST
- **Path**: `/user/onboard`
- **Auth**: Required
- **Purpose**: Save onboarding data and mark user as onboarded
- **Request**: `{ name, age, gender, bio, relationshipGoal, personalityTraits[], interests[], location }`
- **Response**: Updated user document

### Get My Profile
- **Method**: GET
- **Path**: `/user/me`
- **Auth**: Required
- **Purpose**: Fetch the authenticated user's own document
- **Response**: User document (including `phone` — not filtered)

### Discover Profiles
- **Method**: GET
- **Path**: `/user/discover`
- **Auth**: Required
- **Purpose**: List up to 20 other onboarded users (excludes phone/photoKey)
- **Response**: `DiscoverProfile[]`

### Swipe
- **Method**: POST
- **Path**: `/match/swipe`
- **Auth**: Required
- **Purpose**: Record a like/pass against a target user
- **Request**: `{ targetUserId: string, action: "like" | "pass" }`
- **Response**: `{ success: true, action }` or `{ matched: false, alreadySwiped: true }`
- **Note**: Does NOT check for a mutual reverse-swipe to auto-create a match — matching only happens via the separate likes/respond flow (see Code Quality Assessment)

### Get Likes Received
- **Method**: GET
- **Path**: `/match/likes`
- **Auth**: Required
- **Purpose**: List pending (unaccepted/undeclined) likes from other users
- **Response**: Array of `{ likeId, fromUser: {...}, likedAt }`

### Respond to Like
- **Method**: POST
- **Path**: `/match/likes/:likeId/respond`
- **Auth**: Required
- **Purpose**: Accept or decline a pending like; accept creates a Match
- **Request**: `{ accept: boolean }`
- **Response**: `{ matched: boolean, matchId? }`

### Get Matches
- **Method**: GET
- **Path**: `/match`
- **Auth**: Required
- **Purpose**: List confirmed matches with the other user's profile summary
- **Response**: Array of `{ id, matchedAt, isPhotoUnlocked, matchedUser: {...} }`

### Get Chat Messages
- **Method**: GET
- **Path**: `/chat/:matchId/messages`
- **Auth**: Required
- **Purpose**: Fetch full message history for a match, oldest first
- **Response**: `Message[]`

## WebSocket API (Socket.IO, same host/port as REST)

- **Auth**: `socket.handshake.auth.token` (JWT access token), verified on connect; disconnects if missing/invalid
- **`join_room`** `{ matchId }` → joins a Socket.IO room named after the matchId
- **`leave_room`** `{ matchId }` → leaves the room
- **`send_message`** `{ matchId, text }` → persists message, broadcasts `new_message` to the room (including sender)
- **`mark_seen`** `{ matchId }` → marks all messages from the other party as seen, broadcasts `messages_seen` `{ matchId, userId }`

## Data Models

### User (`backend/src/user/user.schema.ts`)
- **Fields**: `phone` (unique), `name`, `age`, `gender`, `bio`, `relationshipGoal`, `personalityTraits[]`, `interests[]`, `hasPhoto`, `photoKey`, `location`, `isOnboarded`
- **Relationships**: Referenced by Swipe (`from`/`to`), Match (`user1`/`user2`), Message (`senderId`)
- **Validation**: None at the Mongoose schema level beyond `required`/`default`; `/user/onboard` validates `name` and numeric `age` in the controller

### Otp (`backend/src/auth/otp.schema.ts`)
- **Fields**: `phone`, `code`, `expiresAt`, `used`
- **Relationships**: None (keyed by phone string, not a User reference)

### Swipe (`backend/src/match/swipe.schema.ts`)
- **Fields**: `from` (User ref), `to` (User ref), `action` (`like`/`pass`), `accepted` (undefined/true/false)
- **Relationships**: References User twice

### Match (`backend/src/match/match.schema.ts`)
- **Fields**: `user1`, `user2` (User refs), `isPhotoUnlocked` (default false, never set to true anywhere in current code)
- **Relationships**: References User twice; referenced by Message (`matchId`)

### Message (`backend/src/chat/message.schema.ts`)
- **Fields**: `matchId` (Match ref), `senderId` (User ref), `text`, `seen`
- **Relationships**: References Match and User
