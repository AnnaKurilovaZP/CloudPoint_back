require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const passport = require('passport');
const cors = require('cors');

// --- Імпорт роутів ---
const globalConfigs = require('./routes/globalConfigs');
const users = require('./routes/user');
const posts = require('./routes/post');
const comments = require('./routes/comments');
const awards = require('./routes/awards');
const tobacco = require('./routes/tobacco');
const uploads = require('./routes/uploads');

const app = express();

// --- CORS без credentials ---
const allowedOrigins = [
  process.env.CLIENT_URL,      // продакшн
  'http://localhost:5173',     // dev
  'http://127.0.0.1:5173',     // dev альтернативний
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || process.env.NODE_ENV === 'development' || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS: ' + origin));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // обробка preflight OPTIONS

// --- Body parser ---
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// --- MongoDB ---
const db = require('./config/keys').mongoURI;
mongoose
    .connect(db)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch((err) => console.error('❌ MongoDB error:', err));

// --- Passport ---
app.use(passport.initialize());
require('./config/passport')(passport);

// --- Роутери ---
app.use('/api/uploads', uploads);
app.use('/api/configs', globalConfigs);
app.use('/api/users', users);
app.use('/api/posts', posts);
app.use('/api/comments', comments);
app.use('/api/awards', awards);
app.use('/api/tobacco', tobacco);

// --- Сервер ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));