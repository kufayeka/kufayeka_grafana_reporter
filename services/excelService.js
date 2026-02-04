// services/excelService.js
const ExcelJS = require('exceljs');
const { getDashboard, queryData } = require('./grafanaService');
const { getVariableMap, resolveVariables } = require('../utils/variableResolver');
const config = require('../config');

function findPanelFromElements(dashboard, panelId) {
  const elements = dashboard?.elements || dashboard?.spec?.elements;
  if (!elements) return null;
  const values = Object.values(elements);
  for (const el of values) {
    const spec = el?.spec || el;
    if (spec?.id === panelId) return spec;
  }
  return null;
}

function extractPanelQueries(panel) {
  if (Array.isArray(panel.targets)) {
    return panel.targets.map(t => ({
      refId: t.refId,
      datasourceUid: panel.datasource?.uid,
      rawSql: t.rawSql,
      format: t.format || 'table'
    }));
  }

  const queries = panel?.data?.spec?.queries || [];
  return queries.map(q => {
    const panelQuery = q.spec || q;
    const dataQuery = panelQuery.query?.spec || panelQuery.spec?.query?.spec;
    const datasourceRef = panelQuery.query?.datasource || panelQuery.spec?.query?.datasource;
    return {
      refId: panelQuery.refId,
      datasourceUid: datasourceRef?.uid || datasourceRef?.name,
      rawSql: dataQuery?.rawSql,
      format: dataQuery?.format || 'table'
    };
  }).filter(q => q.rawSql && q.datasourceUid);
}

async function generateExcel(queryParams) {
  console.log('Query params for Excel:', queryParams);
  const dashboardUid = queryParams.dashboardUid || ''; // Default if not provided
  console.log('Dashboard UID:', dashboardUid);
  const dashboard = await getDashboard(dashboardUid);
  console.log('Dashboard fetched:', dashboard.title);

  // Assume panel ID from query or default
  const panelId = queryParams.panelId || 1;
  const panel = Array.isArray(dashboard.panels)
    ? dashboard.panels.find(p => p.id === parseInt(panelId))
    : null;
  const resolvedPanel = panel || findPanelFromElements(dashboard, parseInt(panelId));
  if (!resolvedPanel) {
    throw new Error(`Panel with ID ${panelId} not found`);
  }

  const variableMap = getVariableMap(queryParams);
  console.log('Variable map:', variableMap);
  const panelQueries = extractPanelQueries(resolvedPanel);
  if (panelQueries.length === 0) {
    throw new Error(`No queries found for panel ${panelId}`);
  }
  const queries = panelQueries.map(q => ({
    refId: q.refId || 'A',
    datasource: { uid: q.datasourceUid },
    rawSql: resolveVariables(q.rawSql, variableMap),
    format: q.format || 'table'
  }));
  console.log('Queries:', JSON.stringify(queries, null, 2));

  const timeFrom = queryParams.from || 'now-1h';
  const timeTo = queryParams.to || 'now';
  console.log('Time from:', timeFrom, 'Time to:', timeTo);
  const data = await queryData(queries, timeFrom, timeTo);
  console.log('Data length:', data.length);

  // Format time to user-friendly with offset
  data.forEach(row => {
    if (row.time) {
      const offsetMs = config.TIME_OFFSET_HOURS * 3600000;
      row.time = new Date(row.time + offsetMs).toISOString().replace('T', ' ').slice(0, -1);
    }
  });

  if (data.length === 0) {
    throw new Error('No data to export');
  }

  // Create Excel workbook
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Data');

  // Add headers
  const headers = Object.keys(data[0]);
  worksheet.addRow(headers);

  // Add data rows
  data.forEach(row => {
    worksheet.addRow(Object.values(row));
  });

  // Style headers
  worksheet.getRow(1).font = { bold: true };

  // Auto-fit columns
  worksheet.columns.forEach(column => {
    column.width = 15;
  });

  return workbook;
}

module.exports = { generateExcel };