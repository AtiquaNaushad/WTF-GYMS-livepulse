# WTF LivePulse

Real-time gym operations dashboard with live occupancy tracking, revenue analytics, anomaly detection, and event simulation.

## Tech Stack
- **Frontend:** React, Recharts, WebSocket
- **Backend:** Node.js, Express, WebSocket (ws)
- **Database:** PostgreSQL 15
- **Infrastructure:** Docker, Docker Compose, Nginx

## Cold Start (One Command)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Database: localhost:5432

## Architecture
Browser (React)
↕ HTTP (REST API)
↕ WebSocket (live events)
Express Backend (Node.js)
↕ pg Pool
PostgreSQL 15
- gyms, members, checkins, payments, anomalies
- Materialized view: gym_hourly_stats (heatmap)
- BRIN index on checkins.checked_in
- Partial indexes for live occupancy + churn risk

## Key Features

**Live Dashboard**
- Real-time occupancy per gym with capacity % bar
- Today's revenue counter updated via WebSocket
- Live activity feed (check-ins, check-outs, payments)

**Analytics**
- Peak hours heatmap (materialized view, 7-day window)
- Revenue breakdown by plan type (bar chart)
- New vs renewal ratio (pie chart)
- Churn risk members list (45+ days inactive)

**Anomaly Detection** (runs every 30s)
- Zero check-ins during operating hours → warning
- Occupancy > 90% capacity → critical
- Revenue drop > 30% vs same day last week → warning
- Auto-resolves when condition clears
- Critical anomalies cannot be dismissed

**Simulator**
- Generates realistic check-in/check-out/payment events
- 3 speed modes: 1x, 5x, 10x
- WebSocket broadcasts every event to all clients

## Database Design Decisions

**BRIN index on checkins.checked_in** — checkins are naturally time-ordered so BRIN gives 95% size reduction vs BTree with similar scan performance for range queries.

**Partial index on checkins(gym_id) WHERE checked_out IS NULL** — live occupancy query only needs current members. This index is tiny and extremely fast.

**Partial index on members(last_checkin_at) WHERE status = 'active'** — churn risk query only scans active members, ignoring the ~15% inactive records.

**Materialized view gym_hourly_stats** — heatmap aggregates 270k rows. Pre-computing day/hour buckets reduces query time from ~800ms to ~2ms.

## Running Tests

```bash
cd backend
npm test
```

16 tests: 6 unit (anomaly detection logic) + 10 integration (API routes)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/gyms | All gyms with live occupancy |
| GET | /api/gyms/:id/live | Full live snapshot for one gym |
| GET | /api/anomalies | Active anomalies |
| PATCH | /api/anomalies/:id/dismiss | Dismiss warning anomaly |
| GET | /api/analytics/gym/:id | Heatmap, revenue, churn data |
| GET | /api/analytics/cross-gym | Cross-gym revenue ranking |
| POST | /api/simulator/start | Start event simulator |
| POST | /api/simulator/stop | Stop simulator |
| POST | /api/simulator/reset | Reset all open checkins |