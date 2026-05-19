"""
Raksha Map — ML Model Training Script
======================================
Uses NCRB district-level IPC crime data (2001–2014) to:
1. Engineer a weighted Crime Severity Index per district/year
2. Train a Random Forest model to predict safety scores (0–100)
3. Apply K-Means clustering to classify districts (safe / moderate / high-risk)
4. Export pre-computed safety scores to JSON for fast API lookups
5. Save the trained model for the Flask prediction API
"""

import pandas as pd
import numpy as np
import json
import os
import warnings
warnings.filterwarnings('ignore')

from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import MinMaxScaler
from sklearn.cluster import KMeans
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import joblib

# ── Paths ──────────────────────────────────────────────────────────────────
BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, 'data')
OUT  = os.path.join(BASE, 'model')
os.makedirs(OUT, exist_ok=True)

# ── Crime severity weights (higher = more severe crime) ────────────────────
SEVERITY_WEIGHTS = {
    'MURDER': 10.0,
    'RAPE': 9.0,
    'KIDNAPPING & ABDUCTION': 8.0,
    'DACOITY': 7.5,
    'ROBBERY': 7.0,
    'ATTEMPT TO MURDER': 7.0,
    'ASSAULT ON WOMEN WITH INTENT TO OUTRAGE HER MODESTY': 8.5,
    'CRUELTY BY HUSBAND OR HIS RELATIVES': 6.0,
    'DOWRY DEATHS': 9.0,
    'HURT/GREVIOUS HURT': 5.0,
    'BURGLARY': 4.0,
    'THEFT': 3.0,
    'AUTO THEFT': 3.0,
    'RIOTS': 5.5,
    'CRIMINAL BREACH OF TRUST': 4.0,
    'CHEATING': 3.0,
    'ARSON': 6.0,
    'CAUSING DEATH BY NEGLIGENCE': 6.5,
    'COUNTERFIETING': 2.0,
    'CULPABLE HOMICIDE NOT AMOUNTING TO MURDER': 8.0,
    'INSULT TO MODESTY OF WOMEN': 7.0,
}


def normalize_columns(df):
    """Standardize column names to uppercase stripped."""
    df.columns = [c.strip().upper() for c in df.columns]
    return df


def load_old_ipc(path, label):
    """Load 2001–2013 format IPC files (31 crime columns)."""
    df = pd.read_csv(path, encoding='latin-1', low_memory=False)
    df = normalize_columns(df)
    # Rename state/district columns to unified names
    for col in ['STATE/UT', 'STATES/UTS']:
        if col in df.columns:
            df.rename(columns={col: 'STATE'}, inplace=True)
    if 'DISTRICT' in df.columns:
        pass  # already correct
    if 'YEAR' not in df.columns and 'YEAR' in label:
        df['YEAR'] = int(label)
    print(f"  Loaded {label}: {len(df)} rows")
    return df


def load_new_ipc(path, label):
    """Load 2014 format IPC file (90+ columns)."""
    df = pd.read_csv(path, encoding='latin-1', low_memory=False)
    df = normalize_columns(df)
    for col in ['STATES/UTS', 'STATE/UT']:
        if col in df.columns:
            df.rename(columns={col: 'STATE'}, inplace=True)
    print(f"  Loaded {label}: {len(df)} rows")
    return df


def compute_crime_index(df):
    """Compute weighted crime severity index per row."""
    idx = np.zeros(len(df))
    for crime, weight in SEVERITY_WEIGHTS.items():
        # Try to find matching column (partial match)
        matching = [c for c in df.columns if crime in c and 'TOTAL' not in c]
        for col in matching:
            vals = pd.to_numeric(df[col], errors='coerce').fillna(0)
            idx += vals * weight
    # Also add TOTAL IPC CRIMES with low weight as catch-all
    for col in df.columns:
        if 'TOTAL' in col and 'IPC' in col:
            idx += pd.to_numeric(df[col], errors='coerce').fillna(0) * 0.5
            break
    return idx


def build_unified_df():
    """Merge all datasets into a single clean DataFrame."""
    frames = []

    # 2001–2012
    f1 = load_old_ipc(os.path.join(DATA, 'district_ipc_2001_2012.csv'), '2001-2012')
    frames.append(f1)

    # 2013
    f2 = load_old_ipc(os.path.join(DATA, 'district_ipc_2013.csv'), '2013')
    frames.append(f2)

    # 2014
    f3 = load_new_ipc(os.path.join(DATA, 'district_ipc_2014.csv'), '2014')
    frames.append(f3)

    df = pd.concat(frames, ignore_index=True, sort=False)

    # Ensure core columns exist
    for col in ['STATE', 'DISTRICT', 'YEAR']:
        if col not in df.columns:
            df[col] = 'UNKNOWN'

    df['YEAR'] = pd.to_numeric(df['YEAR'], errors='coerce').fillna(2010).astype(int)
    df['STATE'] = df['STATE'].astype(str).str.strip().str.title()
    df['DISTRICT'] = df['DISTRICT'].astype(str).str.strip().str.title()

    # Compute weighted crime index
    print("\nComputing crime severity index…")
    df['CRIME_INDEX'] = compute_crime_index(df)

    # Time decay — recent crimes matter more
    max_year = df['YEAR'].max()
    df['YEAR_WEIGHT'] = 1 + (df['YEAR'] - df['YEAR'].min()) / max(1, (max_year - df['YEAR'].min()))
    df['WEIGHTED_INDEX'] = df['CRIME_INDEX'] * df['YEAR_WEIGHT']

    print(f"Unified dataset: {len(df)} rows, {len(df.columns)} columns")
    print(f"Crime index range: {df['CRIME_INDEX'].min():.1f} – {df['CRIME_INDEX'].max():.1f}")
    return df


def compute_district_scores(df):
    """Aggregate to district level, compute safety scores."""
    grp = df.groupby(['STATE', 'DISTRICT']).agg(
        CRIME_INDEX_MEAN=('CRIME_INDEX', 'mean'),
        CRIME_INDEX_MAX=('CRIME_INDEX', 'max'),
        WEIGHTED_INDEX_MEAN=('WEIGHTED_INDEX', 'mean'),
        LATEST_YEAR=('YEAR', 'max'),
        DATA_POINTS=('YEAR', 'count'),
    ).reset_index()

    # Use 70% mean + 30% max for aggregate risk
    grp['RAW_RISK'] = 0.7 * grp['CRIME_INDEX_MEAN'] + 0.3 * grp['CRIME_INDEX_MAX']

    # Scale to 0–100 safety score (inverted: high crime = low safety)
    scaler = MinMaxScaler()
    grp['RISK_SCALED'] = scaler.fit_transform(grp[['RAW_RISK']])
    grp['SAFETY_SCORE'] = ((1 - grp['RISK_SCALED']) * 100).round(1)

    return grp, scaler


def train_random_forest(df, grp):
    """Train a Random Forest to predict safety score from crime features."""
    # Build feature matrix from individual year records
    feature_cols = []
    for crime in SEVERITY_WEIGHTS:
        matching = [c for c in df.columns if crime in c and 'TOTAL' not in c]
        feature_cols.extend(matching[:1])  # take first match

    # Remove duplicates
    feature_cols = list(dict.fromkeys(feature_cols))
    feature_cols = [c for c in feature_cols if c in df.columns]

    # Merge safety score target from district aggregates
    df2 = df.merge(
        grp[['STATE', 'DISTRICT', 'SAFETY_SCORE']],
        on=['STATE', 'DISTRICT'],
        how='left'
    ).dropna(subset=['SAFETY_SCORE'])

    X = df2[feature_cols].apply(pd.to_numeric, errors='coerce').fillna(0)
    y = df2['SAFETY_SCORE']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    rf = RandomForestRegressor(
        n_estimators=150,
        max_depth=12,
        min_samples_split=5,
        random_state=42,
        n_jobs=-1
    )
    rf.fit(X_train, y_train)
    y_pred = rf.predict(X_test)

    mse = mean_squared_error(y_test, y_pred)
    r2  = r2_score(y_test, y_pred)
    print(f"\nRandom Forest — RMSE: {mse**0.5:.2f} | R²: {r2:.4f}")

    # Feature importance
    fi = pd.Series(rf.feature_importances_, index=feature_cols).sort_values(ascending=False)
    print("\nTop 10 most important features:")
    print(fi.head(10).to_string())

    return rf, feature_cols


def apply_kmeans(grp):
    """K-Means clustering: 3 safety zones."""
    X = grp[['SAFETY_SCORE']].values
    km = KMeans(n_clusters=3, random_state=42, n_init=10)
    labels = km.fit_predict(X)

    # Map cluster labels to categories based on mean safety score
    cluster_means = {i: grp.loc[labels == i, 'SAFETY_SCORE'].mean() for i in range(3)}
    sorted_clusters = sorted(cluster_means, key=lambda x: cluster_means[x])
    label_map = {sorted_clusters[0]: 'HIGH_RISK', sorted_clusters[1]: 'MODERATE', sorted_clusters[2]: 'SAFE'}
    grp['CLUSTER'] = [label_map[l] for l in labels]
    grp['CLUSTER_ID'] = labels

    dist = grp['CLUSTER'].value_counts()
    print(f"\nK-Means clusters:\n{dist.to_string()}")
    return grp, km


# Known district coordinates for Indian districts (sample — covers major ones)
DISTRICT_COORDS = {
    "Adilabad": [19.664, 78.532], "Anantapur": [14.683, 77.601],
    "Chittoor": [13.217, 79.100], "East Godavari": [17.000, 82.000],
    "Guntur": [16.307, 80.435], "Hyderabad": [17.385, 78.487],
    "Karimnagar": [18.438, 79.129], "Khammam": [17.247, 80.150],
    "Krishna": [16.610, 80.520], "Kurnool": [15.828, 78.037],
    "Mahbubnagar": [16.739, 77.988], "Medak": [18.044, 78.263],
    "Nalgonda": [17.058, 79.267], "Nellore": [14.442, 79.986],
    "Nizamabad": [18.672, 78.094], "Prakasam": [15.338, 79.512],
    "Ranga Reddy": [17.360, 78.488], "Srikakulam": [18.298, 83.898],
    "Visakhapatnam": [17.686, 83.218], "Vizianagaram": [18.117, 83.397],
    "Warangal": [17.977, 79.600], "West Godavari": [16.917, 81.333],
    "Y.S.R.": [14.467, 78.822], "Kamrup": [26.144, 91.737],
    "Guwahati": [26.144, 91.737], "Patna": [25.594, 85.138],
    "Gaya": [24.797, 85.012], "Muzaffarpur": [26.119, 85.391],
    "Raipur": [21.251, 81.630], "Bilaspur": [22.087, 82.148],
    "Durg": [21.190, 81.283], "New Delhi": [28.613, 77.209],
    "North West Delhi": [28.700, 77.100], "South Delhi": [28.500, 77.200],
    "Ahmedabad": [23.022, 72.571], "Surat": [21.170, 72.831],
    "Vadodara": [22.307, 73.181], "Rajkot": [22.303, 70.802],
    "Ambala": [30.376, 76.776], "Faridabad": [28.408, 77.313],
    "Gurgaon": [28.459, 77.026], "Hisar": [29.154, 75.722],
    "Shimla": [31.104, 77.173], "Srinagar": [34.083, 74.797],
    "Jammu": [32.733, 74.872], "Ranchi": [23.344, 85.310],
    "Dhanbad": [23.795, 86.430], "Bokaro": [23.667, 85.999],
    "Jamshedpur": [22.805, 86.203], "Bengaluru": [12.972, 77.594],
    "Bangalore Urban": [12.972, 77.594], "Mysuru": [12.295, 76.640],
    "Mysore": [12.295, 76.640], "Mangaluru": [12.864, 74.843],
    "Hubli-Dharwad": [15.360, 75.124], "Belagavi": [15.849, 74.504],
    "Thrissur": [10.527, 76.214], "Kozhikode": [11.258, 75.780],
    "Thiruvananthapuram": [8.524, 76.936], "Ernakulam": [10.000, 76.304],
    "Bhopal": [23.259, 77.412], "Indore": [22.719, 75.857],
    "Gwalior": [26.218, 78.182], "Jabalpur": [23.181, 79.987],
    "Mumbai": [19.076, 72.878], "Pune": [18.520, 73.856],
    "Nagpur": [21.145, 79.088], "Thane": [19.218, 72.978],
    "Nashik": [19.997, 73.791], "Aurangabad": [19.877, 75.343],
    "Imphal": [24.817, 93.937], "Shillong": [25.578, 91.883],
    "Aizawl": [23.727, 92.718], "Bhubaneswar": [20.296, 85.825],
    "Cuttack": [20.462, 85.883], "Amritsar": [31.634, 74.872],
    "Ludhiana": [30.901, 75.857], "Jalandhar": [31.326, 75.576],
    "Jaipur": [26.912, 75.787], "Jodhpur": [26.294, 73.016],
    "Kota": [25.180, 75.839], "Ajmer": [26.452, 74.638],
    "Chennai": [13.083, 80.270], "Coimbatore": [11.017, 76.957],
    "Madurai": [9.925, 78.120], "Tiruchirappalli": [10.797, 78.687],
    "Lucknow": [26.846, 80.946], "Kanpur": [26.449, 80.331],
    "Agra": [27.177, 78.008], "Varanasi": [25.317, 82.974],
    "Allahabad": [25.435, 81.847], "Meerut": [28.980, 77.706],
    "Dehradun": [30.316, 78.031], "Haridwar": [29.946, 78.163],
    "Kolkata": [22.572, 88.363], "Howrah": [22.585, 88.263],
    "Darjeeling": [27.041, 88.263], "Midnapore": [22.424, 87.318],
}


def export_safety_json(grp):
    """Export district safety scores as JSON for the API."""
    result = {}
    for _, row in grp.iterrows():
        key = f"{row['STATE']}|{row['DISTRICT']}"
        district_name = row['DISTRICT']
        state_name    = row['STATE']

        # Find coordinates
        coords = None
        for name, coord in DISTRICT_COORDS.items():
            if name.lower() in district_name.lower() or district_name.lower() in name.lower():
                coords = coord
                break

        result[key] = {
            'state':        state_name,
            'district':     district_name,
            'safety_score': float(row['SAFETY_SCORE']),
            'cluster':      row['CLUSTER'],
            'crime_index':  round(float(row['CRIME_INDEX_MEAN']), 2),
            'data_points':  int(row['DATA_POINTS']),
            'lat':          coords[0] if coords else None,
            'lng':          coords[1] if coords else None,
        }

    out_path = os.path.join(OUT, 'safety_scores.json')
    with open(out_path, 'w') as f:
        json.dump(result, f, indent=2)
    print(f"\nExported {len(result)} district scores -> {out_path}")

    # Also export top-30 hotspots (lowest safety scores WITH coordinates)
    hotspots = [v for v in result.values() if v['lat'] is not None]
    hotspots.sort(key=lambda x: x['safety_score'])
    hotspots_path = os.path.join(OUT, 'hotspots.json')
    with open(hotspots_path, 'w') as f:
        json.dump(hotspots[:30], f, indent=2)
    print(f"Exported top 30 hotspots -> {hotspots_path}")

    # Also export all districts with coords for heatmap
    heatmap_data = [
        {'lat': v['lat'], 'lng': v['lng'], 'score': v['safety_score'],
         'district': v['district'], 'state': v['state'], 'cluster': v['cluster']}
        for v in result.values() if v['lat'] is not None
    ]
    heatmap_path = os.path.join(OUT, 'heatmap_data.json')
    with open(heatmap_path, 'w') as f:
        json.dump(heatmap_data, f, indent=2)
    print(f"Exported {len(heatmap_data)} heatmap points -> {heatmap_path}")

    return result


def main():
    print("=" * 60)
    print("  Raksha Map — ML Safety Score Training")
    print("=" * 60)

    # 1. Load & merge
    print("\n[1/5] Loading datasets…")
    df = build_unified_df()

    # 2. Compute district scores
    print("\n[2/5] Computing district safety scores…")
    grp, scaler = compute_district_scores(df)
    print(f"Districts processed: {len(grp)}")
    print(f"Safety score range: {grp['SAFETY_SCORE'].min():.1f} – {grp['SAFETY_SCORE'].max():.1f}")

    # 3. Train Random Forest
    print("\n[3/5] Training Random Forest model…")
    rf, feature_cols = train_random_forest(df, grp)

    # 4. K-Means clustering
    print("\n[4/5] Applying K-Means clustering…")
    grp, km = apply_kmeans(grp)

    # Show some sample outputs
    print("\nSample district scores (sorted by safety):")
    sample = grp[grp['DISTRICT'].apply(
        lambda d: any(k.lower() in d.lower() for k in DISTRICT_COORDS)
    )].sort_values('SAFETY_SCORE')
    print(sample[['STATE', 'DISTRICT', 'SAFETY_SCORE', 'CLUSTER']].head(15).to_string(index=False))

    # 5. Export
    print("\n[5/5] Exporting model and data…")
    joblib.dump(rf, os.path.join(OUT, 'rf_model.pkl'))
    joblib.dump(scaler, os.path.join(OUT, 'scaler.pkl'))
    joblib.dump(feature_cols, os.path.join(OUT, 'feature_cols.pkl'))
    joblib.dump(km, os.path.join(OUT, 'kmeans.pkl'))
    export_safety_json(grp)

    print("\n" + "=" * 60)
    print("  Training Complete!")
    print("  Model saved to: ml/model/")
    print("  Run: python api.py  to start the prediction API")
    print("=" * 60)


if __name__ == '__main__':
    main()
