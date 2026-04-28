const router = require("express").Router();
const { startSimulator, stopSimulator, resetSimulator, getStatus } = require("../services/simulatorService");

router.post("/start", (req, res) => {
  const speed = req.body.speed || 1;
  if (![1, 5, 10].includes(Number(speed))) {
    return res.status(400).json({ error: "Speed must be 1, 5, or 10" });
  }
  startSimulator(speed);
  res.json({ status: "running", speed });
});

router.post("/stop", (req, res) => {
  stopSimulator();
  res.json({ status: "paused" });
});

router.post("/reset", async (req, res) => {
  await resetSimulator();
  res.json({ status: "reset" });
});

router.get("/status", (req, res) => {
  res.json(getStatus());
});

module.exports = router;