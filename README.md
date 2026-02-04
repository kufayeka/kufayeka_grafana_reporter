# Kufayeka Grafana Reporter

Service untuk generate report CSV dan DOCX dari Grafana dashboard.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set environment variables:
   - GRAFANA_URL
   - GRAFANA_API_KEY
   - DASHBOARD_UID
   - TIME_FROM
   - TIME_TO
   - PORT

3. Run:
   ```bash
   npm start
   ```

## Endpoints

### GET /csv
Generate CSV report.

Query params:
- dashboardUid: Dashboard UID
- var-{variable_name}: Dashboard variables
- panelId: Panel ID (default 1)
- from: Time from (default now-1h)
- to: Time to (default now)

### POST /docx
Generate DOCX report.

Form data:
- template: File template.docx
- dashboardUid: Dashboard UID
- var-{variable_name}: Dashboard variables
- from: Time from (default now-1h)
- to: Time to (default now)