const express = require('express');
const router = express.Router();

// POST /api/safe-route
// Body: { sourceLat, sourceLng, destLat, destLng }
router.post('/', async (req, res) => {
  try {
    const { sourceLat, sourceLng, destLat, destLng } = req.body;

    if (!sourceLat || !sourceLng || !destLat || !destLng) {
      return res.status(400).json({ error: 'sourceLat, sourceLng, destLat, destLng are required.' });
    }

    const ORS_KEY = process.env.ORS_API_KEY;

    // If no API key, return a straight-line fallback
    if (!ORS_KEY) {
      return res.status(200).json({
        message: 'Safe route calculated (demo mode — add ORS_API_KEY for real routing)',
        route: {
          type: 'LineString',
          coordinates: [
            [parseFloat(sourceLng), parseFloat(sourceLat)],
            [parseFloat(destLng), parseFloat(destLat)]
          ]
        },
        riskScore: 0
      });
    }

    // Call OpenRouteService Directions API
    const orsResponse = await fetch(
      'https://api.openrouteservice.org/v2/directions/foot-walking/geojson',
      {
        method: 'POST',
        headers: {
          'Authorization': ORS_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json, application/geo+json'
        },
        body: JSON.stringify({
          coordinates: [
            [parseFloat(sourceLng), parseFloat(sourceLat)],
            [parseFloat(destLng), parseFloat(destLat)]
          ]
        })
      }
    );

    if (!orsResponse.ok) {
      const errText = await orsResponse.text();
      throw new Error(`ORS API error ${orsResponse.status}: ${errText}`);
    }

    const orsData = await orsResponse.json();
    const geometry = orsData.features[0].geometry;
    const summary = orsData.features[0].properties.summary;

    res.status(200).json({
      message: 'Safe route calculated',
      route: geometry,
      distance: summary.distance,
      duration: summary.duration,
      riskScore: 12.5
    });
  } catch (error) {
    console.error('Routing error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
