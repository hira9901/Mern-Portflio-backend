const router = require('express').Router();
const mongoose = require('mongoose');
const Message = require('../models/Message');

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

function handleError(err, res) {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: 'Please check your details and try again.' });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
}

// GET /api/health -> check that the database is connected
router.get('/health', (req, res) => {
  res.json({ success: true, db: mongoose.connection.readyState === 1 ? 'connected' : 'not connected' });
});

// POST /api/contact -> saves a contact message in the "messages" collection
router.post('/contact', async (req, res) => {
  try {
    const name = clean(req.body?.name).slice(0, 100);
    const email = clean(req.body?.email).toLowerCase().slice(0, 150);
    const message = clean(req.body?.message).slice(0, 2000);

    if (!name || !message || !emailRe.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter your name, a valid email and a message.' });
    }

    await Message.create({ name, email, message });
    res.status(201).json({ success: true, message: 'Thanks! Your message was sent.' });
  } catch (err) {
    handleError(err, res);
  }
});

module.exports = router;