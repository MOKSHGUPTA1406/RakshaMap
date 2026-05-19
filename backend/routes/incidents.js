const express = require('express');
const router = express.Router();
const Incident = require('../models/Incident');

router.post('/', async (req, res) => {
  try {
    const { type, description, longitude, latitude, reportedBy } = req.body;
    const incident = new Incident({
      type,
      description,
      location: {
        type: 'Point',
        coordinates: [longitude, latitude]
      },
      reportedBy
    });
    await incident.save();
    res.status(201).json({ message: 'Incident reported successfully', incident });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/incidents
router.get('/', async (req, res) => {
  try {
    const { lat, lng, radius } = req.query; // radius in meters
    if (lat && lng && radius) {
      const incidents = await Incident.find({
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [parseFloat(lng), parseFloat(lat)]
            },
            $maxDistance: parseInt(radius)
          }
        }
      });
      return res.status(200).json(incidents);
    }
    const incidents = await Incident.find();
    res.status(200).json(incidents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
