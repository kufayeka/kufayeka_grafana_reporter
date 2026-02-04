// routes/excel.js
const express = require('express');
const router = express.Router();
const { generateExcel } = require('../services/excelService');

router.get('/', async (req, res) => {
  try {
    const workbook = await generateExcel(req.query);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="report.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;