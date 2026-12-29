# Complaint Management System (CMS)

A Flask and MongoDB web application for submitting, tracking, and resolving complaints with separate user and admin dashboards.

## Run Locally

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
2. Copy `.env.example` to `.env` and update values if needed (defaults to `mongodb://localhost:27017/`).
3. Start MongoDB locally, then run:
   ```bash
   python app.py
   ```
4. Open `http://localhost:5000`.

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `SECRET_KEY` | Flask session secret key | `supersecretkey` |
| `MONGO_URI` | MongoDB connection string (use MongoDB Atlas or Railway MongoDB in production) | `mongodb://localhost:27017/` |
| `MONGO_DB` | Database name (optional if included in `MONGO_URI`) | `complaint_db` |
| `ADMIN_USERNAME` | Admin login username | `giri` |
| `ADMIN_PASSWORD` | Admin login password | `giri` |
| `PORT` | Server port | `5000` |
| `FLASK_DEBUG` | Enable debug mode (`true`/`false`) | `false` |

## Deploy for a Live Link

### Option 1: Render (with MongoDB Atlas)
1. Create a free MongoDB Atlas cluster and copy the connection string (`MONGO_URI`).
2. Push this repository to GitHub.
3. On Render, choose **New + → Blueprint** (uses `render.yaml`) or **Web Service** pointing to this repo.
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `gunicorn app:app`
   - Health Check Path: `/health`
4. Set `MONGO_URI`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` in Render's Environment settings (`SECRET_KEY` is generated automatically by `render.yaml`).

### Option 2: Railway
1. Create a new Railway project and add both a **MongoDB** service and a service deployed from this GitHub repo.
2. Railway automatically detects Python and runs `Procfile` (`web: gunicorn app:app`).
3. Set `MONGO_URI` (from your MongoDB service), `SECRET_KEY`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`.
4. Generate a public domain in Railway networking settings for your live link.
