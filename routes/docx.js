// routes/docx.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { generateDOCX } = require('../services/docxService');
const { getVariableMap } = require('../utils/variableResolver');
const config = require('../config');

const upload = multer({ dest: path.join(__dirname, '../uploads/') });

router.post('/', upload.single('template'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Template file is required' });
    }

    const variableMap = getVariableMap(req.body);
    const timeFrom = req.body.from || 'now-1h';
    const timeTo = req.body.to || 'now';
    const dashboardUid = req.body.dashboardUid || 'jv7bjmb';

    const docxBuffer = await generateDOCX(req.file.path, variableMap, timeFrom, timeTo, dashboardUid);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', 'attachment; filename="report.docx"');
    res.send(docxBuffer);

    // Cleanup uploaded file
    fs.unlinkSync(req.file.path);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;