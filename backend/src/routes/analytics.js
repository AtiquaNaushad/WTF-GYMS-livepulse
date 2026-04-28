const router = require("express").Router();
const pool = require("../db/pool");

// GET /api/gyms/:id/analytics
router.get("/gym/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { dateRange = "30d" } = req.query;

    const intervalMap = { "7d": "7 days", "30d": "30 days", "90d": "90 days" };
    const interval = intervalMap[dateRange] || "30 days";

    const [heatmap, revenue, churn, ratio] = await Promise.all([
      // Q4: heatmap from materialized view
      pool.query(
        `SELECT day_of_week, hour_of_day, checkin_count
         FROM gym_hourly_stats WHERE gym_id = $1`, [id]
      ),

      // Q2: revenue by plan type
      pool.query(
        `SELECT plan_type, SUM(amount) AS total
         FROM payments
         WHERE gym_id = $1 AND paid_at >= NOW() - INTERVAL '${interval}'
         GROUP BY plan_type`, [id]
      ),

      // Q3: churn risk — uses partial index
      pool.query(
        `SELECT id, name, last_checkin_at,
           CASE
             WHEN last_checkin_at < NOW() - INTERVAL '60 days' THEN 'critical'
             ELSE 'high'
           END AS risk_level
         FROM members
         WHERE gym_id = $1
           AND status = 'active'
           AND last_checkin_at < NOW() - INTERVAL '45 days'
         ORDER BY last_checkin_at ASC`, [id]
      ),

      // new vs renewal ratio
      pool.query(
        `SELECT payment_type, COUNT(*) AS count
         FROM payments
         WHERE gym_id = $1 AND paid_at >= NOW() - INTERVAL '${interval}'
         GROUP BY payment_type`, [id]
      ),
    ]);

    res.json({
      heatmap: heatmap.rows,
      revenue_by_plan: revenue.rows,
      churn_risk: churn.rows,
      new_vs_renewal: ratio.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// GET /api/analytics/cross-gym — Q5 benchmark
router.get("/cross-gym", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        g.id AS gym_id,
        g.name AS gym_name,
        COALESCE(SUM(p.amount), 0) AS total_revenue,
        RANK() OVER (ORDER BY COALESCE(SUM(p.amount), 0) DESC) AS rank
      FROM gyms g
      LEFT JOIN payments p ON p.gym_id = g.id
        AND p.paid_at >= NOW() - INTERVAL '30 days'
      GROUP BY g.id, g.name
      ORDER BY total_revenue DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch cross-gym analytics" });
  }
});

module.exports = router;