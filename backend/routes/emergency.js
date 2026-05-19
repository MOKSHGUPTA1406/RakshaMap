const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');

// POST /api/emergency
router.post('/', async (req, res) => {
  try {
    const { userId, longitude, latitude } = req.body;
    
    const alert = new Alert({
      userId,
      location: {
        type: 'Point',
        coordinates: [longitude, latitude]
      }
    });
    
    await alert.save();
    
    // In a real application, here we would:
    // 1. Send SMS via Twilio to emergency contacts
    // 2. Trigger Firebase Cloud Messaging notifications to nearby users or authorities
    
    res.status(201).json({ message: 'Emergency alert triggered successfully', alert });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
