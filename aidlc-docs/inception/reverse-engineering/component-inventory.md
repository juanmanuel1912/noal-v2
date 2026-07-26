# Component Inventory

## Application Packages
- `/` (root) - Expo Router mobile app (React Native + web via react-native-web)
- `backend/` - NestJS REST + WebSocket API

## Infrastructure Packages
- None

## Shared Packages
- None (frontend and backend do not share a types package — `types/index.ts` in the frontend duplicates shapes returned by the backend rather than importing from a common source)

## Test Packages
- None (no test files or test runner configured in either package; backend `package.json` has a placeholder `"test": "echo ... && exit 1"`)

## Total Count
- **Total Packages**: 2
- **Application**: 2
- **Infrastructure**: 0
- **Shared**: 0
- **Test**: 0
