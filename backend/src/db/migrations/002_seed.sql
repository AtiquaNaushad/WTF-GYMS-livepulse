DO $$
BEGIN
  IF (SELECT COUNT(*) FROM gyms) > 0 THEN
    RAISE NOTICE 'Already seeded';
    RETURN;
  END IF;
END $$;

INSERT INTO gyms(name,city,capacity,opens_at,closes_at,status) VALUES
  ('WTF Gyms — Lajpat Nagar','New Delhi',220,'05:30','22:30','active'),
  ('WTF Gyms — Connaught Place','New Delhi',180,'06:00','22:00','active'),
  ('WTF Gyms — Bandra West','Mumbai',300,'05:00','23:00','active'),
  ('WTF Gyms — Powai','Mumbai',250,'05:30','22:30','active'),
  ('WTF Gyms — Indiranagar','Bengaluru',200,'05:30','22:00','active'),
  ('WTF Gyms — Koramangala','Bengaluru',180,'06:00','22:00','active'),
  ('WTF Gyms — Banjara Hills','Hyderabad',160,'06:00','22:00','active'),
  ('WTF Gyms — Sector 18 Noida','Noida',140,'06:00','21:30','active'),
  ('WTF Gyms — Salt Lake','Kolkata',120,'06:00','21:00','active'),
  ('WTF Gyms — Velachery','Chennai',110,'06:00','21:00','active');

INSERT INTO members(gym_id, name, email, plan_type, member_type, status, joined_at, plan_expires_at)
SELECT g.id, 'Member ' || i, 'member' || i || '@gmail.com',
  (ARRAY['monthly','quarterly','annual'])[1 + (i % 3)],
  CASE WHEN i % 5 = 0 THEN 'renewal' ELSE 'new' END,
  'active',
  NOW() - (random() * INTERVAL '60 days'),
  NOW() + (random() * INTERVAL '60 days')
FROM gyms g CROSS JOIN generate_series(1, 50) AS i;

INSERT INTO checkins(member_id, gym_id, checked_in)
SELECT m.id, m.gym_id, NOW() - (random() * INTERVAL '2 hours')
FROM members m ORDER BY random() LIMIT 100;

INSERT INTO payments(member_id, gym_id, amount, plan_type, payment_type, paid_at)
SELECT m.id, m.gym_id,
  CASE m.plan_type WHEN 'monthly' THEN 1499 WHEN 'quarterly' THEN 3999 ELSE 11999 END,
  m.plan_type, 'new', NOW() - (random() * INTERVAL '30 days')
FROM members m;

REFRESH MATERIALIZED VIEW gym_hourly_stats;