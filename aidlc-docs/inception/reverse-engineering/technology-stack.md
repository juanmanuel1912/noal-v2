# Technology Stack

## Programming Languages
- TypeScript - ~5.9 (frontend) / ~6.0 (backend) - both packages entirely TS

## Frameworks
- Expo - ~54.0.35 - mobile app framework/tooling
- Expo Router - ~6.0.24 - file-based navigation
- React - 19.1.0 - UI library (frontend)
- React Native - 0.81.5 - native runtime
- NativeWind - ^4.2.3 - Tailwind CSS for React Native
- NestJS - ^11.x (`@nestjs/common`, `core`, `platform-express`, `platform-socket.io`, `websockets`) - backend framework
- Mongoose - ^9.3.3 (backend) via `@nestjs/mongoose` ^11 - MongoDB ODM
- Socket.IO - ^4.8.3 (server + client) - real-time chat transport

## State & Data
- Zustand - ^5.0.12 - client global state (auth, onboarding)
- @tanstack/react-query - ^5.96.1 - server state caching (provider wired at root, usage otherwise minimal — most screens call `api` directly with local `useState`)
- Axios - ^1.14.0 - HTTP client with auth/refresh interceptors

## Infrastructure
- MongoDB Atlas - single shared cluster, `chance` database - only external managed service in use
- No cloud compute, storage, CDN, or messaging services configured

## Build Tools
- Metro - via Expo - JS bundler for the mobile app
- Babel - ^(via babel-preset-expo ~54.0.10) - transpilation
- TypeScript compiler (`tsc`) - backend build to `dist/`
- ts-node + nodemon - backend dev loop (`npm run start:dev`)
- npm - package manager for both packages (yarn.lock files removed to avoid dual-lockfile ambiguity)

## Testing Tools
- None configured in either package
