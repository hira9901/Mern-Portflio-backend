require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();

// Allow only your frontend(s). If CLIENT_URL is empty, all origins are allowed.
const origins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json({ limit: '50kb' }));

// Cached MongoDB connection (needed so it works on Vercel serverless)
const cache = global._mongoCache || (global._mongoCache = { conn: null, promise: null });
async function connectDB() {
  if (cache.conn) return cache.conn;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in environment variables');
  if (!cache.promise) {
    cache.promise = mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}

app.get('/', (req, res) => res.json({ success: true, message: 'Portfolio API is running' }));

app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('DB error:', err.message);
    res.status(500).json({ success: false, message: 'Database connection failed' });
  }
});

app.use('/api', require('./routes'));

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

module.exports = app;

// Run a normal server locally. On Vercel the exported app is used instead.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
}
