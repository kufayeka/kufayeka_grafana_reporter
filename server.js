// server.js
const express = require('express');
const cors = require('cors');
const csvRouter = require('./routes/csv');
const docxRouter = require('./routes/docx');
const excelRouter = require('./routes/excel');
const config = require('./config');

const app = express();

// Whitelist origins from environment variable (comma-separated)
const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:3000'];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/csv', csvRouter);
app.use('/docx', docxRouter);
app.use('/excel', excelRouter);

app.listen(config.PORT, () => {
  console.log(`Kufayeka Grafana Reporter running on port ${config.PORT}`);
});