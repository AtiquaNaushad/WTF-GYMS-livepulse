const request = require('supertest');

jest.mock('../src/db/pool', () => ({
  query: jest.fn(),
  on: jest.fn(),
}));

jest.mock('../src/websocket/wsServer', () => ({
  initWebSocket: jest.fn(),
  broadcast: jest.fn(),
}));

jest.mock('../src/jobs/anomalyDetector', () => ({
  startAnomalyDetector: jest.fn(),
}));

jest.mock('../src/jobs/simulator', () => ({
  startSimulator: jest.fn(),
  stopSimulator: jest.fn(),
  resetSimulator: jest.fn(),
}));

jest.mock('../src/services/simulatorService', () => ({
  startSimulator: jest.fn(),
  stopSimulator: jest.fn(),
  resetSimulator: jest.fn(),
  getStatus: jest.fn().mockReturnValue({ isRunning: false, speed: 1 }),
}));

const pool = require('../src/db/pool');
const { app } = require('../src/app');

describe('GET /api/gyms', () => {
  test('returns list of gyms', async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 'abc', name: 'Test Gym', city: 'Delhi', capacity: 100, status: 'active', current_occupancy: 10, today_revenue: 5000 }]
    });
    const res = await request(app).get('/api/gyms');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('returns 500 on db error', async () => {
    pool.query.mockRejectedValueOnce(new Error('DB error'));
    const res = await request(app).get('/api/gyms');
    expect(res.status).toBe(500);
  });
});

describe('GET /api/gyms/:id/live', () => {
  test('returns 404 for unknown gym', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ count: '0' }] })
      .mockResolvedValueOnce({ rows: [{ total: '0' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const res = await request(app).get('/api/gyms/nonexistent/live');
    expect(res.status).toBe(404);
  });

  test('returns live data for valid gym', async () => {
    const gym = { id: 'abc', name: 'Test Gym', capacity: 100 };
    pool.query
      .mockResolvedValueOnce({ rows: [gym] })
      .mockResolvedValueOnce({ rows: [{ count: '10' }] })
      .mockResolvedValueOnce({ rows: [{ total: '5000' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const res = await request(app).get('/api/gyms/abc/live');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('current_occupancy');
  });
});

describe('GET /api/anomalies', () => {
  test('returns anomalies list', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app).get('/api/anomalies');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('PATCH /api/anomalies/:id/dismiss', () => {
  test('returns 404 for unknown anomaly', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app).patch('/api/anomalies/nonexistent/dismiss');
    expect(res.status).toBe(404);
  });

  test('returns 403 for critical anomaly', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 'abc', severity: 'critical' }] });
    const res = await request(app).patch('/api/anomalies/abc/dismiss');
    expect(res.status).toBe(403);
  });
});

describe('POST /api/simulator/start', () => {
  test('starts simulator with valid speed', async () => {
    const res = await request(app).post('/api/simulator/start').send({ speed: 1 });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('running');
  });

  test('rejects invalid speed', async () => {
    const res = await request(app).post('/api/simulator/start').send({ speed: 99 });
    expect(res.status).toBe(400);
  });
});

describe('GET /health', () => {
  test('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});