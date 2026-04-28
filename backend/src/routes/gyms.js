const router = require("express").Router();
const pool = require("../db/pool");

// GET /api/gyms — all gyms with live occupancy + today revenue
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        g.id, g.name, g.city, g.capacity, g.status,
        COUNT(c.id) FILTER (WHERE c.checked_out IS NULL) AS current_occupancy,
        COALESCE(SUM(p.amount) FILTER (WHERE p.paid_at >= CURRENT_DATE), 0) AS today_revenue
      FROM gyms g
      LEFT JOIN checkins c ON c.gym_id = g.id
      LEFT JOIN payments p ON p.gym_id = g.id
      GROUP BY g.id
      ORDER BY g.name
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch gyms" });
  }
});

// GET /api/gyms/:id/live — full live snapshot for one gym
router.get("/:id/live", async (req, res) => {
  try {
    const { id } = req.params;

    const [gymRes, occupancyRes, revenueRes, anomalyRes, feedRes] = await Promise.all([
      pool.query(`SELECT * FROM gyms WHERE id = $1`, [id]),

      // Q1 benchmark query
      pool.query(
        `SELECT COUNT(*) AS count FROM checkins
         WHERE gym_id = $1 AND checked_out IS NULL`, [id]
      ),

      // Q2 benchmark query
      pool.query(
        `SELECT COALESCE(SUM(amount), 0) AS total FROM payments
         WHERE gym_id = $1 AND paid_at >= CURRENT_DATE`, [id]
      ),

      pool.query(
        `SELECT * FROM anomalies
         WHERE gym_id = $1 AND resolved = FALSE
         ORDER BY detected_at DESC`, [id]
      ),

      // Last 20 events for activity feed
      pool.query(
        `SELECT c.id, m.name AS member_name, g.name AS gym_name,
                c.checked_in, c.checked_out
         FROM checkins c
         JOIN members m ON m.id = c.member_id
         JOIN gyms g ON g.id = c.gym_id
         WHERE c.gym_id = $1
         ORDER BY c.checked_in DESC
         LIMIT 20`, [id]
      ),
    ]);

    if (!gymRes.rows.length) {
      return res.status(404).json({ error: "Gym not found" });
    }

    const gym = gymRes.rows[0];
    const currentOccupancy = parseInt(occupancyRes.rows[0].count);

    res.json({
      gym,
      current_occupancy: currentOccupancy,
      capacity_pct: Math.round((currentOccupancy / gym.capacity) * 100),
      today_revenue: parseFloat(revenueRes.rows[0].total),
      active_anomalies: anomalyRes.rows,
      recent_events: feedRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch live data" });
  }
});

module.exports = router;