# Unit 5: Admin Panel — Domain Entities

## User (new field this unit adds)

| Field | Type | Notes |
|---|---|---|
| `suspended` | Boolean, default `false` | New column — requires a migration |

`role` (`USER`/`ADMIN`) already exists from Unit 1.

## Value Objects

- **AdminStats**: `{ totalUsers, totalInvitations, totalMatches, scheduledDates }`
- **AdminUserSummary**: `{ id, name, email, city, role, suspended, createdAt }`
- **AdminInvitationSummary**: `{ id, creatorName, restaurantName, date, state }`
- **ReportEntry**: `{ userId, name, email, suspended: true }` (only suspended users appear, per BR-ADMIN-09)

## No New Relationships

`suspended` is a flag on the existing `User` table — no new tables, no new foreign keys.