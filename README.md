# Meta Ads Dashboard

A real-time Meta (Facebook/Instagram) Ads analytics dashboard with a Flask API backend and standalone HTML frontends.

## Structure

- `meta-ads-dashboard.html` — Full-featured dashboard UI
- `meta-ads-terminal.html` — Terminal-style compact dashboard
- `meta-ads-api/` — Flask backend for fetching Meta Ads data

## Setup

### Backend API

```bash
cd meta-ads-api
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Add your Meta API credentials
python run.py
```

### Frontend

Open `meta-ads-dashboard.html` or `meta-ads-terminal.html` in a browser.

## Environment Variables

See `meta-ads-api/.env.example` for required configuration.
