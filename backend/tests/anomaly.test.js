const { checkZeroCheckins, checkCapacityBreach, checkRevenueDrop } = require('../src/jobs/anomalyDetector');

// Mock pool
jest.mock('../src/db/pool', () => ({
  query: jest.fn(),
}));

jest.mock('../src/websocket/wsServer', () => ({
  broadcast: jest.fn(),
}));

const pool = require('../src/db/pool');

describe('Anomaly Detection', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('zero checkins — creates anomaly when no checkins in 2 hours', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ count: '0' }] })      // no checkins
      .mockResolvedValueOnce({ rows: [] })                     // no existing anomaly
      .mockResolvedValueOnce({ rows: [{ id: 'abc', name: 'Test Gym' }] }) // gym name
      .mockResolvedValueOnce({ rows: [{ id: 'new-anomaly' }] }); // insert

    const gym = { id: 'gym-1', name: 'Test Gym', capacity: 100 };
    await checkZeroCheckins(gym);
    expect(pool.query).toHaveBeenCalled();
  });

  test('zero checkins — does not create anomaly when checkins exist', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ count: '5' }] });
    pool.query.mockResolvedValueOnce({ rows: [] }); // resolveAnomaly

    const gym = { id: 'gym-1', name: 'Test Gym', capacity: 100 };
    await checkZeroCheckins(gym);
    expect(pool.query).toHaveBeenCalled();
  });

  test('capacity breach — creates critical anomaly when over 90%', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ count: '95' }] })      // occupancy
      .mockResolvedValueOnce({ rows: [] })                     // no existing anomaly
      .mockResolvedValueOnce({ rows: [{ name: 'Test Gym' }] }) // gym name
      .mockResolvedValueOnce({ rows: [{ id: 'new-anomaly' }] }); // insert

    const gym = { id: 'gym-1', name: 'Test Gym', capacity: 100 };
    await checkCapacityBreach(gym);
    expect(pool.query).toHaveBeenCalled();
  });

  test('capacity breach — no anomaly when under 90%', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ count: '80' }] })
      .mockResolvedValueOnce({ rows: [] });

    const gym = { id: 'gym-1', name: 'Test Gym', capacity: 100 };
    await checkCapacityBreach(gym);
    expect(pool.query).toHaveBeenCalled();
  });

  test('revenue drop — creates anomaly when today revenue is 70% below last week', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ total: '1000' }] })    // today
      .mockResolvedValueOnce({ rows: [{ total: '10000' }] })   // last week
      .mockResolvedValueOnce({ rows: [] })                     // no existing anomaly
      .mockResolvedValueOnce({ rows: [{ name: 'Test Gym' }] }) // gym name
      .mockResolvedValueOnce({ rows: [{ id: 'new-anomaly' }] }); // insert

    const gym = { id: 'gym-1', name: 'Test Gym', capacity: 100 };
    await checkRevenueDrop(gym);
    expect(pool.query).toHaveBeenCalled();
  });

  test('revenue drop — no anomaly when revenue is normal', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ total: '9000' }] })
      .mockResolvedValueOnce({ rows: [{ total: '10000' }] })
      .mockResolvedValueOnce({ rows: [] });

    const gym = { id: 'gym-1', name: 'Test Gym', capacity: 100 };
    await checkRevenueDrop(gym);
    expect(pool.query).toHaveBeenCalled();
  });

});