// routes/csv.js
const express = require('express');
const router = express.Router();
const { generateCSV } = require('../services/csvService');

router.get('/', async (req, res) => {
  try {
    const csv = await generateCSV(req.query);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="report.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;