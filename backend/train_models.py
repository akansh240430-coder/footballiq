"""
Train XGBoost performance model and Random Forest injury model
Save models to /models directory
"""
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (accuracy_score, precision_score, recall_score,
                             f1_score, roc_auc_score, mean_absolute_error,
                             mean_squared_error, r2_score)
import xgboost as xgb
import warnings
warnings.filterwarnings("ignore")

MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "players.csv")


def load_data():
    df = pd.read_csv(DATA_PATH)
    # Augment small squad dataset: create realistic variations for robust model training
    augmented = [df]
    for _ in range(39):  # 40x augmentation → ~1000 rows
        noise = df.copy()
        noise["pass_accuracy"]      = (noise["pass_accuracy"]      + np.random.normal(0, 3,   len(df))).clip(55, 99)
        noise["sprint_speed"]       = (noise["sprint_speed"]       + np.random.normal(0, 1.5, len(df))).clip(18, 40)
        noise["distance_per_game"]  = (noise["distance_per_game"]  + np.random.normal(0, 0.5, len(df))).clip(4, 13.5)
        noise["fatigue_level"]      = (noise["fatigue_level"]      + np.random.normal(0, 8,   len(df))).clip(5, 95).round()
        noise["minutes_played_season"] = (noise["minutes_played_season"] + np.random.normal(0, 200, len(df))).clip(500, 3600).round()
        noise["weekly_training_load"]  = (noise["weekly_training_load"]  + np.random.normal(0, 0.5, len(df))).clip(2, 10)
        noise["games_in_last_30_days"] = (noise["games_in_last_30_days"] + np.random.normal(0, 1, len(df))).clip(0, 15).round()
        # Recompute targets with same formula used in generate_data
        for i, row in noise.iterrows():
            pos = row["position"]
            is_att = pos in ["LW", "RW", "ST", "CF"]
            is_mid = pos in ["CDM", "CM", "CAM"]
            is_def = pos in ["CB", "LB", "RB"]
            pb = 50
            if is_att:   pb += row["goals"] * 1.0 + row["assists"] * 0.5
            elif is_mid: pb += row["goals"] * 0.8 + row["assists"] * 0.8 + (row["pass_accuracy"] - 75) * 0.3
            elif is_def: pb += (row["pass_accuracy"] - 75) * 0.4 + row["assists"] * 0.6
            else:        pb += (row["pass_accuracy"] - 60) * 0.3
            pb -= row["fatigue_level"] * 0.15
            pb += (row["sprint_speed"] - 28) * 0.5
            pb += (row["minutes_played_season"] / 3600) * 10
            pb += np.random.normal(0, 3)
            noise.at[i, "performance_score"] = round(max(10, min(99, pb)), 1)

            rb = 20 + row["fatigue_level"] * 0.35 + row["injury_history_count"] * 4
            rb += (row["age"] - 25) * 0.5 if row["age"] > 25 else 0
            rb += row["games_in_last_30_days"] * 1.5
            rb += max(0, (row["weekly_training_load"] - 6) * 3)
            dsli = row["days_since_last_injury"]
            rb -= min(20, dsli * 0.05) if dsli < 999 else 20
            rb += np.random.normal(0, 4)
            noise.at[i, "injury_risk"] = round(max(5, min(95, rb)), 1)
        augmented.append(noise)
    return pd.concat(augmented, ignore_index=True)


def prepare_performance_features(df):
    features = [
        "goals", "assists", "pass_accuracy", "sprint_speed",
        "distance_per_game", "fatigue_level", "age",
        "minutes_played_season", "weekly_training_load", "position_encoded"
    ]
    le = LabelEncoder()
    df = df.copy()
    df["position_encoded"] = le.fit_transform(df["position"])
    joblib.dump(le, os.path.join(MODELS_DIR, "position_encoder.pkl"))
    X = df[features]
    y = df["performance_score"]
    return X, y, features


def prepare_injury_features(df):
    features = [
        "age", "injury_history_count", "fatigue_level",
        "weekly_training_load", "minutes_played_season",
        "games_in_last_30_days", "days_since_last_injury",
        "position_encoded"
    ]
    le = joblib.load(os.path.join(MODELS_DIR, "position_encoder.pkl"))
    df = df.copy()
    df["position_encoded"] = le.transform(df["position"])
    df["injury_risk_label"] = pd.cut(
        df["injury_risk"],
        bins=[0, 35, 65, 100],
        labels=["low", "medium", "high"]
    )
    X = df[features]
    y = df["injury_risk_label"]
    return X, y, features, df["injury_risk"]


def train_performance_model(df):
    print("\n--- Training Performance Model (XGBoost) ---")
    X, y, features = prepare_performance_features(df)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = xgb.XGBRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        verbosity=0
    )
    model.fit(X_train_scaled, y_train)

    y_pred = model.predict(X_test_scaled)
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))

    print(f"R² Score:  {r2:.4f}")
    print(f"MAE:       {mae:.4f}")
    print(f"RMSE:      {rmse:.4f}")

    joblib.dump(model, os.path.join(MODELS_DIR, "performance_model.pkl"))
    joblib.dump(scaler, os.path.join(MODELS_DIR, "performance_scaler.pkl"))
    joblib.dump(features, os.path.join(MODELS_DIR, "performance_features.pkl"))

    metrics = {"r2": round(r2, 4), "mae": round(mae, 4), "rmse": round(rmse, 4)}
    joblib.dump(metrics, os.path.join(MODELS_DIR, "performance_metrics.pkl"))
    print("Performance model saved.")
    return model, scaler, features


def train_injury_model(df):
    print("\n--- Training Injury Model (Random Forest) ---")
    X, y, features, y_continuous = prepare_injury_features(df)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=8,
        min_samples_split=5,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train_scaled, y_train)

    y_pred = model.predict(X_test_scaled)
    y_prob = model.predict_proba(X_test_scaled)

    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, average="weighted")
    rec = recall_score(y_test, y_pred, average="weighted")
    f1 = f1_score(y_test, y_pred, average="weighted")
    try:
        roc = roc_auc_score(y_test, y_prob, multi_class="ovr", average="weighted")
    except Exception:
        roc = 0.0

    print(f"Accuracy:  {acc:.4f}")
    print(f"Precision: {prec:.4f}")
    print(f"Recall:    {rec:.4f}")
    print(f"F1 Score:  {f1:.4f}")
    print(f"ROC-AUC:   {roc:.4f}")

    joblib.dump(model, os.path.join(MODELS_DIR, "injury_model.pkl"))
    joblib.dump(scaler, os.path.join(MODELS_DIR, "injury_scaler.pkl"))
    joblib.dump(features, os.path.join(MODELS_DIR, "injury_features.pkl"))

    label_encoder = LabelEncoder()
    label_encoder.fit(["high", "low", "medium"])
    joblib.dump(label_encoder, os.path.join(MODELS_DIR, "injury_label_encoder.pkl"))

    metrics = {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1": round(f1, 4),
        "roc_auc": round(roc, 4)
    }
    joblib.dump(metrics, os.path.join(MODELS_DIR, "injury_metrics.pkl"))
    print("Injury model saved.")
    return model, scaler, features


def compute_feature_importance(perf_model, perf_features, injury_model, injury_features):
    perf_importance = dict(zip(perf_features, perf_model.feature_importances_))
    injury_importance = dict(zip(injury_features, injury_model.feature_importances_))

    joblib.dump(perf_importance, os.path.join(MODELS_DIR, "perf_feature_importance.pkl"))
    joblib.dump(injury_importance, os.path.join(MODELS_DIR, "injury_feature_importance.pkl"))
    print("\nFeature importance saved.")


if __name__ == "__main__":
    print("Loading data...")
    df = load_data()
    perf_model, _, perf_features = train_performance_model(df)
    injury_model, _, injury_features = train_injury_model(df)
    compute_feature_importance(perf_model, perf_features, injury_model, injury_features)
    print("\nAll models trained and saved successfully!")
