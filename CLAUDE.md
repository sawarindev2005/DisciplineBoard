# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

ระบบจัดอันดับวินัยพนักงาน (employee discipline ranking): admins record absent/leave/late events, scores are deducted from 100, employees see their own score and the top 10. Monorepo: `frontend/` (React + Vite + TypeScript) and `backend/` (Spring Boot 3.5, Java 21, MySQL). The user is a beginner and writes in Thai: keep code simple and readable, with Thai comments, and an all-Thai UI.

## Commands

```powershell
docker compose up --build          # whole system: web :3000, API :8080 (MySQL is internal only)
docker compose down -v             # also wipes the DB volume (resets seed data)

cd frontend ; npm run dev          # Vite on :5173 (needs backend on :8080; VITE_API_URL in frontend/.env)
cd frontend ; npm test             # Vitest, run once
cd frontend ; npx vitest run src/utils/date.test.ts          # one file
cd frontend ; npx vitest run -t "บวก 543"                    # one test by name
cd frontend ; npm run typecheck    # tsc (strict); `npm run build` = tsc && vite build

cd backend ; ./mvnw test           # all backend tests (H2 in memory, no Docker/MySQL needed)
cd backend ; ./mvnw test -Dtest=RankingServiceTest           # one class
cd backend ; ./mvnw test -Dtest=RankingServiceTest#tiesShareRankThenSkip   # one method
```

Ports 3000/8080 are often taken by another local project (`carbooking`); check `docker ps` before `compose up`.

## Architecture

**Scores are computed live, never stored.** `RankingService.rank(year, month)` (`month == null` means yearly) builds scores from raw `attendance_events` and the single `score_rules` row on every call, so editing the deduction rules instantly changes historical scores. Month score = 100 − deductions; year score = average of 12 monthly scores (months with no events count as 100); competition ranking (ties share a rank, then skip: 1,1,3); only `active` employees. Scores are rounded to 2 decimals. All of this logic lives in that one class, so unit-test it with mocked repositories (`RankingServiceTest`).

**The API contract is `backend/README.md`.** The frontend was written against it first and the backend implemented to match. Change both together. Frontend types are in `src/types.ts`, endpoints in `src/api/endpoints.ts`, and the single fetch wrapper in `src/api/client.ts`.

**Auth model.** JWT (stateless) with two roles. `/api/me/**` and `/api/rankings/top10` need EMPLOYEE; every other `/api/**` needs ADMIN (`SecurityConfig`). `JwtAuthFilter` re-checks the employee in the DB, so a deactivated employee's existing token stops working (401). "Deleting" an employee is a soft delete (`active=false`). Employee top-10 responses deliberately omit code/department/counts of other people. New employees get password = employee code with `mustChangePassword=true`; reset-password returns a random temporary password.

**Frontend auth flow.** Token + user are stored in **sessionStorage** (key `discipline_auth`, never localStorage). `client.ts` adds the Bearer header and, on 401, clears the token and calls the handler registered via `setUnauthorizedHandler` (AuthContext), which redirects to login. `ProtectedRoute` is a layout route (`<Outlet/>`) that checks token + role and forces the change-password dialog when `mustChangePassword`. Error messages are Thai, chosen by HTTP status in `client.ts`.

**Dates.** The UI shows พ.ศ. (year + 543, `utils/date.ts`) but all API params and payloads use ค.ศ.

## Gotchas

- Seed data (`DataSeeder`, enabled by `SEED_ENABLED`): admin `admin`/`admin1234`; EMP001–EMP050 with `pass1234` (EMP050 must change password); events only for the last 3 months. Dev-only credentials.
- Schema is owned by Flyway (`db/migration/V1__init.sql`); Hibernate `ddl-auto: none`. Add a new `V2__...sql` for schema changes. Open-in-view is off, so don't return entities with lazy relations from controllers (see `EventController.toDto(e, emp)`).
- Backend tests extend `ApiTestBase` (`@SpringBootTest` + MockMvc + H2 in MySQL mode, `@Transactional` rollback per test) and rely on the seed data. Use a year like 2020 for tests that need a month with no seeded events. Thai query params must go through `.param(...)` in MockMvc or they get double-encoded.
- Frontend tests mock `../api/endpoints` with `vi.mock`, use `renderApp` from `src/test/utils.tsx` (MemoryRouter + AuthProvider), and sessionStorage is cleared after each test. When mocking a rejection, use `mockImplementation(async () => { throw new ApiError(...) })`, not `mockRejectedValue`.
- Frontend uses plain CSS only (no UI library): `src/index.css` and `src/pages/pages.css`. Controls are at least 44px high, icons are inline SVG (no emoji), fonts are IBM Plex Sans Thai. Design reference: `discipline-ui-design/`.
- Vitest is pinned to v2 (with jsdom 25, RTL 16, jest-dom 6) because newer versions conflict with Vite 5 peers.
