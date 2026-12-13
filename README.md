# Event Ticket Booking System

A full-stack SPA for discovering events, booking tickets, and managing bookings. Admin users can create/update/delete events and add inventory.

## Stack
- Backend: Node.js, Express, MongoDB, Mongoose, JWT, bcrypt
- Frontend: React, Vite, Tailwind CSS
- Backend tests: Jest, Supertest, mongodb-memory-server
- Validation: express-validator

## Prerequisites
- Node.js 20+
- MongoDB running locally or a MongoDB Atlas connection string
- npm

## Run locally

Prerequisites: Node.js 20+, npm, and MongoDB. MongoDB must be running as a persistent database; use a local MongoDB server or a MongoDB Atlas URI. The test suite uses an in-memory replica set, but the application itself does not.

1. Install all workspace dependencies from the project root:

```bash
npm install
```

2. Create `backend/.env` from `backend/.env.example`, then set `MONGO_URI` to your running MongoDB database and replace `JWT_SECRET` with a long random secret. The API defaults to `http://localhost:5000`.

3. Start the frontend and backend from the project root:

```bash
npm run dev
```

The SPA runs at `http://localhost:5173`. During development, Vite proxies `/api` requests to `http://localhost:5000`, avoiding browser CORS issues. To run either workspace separately, use `npm run dev --workspace=event-ticket-booking-api` or `npm run dev --workspace=event-ticket-booking-frontend`.

Create the first admin by registering a user, then promote that user in MongoDB:
```javascript
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```
Public registration always creates a normal user; role escalation is never accepted from the client. In production, set `VITE_API_URL` in `frontend/.env` to your API base URL (including `/api`) or configure your host to proxy `/api`.

To add optional demo events to the configured MongoDB database, run:
```bash
npm run seed:events --workspace=event-ticket-booking-api
```
The command inserts three future events and leaves any existing events with those demo codes unchanged. Search filters the saved events; it does not create database records.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/events` | Public | Upcoming events |
| GET | `/api/events/search` | Public | Search/filter events |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event |
| POST | `/api/events/:id/book` | User | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Add inventory |
| GET | `/api/bookings/me` | User | Current user's bookings |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel booking |

All protected endpoints require `Authorization: Bearer <JWT>`.

### Search parameters
`name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`.

## Business rules and implementation notes
- Event codes have a unique MongoDB index and duplicate-key errors return HTTP 409.
- Ticket counts and added seats must be positive integers.
- Booking checks and inventory decrement run in a MongoDB transaction. Use a replica set (MongoDB Atlas supports this; for local development configure a single-node replica set) for transactions.
- A booking stores the unit price and total at booking time, so later event price changes do not alter historical bookings.
- Cancellation is owner-only, allowed only before the event starts, and restores inventory transactionally. Cancelled bookings cannot be cancelled again.
- Event listing/search only returns events whose start time is in the future.
- Public registration cannot assign the admin role.

## Build and tests

```bash
npm test
npm run build
```

Tests use `mongodb-memory-server` and exercise the API against a temporary replica set so transaction behavior is covered without requiring a separate test database.

## TDD / Git workflow
Use a red-green-refactor sequence:
1. Add a failing test for one behavior.
2. Implement the smallest change that passes.
3. Refactor while keeping tests green.
4. Commit each logical step with a descriptive message.

Suggested commit sequence:
- `test: define registration and login behavior`
- `feat: implement JWT authentication`
- `test: cover event validation and unique event codes`
- `feat: implement event CRUD and search`
- `test: cover booking inventory and cancellation rules`
- `feat: implement transactional booking workflows`
- `feat: build responsive event booking SPA`
- `docs: document setup and AI usage`

## My AI Usage

- **Tool used:** Copilot SDK in VS Code.
- **How it was used:** I used the AI assistant to inspect the existing backend and React app against the requirements, fix a JSX build error, improve event search validation and admin event editing, add a root-level development launcher, update MongoDB dependencies, and run the test suite and production build.
- **Reflection:** AI helped me find integration and validation issues quickly and reduced repetitive setup work. I reviewed the changes and verified them with automated backend tests, a persistent-database booking/cancellation check, and the frontend production build. AI can miss edge cases, so I should understand the booking and authorization flows and continue reviewing dependency advisories before release.

For any AI-assisted commits, include a co-author trailer using the identity required by the course or repository evaluator.
