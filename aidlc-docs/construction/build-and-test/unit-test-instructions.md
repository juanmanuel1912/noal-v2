# Unit Test Execution

All unit tests (example-based and property-based) live in the backend package — the mobile app and admin panel have no automated test harness in this MVP (verified instead via `tsc --noEmit` and manual/E2E walkthroughs during each unit's code generation, per the deviations noted in `aidlc-docs/audit.md`).

## Run Unit Tests

### 1. Execute All Backend Unit Tests
```bash
cd backend
npm test
```

### 2. Review Test Results
- **Expected**: 6 test suites, 78 tests, 0 failures
- **Breakdown by unit**:
  - Unit 1 (Auth): `auth.service.spec.ts` (8 example-based) + `auth.pbt.spec.ts` (3 property-based — JWT round-trip, email uniqueness, default role) = 11
  - Unit 2 (Profile): `profile.service.spec.ts` (10, incl. PBT for the 18+ age invariant)
  - Unit 3 (Invitations + Restaurants): `invitation.service.spec.ts` (28, incl. PBT for the 4-request cap and Finalizada-reachability invariants)
  - Unit 4 (Match): `match.service.spec.ts` (12, incl. PBT for the Match-only-via-accept invariant)
  - Unit 5 (Admin): `admin.service.spec.ts` (9) + 2 cases added to Unit 1/3's existing spec files (suspended login rejection, suspended-creator feed exclusion)
- **Test Coverage**: not measured with a coverage tool in this MVP (no coverage threshold was part of the requirements)
- **Test Report Location**: console output only (no HTML/JSON report configured)

### 3. Fix Failing Tests
If tests fail:
1. Review the Jest failure output (it prints the failing assertion and, for property-based tests via `fast-check`, the shrunk minimal failing input and seed)
2. Cross-reference the failing business rule ID (BR-AUTH-*, BR-PROF-*, BR-INV-*, BR-MATCH-*, BR-ADMIN-*) against its source doc under `aidlc-docs/construction/{unit}/functional-design/business-rules.md`
3. Fix the implementation (not the test, unless the test itself is wrong relative to the documented rule)
4. Re-run `npm test` until green

## Mobile App and Admin Panel — Static Verification (in place of a test suite)

```bash
npx tsc --noEmit                 # root, mobile app
cd admin && npm run build         # includes a TypeScript check as part of `next build`
```
Both must complete with zero errors.
