// services/docxService.js
const fs = require('fs');
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const ImageModule = require('docxtemplater-image-module-free');
const xml2js = require('xml2js');
const { renderPanel } = require('./grafanaService');
const config = require('../config');

function buildVariableQueryString(variableMap) {
  return Object.entries(variableMap).map(([name, value]) => `&var-${name}=${encodeURIComponent(value)}`).join('');
}

async function extractPlaceholders(zip) {
  const xml = zip.file('word/document.xml').asText();
  const parser = new xml2js.Parser();
  const parsed = await parser.parseStringPromise(xml);

  const paragraphs = parsed['w:document']['w:body'][0]['w:p'];
  const results = [];

  for (const p of paragraphs) {
    if (!p['w:r']) continue;

    let full = '';
    for (const r of p['w:r']) {
      if (r['w:t']) {
        const val = typeof r['w:t'][0] === 'string'
          ? r['w:t'][0]
          : r['w:t'][0]['_'];
        full += val;
      }
    }

    const re = /\{\%IMG_(\d+)_(\d+)_(\d+)\}/g;
    let match;
    while ((match = re.exec(full)) !== null) {
      results.push({
        raw: match[0],
        id: parseInt(match[1]),
        w: parseInt(match[2]),
        h: parseInt(match[3]),
      });
    }
  }

  return results;
}

async function generateDOCX(templatePath, variableMap, timeFrom, timeTo, dashboardUid) {
  const content = fs.readFileSync(templatePath);
  const zip = new PizZip(content);

  const placeholders = await extractPlaceholders(zip);

  const images = {};
  for (const p of placeholders) {
    const key = `${p.id}_${p.w}_${p.h}`;
    if (!images[key]) {
      const variableQuery = buildVariableQueryString(variableMap);
      images[key] = await renderPanel(p.id, p.w, p.h, variableQuery, timeFrom, timeTo, dashboardUid);
    }
  }

  const imageOpts = {
    getImage(tagValue) {
      const [id, w, h] = tagValue.split(',').map(Number);
      return images[`${id}_${w}_${h}`];
    },
    getSize(img, tagValue) {
      const [, w, h] = tagValue.split(',').map(Number);
      return [w, h];
    },
  };

  const imageModule = new ImageModule(imageOpts);
  const doc = new Docxtemplater(zip, { modules: [imageModule] });

  const context = {};
  let xml = zip.file('word/document.xml').asText();

  for (const p of placeholders) {
    const key = `IMG_${p.id}_${p.w}_${p.h}`;
    context[key] = `${p.id},${p.w},${p.h}`;
    xml = xml.replace(p.raw, `{${key}}`);
  }

  zip.file('word/document.xml', xml);
  doc.render(context);

  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
}

module.exports = { generateDOCX };