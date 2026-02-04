// services/grafanaService.js
const axios = require('axios');
const config = require('../config');

function normalizeDashboardPayload(payload) {
  if (!payload) return null;
  if (payload.dashboard && payload.dashboard.panels) return payload.dashboard;
  if (payload.spec?.dashboard?.panels) return payload.spec.dashboard;
  if (payload.spec?.panels) return payload.spec;
  if (payload.spec?.elements) return payload.spec;
  if (payload.elements) return payload;
  if (payload.panels) return payload;
  return payload.dashboard || payload.spec || payload;
}

async function getDashboard(dashUid) {
  const url = `${config.GRAFANA_URL}/api/dashboards/uid/${dashUid}`;
  console.log('Fetching dashboard from:', url);
  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${config.API_KEY}`,
        Accept: 'application/json'
      }
    });
    console.log('Dashboard response status:', response.status);
    const normalized = normalizeDashboardPayload(response.data);
    return normalized;
  } catch (error) {
    const status = error.response?.status;
    const data = error.response?.data;
    console.error('Dashboard request failed:', status, data || error.message);
    if (status === 406) {
      const ns = config.GRAFANA_DASHBOARD_NAMESPACE || 'default';
      const newUrl = `${config.GRAFANA_URL}/apis/dashboard.grafana.app/v2beta1/namespaces/${ns}/dashboards/${dashUid}`;
      console.log('Retrying dashboard fetch via new API:', newUrl);
      try {
        const retry = await axios.get(newUrl, {
          headers: {
            Authorization: `Bearer ${config.API_KEY}`,
            Accept: 'application/json'
          }
        });
        console.log('New dashboard API response status:', retry.status);
        const normalized = normalizeDashboardPayload(retry.data);
        return normalized;
      } catch (retryError) {
        const retryStatus = retryError.response?.status;
        const retryData = retryError.response?.data;
        console.error('New dashboard API request failed:', retryStatus, retryData || retryError.message);
        throw new Error(`Grafana new dashboard API failed with status ${retryStatus || 'unknown'}`);
      }
    }
    throw new Error(`Grafana dashboard request failed with status ${status || 'unknown'}`);
  }
}

async function queryData(queries, timeFrom, timeTo) {
  const url = `${config.GRAFANA_URL}/api/ds/query`;
  const body = {
    from: timeFrom,
    to: timeTo,
    queries: queries.map(q => ({
      ...q
      // Keep SQL time filters, but Grafana still expects from/to in payload
    }))
  };
  console.log('Querying data from:', url, 'Body:', JSON.stringify(body, null, 2));
  let response;
  try {
    response = await axios.post(url, body, {
      headers: {
        Authorization: `Bearer ${config.API_KEY}`,
        Accept: 'application/json',
        'Content-Type': 'application/json'
      }
    });
    console.log('Query response status:', response.status);
  } catch (error) {
    const status = error.response?.status;
    const data = error.response?.data;
    console.error('Query request failed:', status, data || error.message);
    throw new Error(`Grafana query request failed with status ${status || 'unknown'}`);
  }

  const results = response.data.results;
  let allData = [];
  for (const refId in results) {
    const frames = results[refId].frames || [];
    frames.forEach(frame => {
      const fields = frame.schema.fields;
      const rows = frame.data.values[0].map((_, i) => {
        let row = {};
        fields.forEach((field, j) => {
          row[field.name] = frame.data.values[j][i];
        });
        return row;
      });
      allData = allData.concat(rows);
    });
  }
  return allData;
}

async function renderPanel(panelId, w, h, variableQuery, timeFrom, timeTo, dashboardUid) {
  const url = `${config.GRAFANA_URL}/render/d-solo/${dashboardUid}/_?panelId=${panelId}&width=${w}&height=${h}&from=${encodeURIComponent(timeFrom)}&to=${encodeURIComponent(timeTo)}${variableQuery}`;
  try {
    const res = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${config.API_KEY}`,
        Accept: 'image/png'
      },
      responseType: "arraybuffer",
    });
    return Buffer.from(res.data);
  } catch (error) {
    const status = error.response?.status;
    const data = error.response?.data;
    console.error('Render request failed:', status, data || error.message);
    throw new Error(`Grafana render request failed with status ${status || 'unknown'}`);
  }
}

module.exports = { getDashboard, queryData, renderPanel };