# Business Overview

## Business Context Diagram

```mermaid
flowchart LR
    User["Mobile User"] -->|Expo/React Native app| App["Chance (dating app)"]
    App -->|REST + WebSocket| API["NestJS Backend"]
    API --> DB[("MongoDB Atlas")]
    Admin["Admin (future)"] -.->|not yet built| API
```

## Business Description

- **Business Description**: "Chance" is a mobile dating application (Tinder-style) targeting users in Peru. Users register via phone/OTP, complete a profile onboarding flow, discover other users through a swipeable card deck, mutually "like" to form matches, and chat with matches in real time. Photos are gated behind a match ("photo unlocks after match") as a differentiator from typical swipe apps.
- **Business Transactions**:
  - **Registration/Login**: Phone number + OTP verification issues JWT access/refresh tokens.
  - **Onboarding**: New users provide name, age, gender, relationship goal, personality traits, interests, bio, location.
  - **Discovery**: Users browse a feed of other onboarded users (excluding themselves) as swipeable cards.
  - **Swiping**: Like or pass on a profile; a mutual like is intended to create a match (see Code Quality Assessment — currently the like/match flow is not fully connected to swiping).
  - **Likes Received / Respond**: A user can see who liked them and accept or decline, which creates a confirmed Match on accept.
  - **Matching**: Confirmed matches unlock chat between the two users.
  - **Chat**: Real-time messaging via WebSocket per match, with seen/unseen tracking.
- **Business Dictionary**:
  - **Swipe**: A single like/pass action recorded against a target user.
  - **Like (pending)**: A swipe with action "like" that hasn't yet been responded to.
  - **Match**: A confirmed mutual connection between two users, created when a received like is accepted.
  - **Photo Unlock**: A match attribute (`isPhotoUnlocked`) gating when profile photos become visible — present in the data model but not yet wired to any photo upload/reveal flow.
  - **Onboarding**: The multi-step profile completion flow required before a new user can access the main app.

## Component Level Business Descriptions

### Frontend (Expo Router app)
- **Purpose**: Mobile client for end users — registration, onboarding, discovery, matches, chat.
- **Responsibilities**: UI/UX, local auth token storage, calling the backend REST API, maintaining the chat WebSocket connection.

### Backend (NestJS API)
- **Purpose**: Single API service backing the mobile app.
- **Responsibilities**: Auth (OTP issuance/verification, JWT), user profile CRUD, discovery feed, swipe/match logic, chat persistence and real-time delivery.

### Database (MongoDB Atlas)
- **Purpose**: Persistent store for users, OTPs, swipes, matches, and messages.
- **Responsibilities**: Single shared cluster/database (`chance`), no read replicas or sharding configured.
