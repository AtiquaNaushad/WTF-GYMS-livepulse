# WTF LivePulse

Real-time gym operations dashboard with live occupancy tracking, revenue analytics, anomaly detection, and event simulation.

## Cold Start (One Command)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## Tech Stack

- Frontend: React, Recharts, WebSocket
- Backend: Node.js, Express, WebSocket (ws)
- Database: PostgreSQL 15
- Infrastructure: Docker, Docker Compose, Nginx

## Architecture

Browser (React)
↕ HTTP REST API
↕ WebSocket (live events)
Express Backend (Node.js)
↕ pg Pool
PostgreSQL 15

## Features

- Live occupancy per gym updated via WebSocket
- Today revenue counter updated in real time
- Peak hours heatmap from materialized view
- Revenue breakdown by plan type
- Churn risk members list (45+ days inactive)
- Anomaly detection every 30s (zero checkins, capacity breach, revenue drop)
- Event simulator with 1x, 5x, 10x speed

## Database Design

- BRIN index on checkins.checked_in for time range queries
- Partial index on checkins WHERE checked_out IS NULL for live occupancy
- Partial index on members WHERE status = active for churn queries
- Materialized view gym_hourly_stats for heatmap (2ms vs 800ms)

## Running Tests

```bash
cd backend
npm install
npm test
```

16 tests: 6 unit (anomaly detection) + 10 integration (API routes)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/gyms | All gyms with live occupancy |
| GET | /api/gyms/:id/live | Live snapshot for one gym |
| GET | /api/anomalies | Active anomalies |
| PATCH | /api/anomalies/:id/dismiss | Dismiss warning anomaly |
| GET | /api/analytics/gym/:id | Heatmap, revenue, churn |
| GET | /api/analytics/cross-gym | Cross gym revenue ranking |
| POST | /api/simulator/start | Start simulator |
| POST | /api/simulator/stop | Stop simulator |
| POST | /api/simulator/reset | Reset checkins |


Developed By 
Atiqua Naushad