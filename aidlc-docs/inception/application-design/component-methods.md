# Component Methods

**Note**: Method signatures only — detailed business rules and validation logic are defined later in Functional Design (per-unit, CONSTRUCTION phase).

## AuthComponent

- `register(email: string, password: string): Promise<{ user: User; accessToken: string; refreshToken: string }>`
- `login(email: string, password: string): Promise<{ accessToken: string; refreshToken: string }>`
- `refreshToken(refreshToken: string): Promise<{ accessToken: string }>`
- `verifyToken(token: string): Promise<{ userId: string; role: string }>`

## ProfileComponent

- `getProfile(userId: string): Promise<Profile>`
- `updateProfile(userId: string, data: Partial<ProfileInput>): Promise<Profile>`
- `updateLocation(userId: string, city: string, latitude: number, longitude: number): Promise<void>`

## InvitationComponent

- `createInvitation(userId: string, data: InvitationInput): Promise<Invitation>`
- `updateInvitation(invitationId: string, userId: string, data: Partial<InvitationInput>): Promise<Invitation>`
- `changeState(invitationId: string, userId: string, newState: InvitationState): Promise<Invitation>`
- `getAvailableInvitations(userId: string, userLocation: Coordinates): Promise<InvitationCard[]>`
- `getInvitationById(invitationId: string): Promise<InvitationDetail>`
- `cancelInvitation(invitationId: string, userId: string): Promise<Invitation>`

## RequestComponent

- `createRequest(invitationId: string, userId: string): Promise<Request>`
- `getActiveRequestCount(userId: string): Promise<number>`
- `getRequestsForInvitation(invitationId: string, ownerId: string): Promise<Request[]>`
- `getMyRequests(userId: string): Promise<Request[]>`
- `withdrawRequest(requestId: string, userId: string): Promise<void>`

## MatchComponent

- `selectParticipant(invitationId: string, ownerId: string, requestId: string): Promise<void>`
- `respondToSelection(requestId: string, userId: string, accept: boolean): Promise<{ matched: boolean; matchId?: string }>`
- `getMatchDetails(matchId: string, userId: string): Promise<MatchDetail>`
- `getMyMatches(userId: string): Promise<MatchDetail[]>`

## RestaurantComponent

- `getNearbyRestaurants(latitude: number, longitude: number): Promise<Restaurant[]>`
- `getRestaurantById(restaurantId: string): Promise<Restaurant>`

## AdminComponent

- `getDashboardStats(): Promise<{ totalUsers: number; totalInvitations: number; totalMatches: number; scheduledDates: number }>`
- `listUsers(filters?: UserFilters): Promise<User[]>`
- `suspendUser(userId: string, adminId: string): Promise<void>`
- `listInvitations(filters?: InvitationFilters): Promise<Invitation[]>`
- `getReports(): Promise<ReportData>`

## ValidationSchemas (shared)

- `registrationSchema: ZodSchema` — email format, password strength
- `profileSchema: ZodSchema` — profession/hobbies/bio/city field constraints
- `invitationSchema: ZodSchema` — date must be future, valid type enum, restaurant reference required
- `requestLimitInvariant` — documented invariant (not a schema): a user may never have more than 4 active requests simultaneously (enforced in RequestComponent, verified in Functional Design/PBT)
