require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();

// ---- CORS (must be first) ----
const allowedOrigins = [
  'https://mern-portfolio-frontend-uec9.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

app.use(express.json());

// ---- Database (cached so it works on Vercel serverless) ----
let isConnected = false;
async function connectDB() {
  if (isConnected || mongoose.connection.readyState === 1) return;
  await mongoose.connect(process.env.MONGO_URI);
  isConnected = true;
  console.log('MongoDB connected');
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('DB connection error:', err);
    res.status(500).json({ success: false, message: 'Database connection failed.' });
  }
});

// ---- Routes ----
app.get('/', (req, res) => res.json({ success: true, message: 'API is running' }));
app.use('/api', require('./routes/contact')); // change to your routes file name if different

// ---- Local development only ----
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

// ---- Required for Vercel ----
module.exports = app;