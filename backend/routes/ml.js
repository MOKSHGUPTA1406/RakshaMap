const express = require('express');
const router  = express.Router();

const ML_URL = process.env.ML_API_URL || 'http://localhost:5001';

async function mlFetch(path, options = {}) {
  const res = await fetch(`${ML_URL}${path}`, options);
  if (!res.ok) throw new Error(`ML API ${res.status}`);
  return res.json();
}

// GET /api/ml/hotspots
router.get('/hotspots', async (req, res) => {
  try {
    const data = await mlFetch(`/api/hotspots?limit=${req.query.limit || 20}`);
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable', detail: err.message });
  }
});

// GET /api/ml/heatmap
router.get('/heatmap', async (req, res) => {
  try {
    const data = await mlFetch('/api/heatmap');
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable', detail: err.message });
  }
});

// GET /api/ml/district?name=Bangalore
router.get('/district', async (req, res) => {
  try {
    const name = encodeURIComponent(req.query.name || '');
    const data = await mlFetch(`/api/district?name=${name}`);
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable', detail: err.message });
  }
});

// POST /api/ml/predict
router.post('/predict', async (req, res) => {
  try {
    const data = await mlFetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable', detail: err.message });
  }
});

// POST /api/ml/nearby-risk
router.post('/nearby-risk', async (req, res) => {
  try {
    const data = await mlFetch('/api/nearby-risk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable', detail: err.message });
  }
});

// GET /api/ml/stats
router.get('/stats', async (req, res) => {
  try {
    const data = await mlFetch('/api/stats');
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable', detail: err.message });
  }
});

module.exports = router;
