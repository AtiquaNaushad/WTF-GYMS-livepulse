const pool = require("../db/pool");
const { broadcast } = require("../websocket/wsServer");

let simulatorInterval = null;
let currentSpeed = 1;
let isRunning = false;

const BASE_INTERVAL_MS = 2000;

async function runSimulatorTick() {
  try {
    const action = Math.random() < 0.6 ? "checkin" : "checkout";

    if (action === "checkin") {
      // Pick a random active member who is not currently checked in
      const memberRes = await pool.query(`
        SELECT m.id, m.name, m.gym_id, g.name AS gym_name, g.capacity
        FROM members m
        JOIN gyms g ON g.id = m.gym_id
        WHERE m.status = 'active'
          AND m.id NOT IN (
            SELECT member_id FROM checkins WHERE checked_out IS NULL
          )
        ORDER BY random()
        LIMIT 1
      `);

      if (!memberRes.rows.length) return;
      const member = memberRes.rows[0];

      await pool.query(
        `INSERT INTO checkins(member_id, gym_id, checked_in)
         VALUES($1, $2, NOW())`,
        [member.id, member.gym_id]
      );

      // Update last_checkin_at
      await pool.query(
        `UPDATE members SET last_checkin_at = NOW() WHERE id = $1`,
        [member.id]
      );

      // Get updated occupancy
      const occRes = await pool.query(
        `SELECT COUNT(*) AS count FROM checkins
         WHERE gym_id = $1 AND checked_out IS NULL`,
        [member.gym_id]
      );

      const currentOccupancy = parseInt(occRes.rows[0].count);
      const capacityPct = Math.round((currentOccupancy / member.capacity) * 100);

      broadcast({
        type: "CHECKIN_EVENT",
        gym_id: member.gym_id,
        gym_name: member.gym_name,
        member_name: member.name,
        timestamp: new Date().toISOString(),
        current_occupancy: currentOccupancy,
        capacity_pct: capacityPct,
      });

    } else {
      // Pick someone currently checked in to check out
      const checkinRes = await pool.query(`
        SELECT c.id, c.gym_id, m.name AS member_name,
               g.name AS gym_name, g.capacity
        FROM checkins c
        JOIN members m ON m.id = c.member_id
        JOIN gyms g ON g.id = c.gym_id
        WHERE c.checked_out IS NULL
        ORDER BY random()
        LIMIT 1
      `);

      if (!checkinRes.rows.length) return;
      const checkin = checkinRes.rows[0];

      await pool.query(
        `UPDATE checkins SET checked_out = NOW() WHERE id = $1`,
        [checkin.id]
      );

      const occRes = await pool.query(
        `SELECT COUNT(*) AS count FROM checkins
         WHERE gym_id = $1 AND checked_out IS NULL`,
        [checkin.gym_id]
      );

      const currentOccupancy = parseInt(occRes.rows[0].count);
      const capacityPct = Math.round((currentOccupancy / checkin.capacity) * 100);

      broadcast({
        type: "CHECKOUT_EVENT",
        gym_id: checkin.gym_id,
        gym_name: checkin.gym_name,
        member_name: checkin.member_name,
        timestamp: new Date().toISOString(),
        current_occupancy: currentOccupancy,
        capacity_pct: capacityPct,
      });
    }

    // Occasionally generate a payment event
    if (Math.random() < 0.15) {
      const payRes = await pool.query(`
        SELECT m.id, m.name, m.gym_id, m.plan_type, g.name AS gym_name
        FROM members m
        JOIN gyms g ON g.id = m.gym_id
        WHERE m.status = 'active'
        ORDER BY random() LIMIT 1
      `);

      if (payRes.rows.length) {
        const member = payRes.rows[0];
        const amounts = { monthly: 1499, quarterly: 3999, annual: 11999 };
        const amount = amounts[member.plan_type] || 1499;

        await pool.query(
          `INSERT INTO payments(member_id, gym_id, amount, plan_type, payment_type, paid_at)
           VALUES($1, $2, $3, $4, 'renewal', NOW())`,
          [member.id, member.gym_id, amount, member.plan_type]
        );

        const todayRes = await pool.query(
          `SELECT COALESCE(SUM(amount),0) AS total FROM payments
           WHERE gym_id = $1 AND paid_at >= CURRENT_DATE`,
          [member.gym_id]
        );

        broadcast({
          type: "PAYMENT_EVENT",
          gym_id: member.gym_id,
          gym_name: member.gym_name,
          member_name: member.name,
          amount,
          plan_type: member.plan_type,
          today_total: parseFloat(todayRes.rows[0].total),
          timestamp: new Date().toISOString(),
        });
      }
    }

  } catch (err) {
    console.error("Simulator tick error:", err.message);
  }
}

function startSimulator(speed = 1) {
  if (simulatorInterval) clearInterval(simulatorInterval);
  currentSpeed = speed;
  isRunning = true;
  const interval = Math.floor(BASE_INTERVAL_MS / speed);
  simulatorInterval = setInterval(runSimulatorTick, interval);
  console.log(`Simulator started at ${speed}x speed`);
}

function stopSimulator() {
  if (simulatorInterval) clearInterval(simulatorInterval);
  simulatorInterval = null;
  isRunning = false;
  console.log("Simulator stopped");
}

async function resetSimulator() {
  stopSimulator();
  await pool.query(`UPDATE checkins SET checked_out = NOW() WHERE checked_out IS NULL`);
  console.log("Simulator reset");
}

function getStatus() {
  return { isRunning, speed: currentSpeed };
}

module.exports = { startSimulator, stopSimulator, resetSimulator, getStatus };