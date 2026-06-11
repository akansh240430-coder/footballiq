# ⚽ FootballIQ — AI Football Analytics Platform

An AI-powered sports analytics platform for the **France national football squad** featuring:
- 🤖 **Performance Prediction** — XGBoost model (R² > 0.88)
- 🏥 **Injury Risk Prediction** — Random Forest classifier (Accuracy > 90%)
- 📊 **Interactive Dashboard** — Player cards, stats, charts
- 🔍 **Squad Comparison** — Sortable table with CSV export
- 📈 **Analytics** — Position performance, age distribution, risk charts
- 🧠 **Model Info** — Feature importance, metrics

## Tech Stack
- **Backend:** FastAPI + Python + SQLite
- **ML:** XGBoost, Random Forest, scikit-learn
- **Frontend:** Vanilla JS + Chart.js (no build step)

## Run Locally

```bash
cd backend
pip install -r requirements.txt
python generate_data.py
python train_models.py
uvicorn main:app --reload --port 8000
```

Open `http://localhost:8000` — Login: `admin` / `admin123`

## Deploy on Render

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo
4. Render auto-detects `render.yaml` and deploys

## Login Credentials
| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Admin |
| coach | coach123 | Coach |
| analyst | analyst123 | Analyst |
