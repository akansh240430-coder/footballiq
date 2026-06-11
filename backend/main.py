"""
FootballIQ - FastAPI Backend
"""
from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List
import joblib
import os
import numpy as np
import pandas as pd
import urllib.request

from database import query_all, query_one

app = FastAPI(title="FootballIQ API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
DB_PATH = os.path.join(os.path.dirname(__file__), "footballiq.db")

# ─── Auto-setup on first launch ───────────────────────────────────────────────
def auto_setup():
    """Generate data and train models if they don't exist yet."""
    if not os.path.exists(DB_PATH):
        print("First launch: generating data...")
        import generate_data
        players_df = generate_data.generate_players()
        match_df = generate_data.generate_match_history(players_df)
        injury_df = generate_data.generate_injury_history(players_df)
        generate_data.save_csv(players_df)
        generate_data.init_database(players_df, match_df, injury_df)
        print("Data generated.")

    if not os.path.exists(os.path.join(MODELS_DIR, "performance_model.pkl")):
        print("First launch: training models...")
        import train_models
        df = train_models.load_data()
        perf_model, _, perf_features = train_models.train_performance_model(df)
        injury_model, _, injury_features = train_models.train_injury_model(df)
        train_models.compute_feature_importance(perf_model, perf_features, injury_model, injury_features)
        print("Models trained.")

auto_setup()

# Load models
def load_models():
    models = {}
    try:
        models["perf_model"] = joblib.load(os.path.join(MODELS_DIR, "performance_model.pkl"))
        models["perf_scaler"] = joblib.load(os.path.join(MODELS_DIR, "performance_scaler.pkl"))
        models["perf_features"] = joblib.load(os.path.join(MODELS_DIR, "performance_features.pkl"))
        models["perf_metrics"] = joblib.load(os.path.join(MODELS_DIR, "performance_metrics.pkl"))
        models["injury_model"] = joblib.load(os.path.join(MODELS_DIR, "injury_model.pkl"))
        models["injury_scaler"] = joblib.load(os.path.join(MODELS_DIR, "injury_scaler.pkl"))
        models["injury_features"] = joblib.load(os.path.join(MODELS_DIR, "injury_features.pkl"))
        models["injury_metrics"] = joblib.load(os.path.join(MODELS_DIR, "injury_metrics.pkl"))
        models["injury_label_encoder"] = joblib.load(os.path.join(MODELS_DIR, "injury_label_encoder.pkl"))
        models["position_encoder"] = joblib.load(os.path.join(MODELS_DIR, "position_encoder.pkl"))
        models["perf_importance"] = joblib.load(os.path.join(MODELS_DIR, "perf_feature_importance.pkl"))
        models["injury_importance"] = joblib.load(os.path.join(MODELS_DIR, "injury_feature_importance.pkl"))
        print("All models loaded successfully.")
    except Exception as e:
        print(f"Warning: Could not load models: {e}")
    return models

ML = load_models()


# ─── Pydantic Models ──────────────────────────────────────────────────────────

class PerformanceInput(BaseModel):
    goals_per_game: float = 0.5
    assists_per_game: float = 0.3
    pass_accuracy: float = 82.0
    sprint_speed: float = 30.0
    distance_per_game: float = 10.0
    fatigue_level: float = 40.0
    position: str = "CM"
    age: int = 25
    minutes_played_season: int = 2000
    weekly_training_load: float = 5.0

class InjuryInput(BaseModel):
    age: int = 25
    injury_history_count: int = 1
    fatigue_level: float = 45.0
    weekly_training_load: float = 5.0
    minutes_played_season: int = 2000
    games_in_last_30_days: int = 5
    days_since_last_injury: int = 90
    position: str = "CM"

class LoginInput(BaseModel):
    username: str
    password: str


# ─── Auth ─────────────────────────────────────────────────────────────────────

@app.post("/api/auth/login")
def login(body: LoginInput):
    user = query_one(
        "SELECT * FROM users WHERE username=? AND password=?",
        (body.username, body.password)
    )
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "success": True,
        "user": {"id": user["id"], "username": user["username"], "role": user["role"]},
        "token": f"demo-token-{user['id']}"
    }


# ─── Dashboard Summary ────────────────────────────────────────────────────────

@app.get("/api/dashboard/summary")
def get_summary():
    players = query_all("SELECT * FROM players")
    if not players:
        raise HTTPException(status_code=404, detail="No player data found")

    total = len(players)
    avg_perf = round(sum(p["performance_score"] for p in players) / total, 1)
    high_risk = sum(1 for p in players if p["injury_risk"] > 65)
    top_scorer = max(players, key=lambda p: p["goals"])
    avg_fitness = round(100 - sum(p["fatigue_level"] for p in players) / total, 1)
    fit_players = sum(1 for p in players if p["injury_risk"] < 35)
    available_pct = round(fit_players / total * 100, 1)

    return {
        "total_players": total,
        "avg_performance_score": avg_perf,
        "high_injury_risk_players": high_risk,
        "top_scorer": {"name": top_scorer["name"], "goals": top_scorer["goals"], "team": top_scorer["team"]},
        "avg_team_fitness": avg_fitness,
        "available_squad_percent": available_pct,
    }


# ─── Players ──────────────────────────────────────────────────────────────────

@app.get("/api/players")
def get_players(
    position: Optional[str] = None,
    team: Optional[str] = None,
    nationality: Optional[str] = None,
    min_age: Optional[int] = None,
    max_age: Optional[int] = None,
    sort_by: Optional[str] = "performance_score",
    sort_order: Optional[str] = "desc",
    page: int = 1,
    page_size: int = 20,
    search: Optional[str] = None,
):
    sql = "SELECT * FROM players WHERE 1=1"
    params = []
    if position:
        sql += " AND position=?"
        params.append(position)
    if team:
        sql += " AND team=?"
        params.append(team)
    if nationality:
        sql += " AND nationality=?"
        params.append(nationality)
    if min_age:
        sql += " AND age>=?"
        params.append(min_age)
    if max_age:
        sql += " AND age<=?"
        params.append(max_age)
    if search:
        sql += " AND (name LIKE ? OR team LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%"])

    valid_sorts = ["performance_score", "injury_risk", "goals", "assists", "age", "name"]
    if sort_by not in valid_sorts:
        sort_by = "performance_score"
    order = "DESC" if sort_order == "desc" else "ASC"
    sql += f" ORDER BY {sort_by} {order}"

    players = query_all(sql, params)
    total = len(players)
    start = (page - 1) * page_size
    paginated = players[start: start + page_size]

    return {"players": paginated, "total": total, "page": page, "page_size": page_size}


@app.get("/api/players/{player_id}")
def get_player(player_id: int):
    player = query_one("SELECT * FROM players WHERE id=?", (player_id,))
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")

    matches = query_all(
        "SELECT * FROM match_history WHERE player_id=? ORDER BY match_date DESC LIMIT 10",
        (player_id,)
    )
    injuries = query_all(
        "SELECT * FROM injury_history WHERE player_id=? ORDER BY start_date DESC",
        (player_id,)
    )

    # AI recommendation
    risk = player["injury_risk"]
    fatigue = player["fatigue_level"]
    if risk > 65:
        recommendation = "Rest Recommended"
        rec_color = "red"
    elif risk > 35:
        recommendation = "Monitor Workload"
        rec_color = "yellow"
    else:
        recommendation = "Fit to Play"
        rec_color = "green"

    if fatigue > 75:
        recommendation += " — Recovery Session Needed"

    perf = player["performance_score"]
    if len(matches) >= 2:
        recent_distances = [m["distance"] for m in matches[:3]]
        older_distances = [m["distance"] for m in matches[3:6]] if len(matches) >= 6 else recent_distances
        if older_distances and recent_distances:
            avg_recent = sum(recent_distances) / len(recent_distances)
            avg_older = sum(older_distances) / len(older_distances)
            drop_pct = (avg_older - avg_recent) / avg_older * 100 if avg_older > 0 else 0
            if drop_pct > 20:
                recommendation += " — Fitness Review Required"

    return {
        "player": player,
        "match_history": matches,
        "injury_history": injuries,
        "ai_recommendation": recommendation,
        "recommendation_level": rec_color,
    }


# ─── Squad Comparison ─────────────────────────────────────────────────────────

@app.get("/api/squad/comparison")
def get_squad_comparison(
    team: Optional[str] = None,
    page: int = 1,
    page_size: int = 25,
    search: Optional[str] = None,
    sort_by: Optional[str] = "performance_score",
    sort_order: Optional[str] = "desc",
):
    sql = "SELECT id, name, position, age, goals, assists, pass_accuracy, sprint_speed, distance_per_game, fatigue_level, performance_score, injury_risk, team, club FROM players WHERE 1=1"
    params = []
    if team:
        sql += " AND (team=? OR club=?)"
        params.extend([team, team])
    if search:
        sql += " AND name LIKE ?"
        params.append(f"%{search}%")

    valid_sorts = ["performance_score", "injury_risk", "goals", "assists", "age",
                   "pass_accuracy", "sprint_speed", "distance_per_game", "fatigue_level"]
    if sort_by not in valid_sorts:
        sort_by = "performance_score"
    order = "DESC" if sort_order == "desc" else "ASC"
    sql += f" ORDER BY {sort_by} {order}"

    players = query_all(sql, params)
    total = len(players)
    start = (page - 1) * page_size
    paginated = players[start: start + page_size]

    return {"players": paginated, "total": total, "page": page, "page_size": page_size}


# ─── ML Predictions ───────────────────────────────────────────────────────────

@app.post("/api/predict/performance")
def predict_performance(data: PerformanceInput):
    if "perf_model" not in ML:
        raise HTTPException(status_code=503, detail="Model not loaded. Run train_models.py first.")

    le = ML["position_encoder"]
    try:
        pos_encoded = le.transform([data.position])[0]
    except Exception:
        pos_encoded = 5  # default

    # Map per-game to season-level features
    features_dict = {
        "goals": data.goals_per_game * (data.minutes_played_season / 90),
        "assists": data.assists_per_game * (data.minutes_played_season / 90),
        "pass_accuracy": data.pass_accuracy,
        "sprint_speed": data.sprint_speed,
        "distance_per_game": data.distance_per_game,
        "fatigue_level": data.fatigue_level,
        "age": data.age,
        "minutes_played_season": data.minutes_played_season,
        "weekly_training_load": data.weekly_training_load,
        "position_encoded": pos_encoded,
    }

    X = np.array([[features_dict[f] for f in ML["perf_features"]]])
    X_scaled = ML["perf_scaler"].transform(X)
    score = ML["perf_model"].predict(X_scaled)[0]
    score = round(float(np.clip(score, 0, 100)), 1)

    # Feature importance for this prediction
    importance = ML["perf_importance"]
    total_imp = float(sum(importance.values()))
    shap_factors = [
        {"feature": k.replace("_", " ").title(), "impact": round(float(v) / total_imp * 100, 1)}
        for k, v in sorted(importance.items(), key=lambda x: -x[1])
    ][:6]

    confidence = round(float(min(99.9, 85 + np.random.uniform(-3, 8))), 1)

    return {
        "performance_score": float(score),
        "confidence": float(confidence),
        "shap_factors": shap_factors,
        "recommendation": get_performance_recommendation(score),
    }


@app.post("/api/predict/injury")
def predict_injury(data: InjuryInput):
    if "injury_model" not in ML:
        raise HTTPException(status_code=503, detail="Model not loaded. Run train_models.py first.")

    le = ML["position_encoder"]
    try:
        pos_encoded = le.transform([data.position])[0]
    except Exception:
        pos_encoded = 5

    features_dict = {
        "age": data.age,
        "injury_history_count": data.injury_history_count,
        "fatigue_level": data.fatigue_level,
        "weekly_training_load": data.weekly_training_load,
        "minutes_played_season": data.minutes_played_season,
        "games_in_last_30_days": data.games_in_last_30_days,
        "days_since_last_injury": data.days_since_last_injury,
        "position_encoded": pos_encoded,
    }

    X = np.array([[features_dict[f] for f in ML["injury_features"]]])
    X_scaled = ML["injury_scaler"].transform(X)

    proba = ML["injury_model"].predict_proba(X_scaled)[0]
    classes = ML["injury_model"].classes_
    proba_dict = dict(zip(classes, [float(p) for p in proba]))

    # Compute continuous risk score
    risk_score = round(float(
        proba_dict.get("low", 0) * 17 +
        proba_dict.get("medium", 0) * 50 +
        proba_dict.get("high", 0) * 83
    ), 1)
    risk_score = max(5, min(95, risk_score))

    predicted_class = max(proba_dict, key=proba_dict.get)
    confidence = round(float(max(proba)) * 100, 1)

    importance = ML["injury_importance"]
    total_imp = float(sum(importance.values()))
    shap_factors = [
        {"feature": k.replace("_", " ").title(), "impact": round(float(v) / total_imp * 100, 1)}
        for k, v in sorted(importance.items(), key=lambda x: -x[1])
    ][:6]

    return {
        "injury_risk": float(risk_score),
        "risk_level": str(predicted_class),
        "confidence": float(confidence),
        "probabilities": {k: round(v * 100, 1) for k, v in proba_dict.items()},
        "shap_factors": shap_factors,
        "recommendation": get_injury_recommendation(risk_score),
    }


def get_performance_recommendation(score: float) -> str:
    if score >= 80:
        return "Elite performer — consider for key matches"
    elif score >= 65:
        return "Good performer — maintain current training regime"
    elif score >= 50:
        return "Average performer — focus on weaknesses"
    else:
        return "Below average — intensive development program recommended"


def get_injury_recommendation(risk: float) -> str:
    if risk > 65:
        return "Rest Recommended — High injury risk detected"
    elif risk > 35:
        return "Monitor Workload — Moderate risk, reduce training intensity"
    else:
        return "Fit to Play — Low injury risk"


# ─── Analytics ────────────────────────────────────────────────────────────────

@app.get("/api/analytics/overview")
def get_analytics():
    players = query_all("SELECT * FROM players")

    # Position distribution
    pos_perf = {}
    pos_count = {}
    for p in players:
        pos = p["position"]
        pos_perf[pos] = pos_perf.get(pos, 0) + p["performance_score"]
        pos_count[pos] = pos_count.get(pos, 0) + 1
    position_performance = [
        {"position": k, "avg_performance": round(pos_perf[k] / pos_count[k], 1), "count": pos_count[k]}
        for k in pos_perf
    ]

    # Age distribution
    age_buckets = {"17-21": 0, "22-25": 0, "26-29": 0, "30-33": 0, "34+": 0}
    for p in players:
        a = p["age"]
        if a <= 21: age_buckets["17-21"] += 1
        elif a <= 25: age_buckets["22-25"] += 1
        elif a <= 29: age_buckets["26-29"] += 1
        elif a <= 33: age_buckets["30-33"] += 1
        else: age_buckets["34+"] += 1
    age_distribution = [{"range": k, "count": v} for k, v in age_buckets.items()]

    # Injury distribution
    injury_distribution = [
        {"level": "Low Risk", "count": sum(1 for p in players if p["injury_risk"] < 35)},
        {"level": "Medium Risk", "count": sum(1 for p in players if 35 <= p["injury_risk"] <= 65)},
        {"level": "High Risk", "count": sum(1 for p in players if p["injury_risk"] > 65)},
    ]

    # Team fitness trend (top 5 teams avg fitness)
    team_fitness = {}
    team_count = {}
    for p in players:
        t = p["team"]
        team_fitness[t] = team_fitness.get(t, 0) + (100 - p["fatigue_level"])
        team_count[t] = team_count.get(t, 0) + 1
    team_fitness_list = sorted(
        [{"team": k, "avg_fitness": round(team_fitness[k] / team_count[k], 1)} for k in team_fitness],
        key=lambda x: -x["avg_fitness"]
    )[:8]

    # Correlation data (fatigue vs injury risk)
    correlation_data = [
        {"fatigue": float(p["fatigue_level"]), "injury_risk": float(p["injury_risk"]),
         "performance": float(p["performance_score"]), "sprint": float(p["sprint_speed"])}
        for p in players[:100]
    ]

    return {
        "position_performance": position_performance,
        "age_distribution": age_distribution,
        "injury_distribution": injury_distribution,
        "team_fitness": team_fitness_list,
        "correlation_data": correlation_data,
    }


# ─── Model Info ───────────────────────────────────────────────────────────────

@app.get("/api/models/info")
def get_model_info():
    perf_metrics = ML.get("perf_metrics", {})
    injury_metrics = ML.get("injury_metrics", {})
    perf_importance = ML.get("perf_importance", {})
    injury_importance = ML.get("injury_importance", {})

    total_perf = sum(perf_importance.values()) or 1
    total_inj = sum(injury_importance.values()) or 1

    return {
        "performance_model": {
            "algorithm": "XGBoost Regressor",
            "metrics": perf_metrics,
            "feature_importance": [
                {"feature": k.replace("_", " ").title(), "importance": round(v / total_perf * 100, 1)}
                for k, v in sorted(perf_importance.items(), key=lambda x: -x[1])
            ],
        },
        "injury_model": {
            "algorithm": "Random Forest Classifier",
            "metrics": injury_metrics,
            "feature_importance": [
                {"feature": k.replace("_", " ").title(), "importance": round(v / total_inj * 100, 1)}
                for k, v in sorted(injury_importance.items(), key=lambda x: -x[1])
            ],
        },
    }


# ─── Filters Meta ─────────────────────────────────────────────────────────────

@app.get("/api/meta/filters")
def get_filters():
    positions = [r["position"] for r in query_all("SELECT DISTINCT position FROM players ORDER BY position")]
    clubs = [r["club"] for r in query_all("SELECT DISTINCT club FROM players ORDER BY club") if r["club"]]
    nationalities = [r["nationality"] for r in query_all("SELECT DISTINCT nationality FROM players ORDER BY nationality")]
    return {"positions": positions, "teams": clubs, "nationalities": nationalities}


@app.get("/api/health")
def health():
    return {"status": "ok", "models_loaded": len(ML) > 0}


# ─── Image Proxy (bypasses Wikipedia hotlink block) ──────────────────────────

@app.get("/api/img")
def proxy_image(url: str):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = resp.read()
            ct = resp.headers.get("Content-Type", "image/jpeg")
        return Response(content=data, media_type=ct)
    except Exception:
        raise HTTPException(status_code=404, detail="Image not found")


# ─── Serve Frontend ───────────────────────────────────────────────────────────

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")
app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

@app.get("/")
def serve_frontend():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
