"""
House Sparrow EMR Impact Analysis – Flask ML Server
Based on: "Bad Impacts of Technology on Birds" (Bhosale et al.)
Runs the complete ML pipeline and exposes results as JSON APIs.
"""

import os, io, json
# pyrefly: ignore [missing-import]
import numpy as np
import pandas as pd
# pyrefly: ignore [missing-import]
from flask import Flask, jsonify, request
from flask_cors import CORS

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import mean_squared_error, r2_score

import warnings
warnings.filterwarnings("ignore")

app = Flask(__name__)
CORS(app)  # Allow React (port 5173) to call this server (port 5001)

# ─────────────────────────────────────────────────────────────────────────────
# Dataset path – looks next to this file, then in project root
# ─────────────────────────────────────────────────────────────────────────────
BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)
CSV_CANDIDATES = [
    os.path.join(BASE_DIR,    "house_sparrow_EMR_dataset__1_.csv"),
    os.path.join(PROJECT_DIR, "house_sparrow_EMR_dataset__1_.csv"),
]

def load_or_generate_df() -> pd.DataFrame:
    """Load CSV if available, otherwise synthesise 150-row dataset."""
    for path in CSV_CANDIDATES:
        if os.path.exists(path):
            return pd.read_csv(path)

    # ── Synthetic fallback (same logic as the original Python script) ────────
    rng = np.random.default_rng(42)
    n   = 150
    districts = ["Etterbeek", "Ixelles", "Molenbeek", "Schaerbeek", "Anderlecht", "Uccle"]

    emr_900  = rng.uniform(0.05, 0.50, n).round(4)
    emr_1800 = (emr_900 * rng.uniform(0.6, 1.4, n)).round(4)
    emr_tot  = (emr_900 + emr_1800).round(4)
    dist_t   = rng.uniform(100, 1000, n).round(1)
    num_t    = rng.integers(1, 6, n)
    veg      = rng.integers(1, 6, n)
    insect   = rng.uniform(1, 10, n).round(2)
    nest     = rng.integers(1, 9, n)
    temp     = rng.uniform(10, 30, n).round(1)
    weather  = rng.choice(["Yes", "No"], n, p=[0.6, 0.4])
    district = rng.choice(districts, n)

    base = (
        5
        - emr_tot * 3.5
        + insect  * 0.4
        + veg     * 0.3
        + nest    * 0.15
        + (dist_t / 500) * 0.8
        + (weather == "Yes").astype(float) * 0.5
        + rng.normal(0, 0.75, n)
    )
    sparrow = np.clip(np.round(base), 0, None).astype(int)

    return pd.DataFrame({
        "Point_ID":                    range(1, n + 1),
        "Latitude":                    rng.uniform(50.80, 50.92, n).round(5),
        "Longitude":                   rng.uniform(4.30, 4.45, n).round(5),
        "Observation_Time":            ["09:00"] * n,
        "EMR_900MHz_V_per_m":          emr_900,
        "EMR_1800MHz_V_per_m":         emr_1800,
        "EMR_Total_GSM_V_per_m":       emr_tot,
        "Distance_to_Nearest_Tower_m": dist_t,
        "Num_Nearby_Towers":           num_t,
        "Vegetation_Score_1to5":       veg,
        "Insect_Abundance_Index":      insect,
        "Nest_Sites_Visible":          nest,
        "Temperature_C":               temp,
        "Weather_Favourable":          weather,
        "District":                    district,
        "Male_Sparrow_Count":          sparrow,
    })


def run_pipeline(df: pd.DataFrame) -> dict:
    """Full ML pipeline: preprocess → train → evaluate → importance."""
    # ── Preprocessing ─────────────────────────────────────────────────────
    df_model = df.drop(columns=["Point_ID", "Latitude", "Longitude", "Observation_Time"],
                       errors="ignore")
    df_model["Weather_Favourable"] = (df_model["Weather_Favourable"] == "Yes").astype(int)
    le = LabelEncoder()
    df_model["District"] = le.fit_transform(df_model["District"])

    TARGET = "Male_Sparrow_Count"
    X = df_model.drop(columns=[TARGET])
    y = df_model[TARGET]
    feature_names = list(X.columns)

    scaler  = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X), columns=feature_names)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=42
    )

    # ── Models ────────────────────────────────────────────────────────────
    model_lr = LinearRegression()
    model_lr.fit(X_train, y_train)
    pred_lr  = model_lr.predict(X_test)

    model_rf = RandomForestRegressor(n_estimators=200, random_state=42)
    model_rf.fit(X_train, y_train)
    pred_rf  = model_rf.predict(X_test)

    model_gb = GradientBoostingRegressor(
        n_estimators=200, learning_rate=0.05, max_depth=4, random_state=42
    )
    model_gb.fit(X_train, y_train)
    pred_gb  = model_gb.predict(X_test)

    # ── Metrics ───────────────────────────────────────────────────────────
    def metrics(y_true, y_pred):
        return {
            "rmse": round(float(np.sqrt(mean_squared_error(y_true, y_pred))), 4),
            "r2":   round(float(r2_score(y_true, y_pred)), 4),
        }

    results = {
        "Linear Regression":      metrics(y_test, pred_lr),
        "Random Forest":          metrics(y_test, pred_rf),
        "Gradient Boosting":      metrics(y_test, pred_gb),
    }

    # ── Actual vs Predicted (for scatter plots) ────────────────────────────
    scatter = {
        "Linear Regression": [{"actual": float(a), "predicted": round(float(p), 2)}
                               for a, p in zip(y_test, pred_lr)],
        "Random Forest":     [{"actual": float(a), "predicted": round(float(p), 2)}
                               for a, p in zip(y_test, pred_rf)],
        "Gradient Boosting": [{"actual": float(a), "predicted": round(float(p), 2)}
                               for a, p in zip(y_test, pred_gb)],
    }

    # ── Feature Importances ────────────────────────────────────────────────
    rf_imp = dict(zip(feature_names, model_rf.feature_importances_.round(4).tolist()))
    gb_imp = dict(zip(feature_names, model_gb.feature_importances_.round(4).tolist()))

    # ── Correlation with target ────────────────────────────────────────────
    num_cols = ["EMR_900MHz_V_per_m", "EMR_1800MHz_V_per_m", "EMR_Total_GSM_V_per_m",
                "Distance_to_Nearest_Tower_m", "Num_Nearby_Towers",
                "Vegetation_Score_1to5", "Insect_Abundance_Index",
                "Nest_Sites_Visible", "Temperature_C", "Male_Sparrow_Count"]
    # use original df for raw correlation
    corr_series = df[num_cols].corr()["Male_Sparrow_Count"].drop("Male_Sparrow_Count")
    correlation = {}
    for k, v in corr_series.items():
        val = float(v)
        correlation[k] = 0.0 if pd.isna(val) else round(val, 3)

    # ── EDA: EMR vs sparrow count (scatter data) ──────────────────────────
    emr_scatter = [
        {"emr": float(row["EMR_Total_GSM_V_per_m"]), "sparrow": int(row["Male_Sparrow_Count"])}
        for _, row in df.iterrows()
    ]
    insect_scatter = [
        {"insect": float(row["Insect_Abundance_Index"]), "sparrow": int(row["Male_Sparrow_Count"])}
        for _, row in df.iterrows()
    ]

    # ── Sparrow count distribution (histogram bins) ────────────────────────
    counts, edges = np.histogram(df["Male_Sparrow_Count"], bins=15)
    histogram = [
        {"bin": f"{int(edges[i])}-{int(edges[i+1])}", "count": int(counts[i])}
        for i in range(len(counts))
    ]

    # ── Box plot data per district ─────────────────────────────────────────
    district_box = {}
    for dist in df["District"].unique():
        vals = df[df["District"] == dist]["Male_Sparrow_Count"].tolist()
        district_box[dist] = {
            "min": min(vals), "max": max(vals),
            "median": float(np.median(vals)),
            "q1": float(np.percentile(vals, 25)),
            "q3": float(np.percentile(vals, 75)),
            "mean": round(float(np.mean(vals)), 2),
        }

    # ── EMR 900 vs 1800 distribution ──────────────────────────────────────
    emr_violin = [
        {"frequency": "900 MHz", "value": round(float(v), 4)}
        for v in df["EMR_900MHz_V_per_m"]
    ] + [
        {"frequency": "1800 MHz", "value": round(float(v), 4)}
        for v in df["EMR_1800MHz_V_per_m"]
    ]

    return {
        "datasetShape":    {"rows": len(df), "cols": len(df.columns)},
        "featureNames":    feature_names,
        "results":         results,
        "scatter":         scatter,
        "rfImportance":    rf_imp,
        "gbImportance":    gb_imp,
        "correlation":     correlation,
        "emrScatter":      emr_scatter,
        "insectScatter":   insect_scatter,
        "histogram":       histogram,
        "districtBox":     district_box,
        "emrViolin":       emr_violin,
        "targetMean":      round(float(df["Male_Sparrow_Count"].mean()), 2),
        "usedSyntheticData": not any(os.path.exists(p) for p in CSV_CANDIDATES),
    }


# ─────────────────────────────────────────────────────────────────────────────
# API Endpoints
# ─────────────────────────────────────────────────────────────────────────────

_cache = {}  # simple in-memory cache (pipeline is slow to rerun)

@app.route("/api/ml/pipeline", methods=["GET"])
def api_pipeline():
    """Run full ML pipeline and return JSON results."""
    if "result" not in _cache:
        df = load_or_generate_df()
        _cache["result"] = run_pipeline(df)
    return jsonify(_cache["result"])


@app.route("/api/ml/predict", methods=["POST"])
def api_predict():
    """
    Predict sparrow count for a single new data point using the Random Forest.
    Expects JSON body matching the feature schema.
    """
    body = request.get_json(force=True)

    df = load_or_generate_df()
    df_model = df.drop(columns=["Point_ID","Latitude","Longitude","Observation_Time"], errors="ignore")
    df_model["Weather_Favourable"] = (df_model["Weather_Favourable"] == "Yes").astype(int)
    le = LabelEncoder()
    df_model["District"] = le.fit_transform(df_model["District"])
    TARGET = "Male_Sparrow_Count"
    X = df_model.drop(columns=[TARGET])
    y = df_model[TARGET]

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    X_train, _, y_train, _ = train_test_split(X_scaled, y, test_size=0.2, random_state=42)

    model_rf = RandomForestRegressor(n_estimators=200, random_state=42)
    model_rf.fit(X_train, y_train)

    # Build single-row input
    districts = list(le.classes_)
    row = {
        "EMR_900MHz_V_per_m":          float(body.get("emr900", 0.2)),
        "EMR_1800MHz_V_per_m":         float(body.get("emr1800", 0.15)),
        "EMR_Total_GSM_V_per_m":       float(body.get("emrTotal", 0.35)),
        "Distance_to_Nearest_Tower_m": float(body.get("distance", 400)),
        "Num_Nearby_Towers":           int(body.get("numTowers", 2)),
        "Vegetation_Score_1to5":       int(body.get("vegScore", 3)),
        "Insect_Abundance_Index":      float(body.get("insectIdx", 5)),
        "Nest_Sites_Visible":          int(body.get("nestSites", 4)),
        "Temperature_C":               float(body.get("tempC", 18)),
        "Weather_Favourable":          1 if body.get("weather", "Yes") == "Yes" else 0,
        "District":                    districts.index(body.get("district", districts[0]))
                                        if body.get("district") in districts else 0,
    }
    df_row = pd.DataFrame([row])
    df_scaled = scaler.transform(df_row)
    prediction = float(model_rf.predict(df_scaled)[0])

    return jsonify({"predicted_sparrow_count": round(prediction, 2)})


@app.route("/api/ml/upload-dataset", methods=["POST"])
def upload_dataset():
    """
    Accept a CSV upload from Node.js, retrain all 3 models on it,
    and cache the new results so /api/ml/pipeline returns them.
    """
    if "file" not in request.files:
        return jsonify({"error": "No file field in request"}), 400

    file = request.files["file"]
    if not file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Only .csv files accepted"}), 400

    try:
        content = file.read().decode("utf-8")
        df = pd.read_csv(io.StringIO(content))
    except Exception as e:
        return jsonify({"error": f"Could not parse CSV: {str(e)}"}), 400

    if df.empty:
        return jsonify({"error": "CSV has no data rows"}), 400

    # ── Column normalisation ───────────────────────────────────────────
    # Rename known aliases to what run_pipeline() expects
    RENAME = {
        # EMR columns → use Total if present, else 900 MHz
        "emr_total_gsm_v_per_m":       "EMR_Total_GSM_V_per_m",
        "emr_900mhz_v_per_m":          "EMR_900MHz_V_per_m",
        "emr_1800mhz_v_per_m":         "EMR_1800MHz_V_per_m",
        "signal_strength_dbm":         "EMR_Total_GSM_V_per_m",
        "signal_strength":             "EMR_Total_GSM_V_per_m",
        # Bird count
        "male_sparrow_count":          "Male_Sparrow_Count",
        "bird_count":                  "Male_Sparrow_Count",
        "population_count":            "Male_Sparrow_Count",
        # Other fields
        "distance_to_nearest_tower_m": "Distance_to_Nearest_Tower_m",
        "distance_from_tower_m":       "Distance_to_Nearest_Tower_m",
        "num_nearby_towers":           "Num_Nearby_Towers",
        "vegetation_score_1to5":       "Vegetation_Score_1to5",
        "insect_abundance_index":      "Insect_Abundance_Index",
        "nest_sites_visible":          "Nest_Sites_Visible",
        "temperature_c":               "Temperature_C",
        "weather_favourable":          "Weather_Favourable",
        "district":                    "District",
        "species":                     "District",   # treat species as grouping
    }
    df.columns = [c.strip() for c in df.columns]
    df = df.rename(columns={c: RENAME[c.lower()] for c in df.columns if c.lower() in RENAME})

    # Ensure required columns exist
    required = ["EMR_Total_GSM_V_per_m", "Male_Sparrow_Count"]
    # Fall back: if no Total GSM, try 900 MHz
    if "EMR_Total_GSM_V_per_m" not in df.columns and "EMR_900MHz_V_per_m" in df.columns:
        df["EMR_Total_GSM_V_per_m"] = df["EMR_900MHz_V_per_m"]
    if "EMR_900MHz_V_per_m" not in df.columns:
        df["EMR_900MHz_V_per_m"] = df.get("EMR_Total_GSM_V_per_m", 0)
    if "EMR_1800MHz_V_per_m" not in df.columns:
        df["EMR_1800MHz_V_per_m"] = df.get("EMR_Total_GSM_V_per_m", 0) * 0.7

    missing = [r for r in required if r not in df.columns]
    if missing:
        return jsonify({
            "error": f"Cannot train: missing columns {missing}",
            "detected": list(df.columns)
        }), 422

    df = df.dropna(subset=["Male_Sparrow_Count", "EMR_Total_GSM_V_per_m"])
    
    # Fill optional columns with sensible defaults
    defaults = {
        "Distance_to_Nearest_Tower_m": 400,
        "Num_Nearby_Towers": 2,
        "Vegetation_Score_1to5": 3,
        "Insect_Abundance_Index": 5.0,
        "Nest_Sites_Visible": 3,
        "Temperature_C": 18.0,
        "Weather_Favourable": "Yes",
        "District": "Unknown",
    }
    for col, val in defaults.items():
        if col not in df.columns:
            df[col] = val
        else:
            df[col] = df[col].fillna(val)

    # Add Point_ID / dummy GPS if missing (dropped by run_pipeline anyway)
    for col in ["Point_ID", "Latitude", "Longitude", "Observation_Time"]:
        if col not in df.columns:
            df[col] = 0

    try:
        result = run_pipeline(df)
        result["dataSource"] = file.filename
        result["usedSyntheticData"] = False
        _cache["result"] = result
        return jsonify({
            "success": True,
            "rows": len(df),
            "dataSource": file.filename,
            "results": result["results"],
        })
    except Exception as e:
        return jsonify({"error": f"Training failed: {str(e)}"}), 500


@app.route("/api/ml/reset", methods=["POST"])
def reset_ml():
    """Clear the ML cache so /api/ml/pipeline retrains on synthetic data."""
    _cache.clear()
    return jsonify({"success": True, "mode": "synthetic"})


@app.route("/api/ml/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "port": 5001,
        "dataSource": _cache.get("result", {}).get("dataSource", "synthetic"),
    })


if __name__ == "__main__":
    print("=" * 55)
    print("  House Sparrow ML Server  ->  http://localhost:5001")
    print("=" * 55)
    app.run(host="0.0.0.0", port=5001, debug=False)
