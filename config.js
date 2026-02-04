// config.js
module.exports = {
  GRAFANA_URL: process.env.GRAFANA_URL || 'http://192.168.68.99:3000',
  API_KEY: process.env.GRAFANA_API_KEY || 'your-api-key-here',
  PORT: process.env.PORT || 3333,
  TIME_OFFSET_HOURS: parseInt(process.env.TIME_OFFSET_HOURS) || 7,  // Default +7 hours for WIB
  GRAFANA_DASHBOARD_NAMESPACE: process.env.GRAFANA_DASHBOARD_NAMESPACE || 'default'
};