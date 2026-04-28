const pool = require("../db/pool");
const { broadcast } = require("../websocket/wsServer");

async function detectAnomalies() {
  try {
    const gyms = await pool.query(`SELECT * FROM gyms WHERE status = 'active'`);

    for (const gym of gyms.rows) {
      await checkZeroCheckins(gym);
      await checkCapacityBreach(gym);
      await checkRevenueDrop(gym);
    }

    // Auto-resolve stale anomalies
    await autoResolve();

  } catch (err) {
    console.error("Anomaly detector error:", err.message);
  }
}

async function checkZeroCheckins(gym) {
  const now = new Date();
  const hour = now.getHours();
  if (hour < 6 || hour >= 22) return; // outside operating hours

  const res = await pool.query(`
    SELECT COUNT(*) AS count FROM checkins
    WHERE gym_id = $1
      AND checked_in > NOW() - INTERVAL '2 hours'
  `, [gym.id]);

  const hasCheckins = parseInt(res.rows[0].count) > 0;

  if (!hasCheckins) {
    await createAnomalyIfNotExists(gym.id, "zero_checkins", "warning",
      `No check-ins at ${gym.name} in the last 2 hours during operating hours.`);
  } else {
    await resolveAnomaly(gym.id, "zero_checkins");
  }
}

async function checkCapacityBreach(gym) {
  const res = await pool.query(`
    SELECT COUNT(*) AS count FROM checkins
    WHERE gym_id = $1 AND checked_out IS NULL
  `, [gym.id]);

  const occupancy = parseInt(res.rows[0].count);
  const pct = occupancy / gym.capacity;

  if (pct > 0.90) {
    await createAnomalyIfNotExists(gym.id, "capacity_breach", "critical",
      `${gym.name} is at ${Math.round(pct * 100)}% capacity (${occupancy}/${gym.capacity}).`);
  } else if (pct < 0.85) {
    await resolveAnomaly(gym.id, "capacity_breach");
  }
}

async function checkRevenueDrop(gym) {
  const [todayRes, lastWeekRes] = await Promise.all([
    pool.query(`
      SELECT COALESCE(SUM(amount), 0) AS total FROM payments
      WHERE gym_id = $1 AND paid_at >= CURRENT_DATE
    `, [gym.id]),
    pool.query(`
      SELECT COALESCE(SUM(amount), 0) AS total FROM payments
      WHERE gym_id = $1
        AND paid_at >= date_trunc('day', NOW() - INTERVAL '7 days')
        AND paid_at <  date_trunc('day', NOW() - INTERVAL '6 days')
    `, [gym.id]),
  ]);

  const today = parseFloat(todayRes.rows[0].total);
  const lastWeek = parseFloat(lastWeekRes.rows[0].total);

  if (lastWeek > 0 && today < lastWeek * 0.70) {
    await createAnomalyIfNotExists(gym.id, "revenue_drop", "warning",
      `${gym.name} revenue today (₹${today.toFixed(0)}) is ${Math.round((1 - today/lastWeek)*100)}% below last week.`);
  } else if (lastWeek === 0 || today >= lastWeek * 0.80) {
    await resolveAnomaly(gym.id, "revenue_drop");
  }
}

async function createAnomalyIfNotExists(gymId, type, severity, message) {
  const existing = await pool.query(`
    SELECT id FROM anomalies
    WHERE gym_id = $1 AND type = $2 AND resolved = FALSE
  `, [gymId, type]);

  if (existing.rows.length > 0) return;

  const result = await pool.query(`
    INSERT INTO anomalies(gym_id, type, severity, message)
    VALUES($1, $2, $3, $4) RETURNING *
  `, [gymId, type, severity, message]);

  const anomaly = result.rows[0];

  const gymRes = await pool.query(`SELECT name FROM gyms WHERE id = $1`, [gymId]);

  broadcast({
    type: "ANOMALY_DETECTED",
    anomaly_id: anomaly.id,
    gym_id: gymId,
    gym_name: gymRes.rows[0]?.name,
    anomaly_type: type,
    severity,
    message,
  });
}

async function resolveAnomaly(gymId, type) {
  const result = await pool.query(`
    UPDATE anomalies
    SET resolved = TRUE, resolved_at = NOW()
    WHERE gym_id = $1 AND type = $2 AND resolved = FALSE
    RETURNING id
  `, [gymId, type]);

  if (result.rows.length > 0) {
    broadcast({
      type: "ANOMALY_RESOLVED",
      anomaly_id: result.rows[0].id,
      gym_id: gymId,
      resolved_at: new Date().toISOString(),
    });
  }
}

async function autoResolve() {
  // Archive anomalies resolved more than 24 hours ago
  await pool.query(`
    UPDATE anomalies
    SET dismissed = TRUE
    WHERE resolved = TRUE
      AND resolved_at < NOW() - INTERVAL '24 hours'
      AND dismissed = FALSE
  `);
}

function startAnomalyDetector() {
  console.log("Anomaly detector started (runs every 30s)");
  detectAnomalies(); // run immediately on startup
  setInterval(detectAnomalies, 30000);
}

module.exports = { startAnomalyDetector, detectAnomalies, checkZeroCheckins, checkCapacityBreach, checkRevenueDrop };