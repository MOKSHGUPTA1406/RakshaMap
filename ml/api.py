"""
Raksha Map — ML Flask API
==========================
Serves safety score predictions from the trained model.
Endpoints:
  GET  /health                    → Status check
  GET  /api/hotspots              → Top 30 high-risk districts
  GET  /api/heatmap               → All districts with coordinates for heatmap
  POST /api/predict               → Safety score for a district name
  GET  /api/district?name=...     → Lookup by district name
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import os
import joblib
import numpy as np

app = Flask(__name__)
CORS(app, origins='*')

BASE  = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(BASE, 'model')

# ── Load pre-computed data ────────────────────────────────
def load_json(name):
    path = os.path.join(MODEL, name)
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return {}

safety_scores = load_json('safety_scores.json')
hotspots      = load_json('hotspots.json')
heatmap_data  = load_json('heatmap_data.json')

# ── Load ML model (optional, for dynamic predictions) ─────
rf_model     = None
feature_cols = None
try:
    rf_model     = joblib.load(os.path.join(MODEL, 'rf_model.pkl'))
    feature_cols = joblib.load(os.path.join(MODEL, 'feature_cols.pkl'))
    print("Random Forest model loaded successfully")
except Exception as e:
    print(f"Model not loaded: {e} - run train_model.py first")


def find_district(name):
    """Fuzzy lookup of district name in safety_scores."""
    name_lower = name.lower().strip()
    # Exact match
    for key, val in safety_scores.items():
        if val['district'].lower() == name_lower:
            return val
    # Partial match
    for key, val in safety_scores.items():
        if name_lower in val['district'].lower() or val['district'].lower() in name_lower:
            return val
    return None


@app.route('/health')
def health():
    return jsonify({
        'status': 'ok',
        'districts_loaded': len(safety_scores),
        'hotspots_loaded': len(hotspots),
        'model_loaded': rf_model is not None,
        'service': 'Raksha Map ML API'
    })


@app.route('/api/hotspots', methods=['GET'])
def get_hotspots():
    """Return top N high-risk districts (lowest safety score)."""
    limit = int(request.args.get('limit', 20))
    return jsonify(hotspots[:limit])


@app.route('/api/heatmap', methods=['GET'])
def get_heatmap():
    """Return all district coordinates + safety scores for map heatmap."""
    return jsonify(heatmap_data)


@app.route('/api/district', methods=['GET'])
def get_district():
    """Look up safety data for a specific district."""
    name = request.args.get('name', '').strip()
    if not name:
        return jsonify({'error': 'Provide ?name=DistrictName'}), 400

    result = find_district(name)
    if result:
        return jsonify(result)

    # Return a default moderate score if not found
    return jsonify({
        'district': name,
        'state': 'Unknown',
        'safety_score': 50.0,
        'cluster': 'MODERATE',
        'crime_index': 0,
        'message': 'District not found in dataset — returning default score'
    })


@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Predict safety score for a district.
    Body: { "district": "Bangalore Urban" }
      or  { "features": { "MURDER": 10, "RAPE": 5, ... } } for dynamic prediction
    """
    data = request.get_json(force=True, silent=True) or {}

    # If district name given — lookup pre-computed score
    if 'district' in data:
        result = find_district(data['district'])
        if result:
            return jsonify({**result, 'source': 'precomputed'})

    # If raw features given — use model for dynamic prediction
    if 'features' in data and rf_model is not None:
        feats = data['features']
        X = np.array([[feats.get(col, 0) for col in feature_cols]])
        score = float(rf_model.predict(X)[0])
        score = max(0.0, min(100.0, score))
        cluster = 'SAFE' if score >= 65 else ('MODERATE' if score >= 35 else 'HIGH_RISK')
        return jsonify({
            'safety_score': round(score, 1),
            'cluster': cluster,
            'source': 'model_prediction'
        })

    return jsonify({'safety_score': 50.0, 'cluster': 'MODERATE', 'source': 'default'})


@app.route('/api/nearby-risk', methods=['POST'])
def nearby_risk():
    """
    Given lat/lng, find the nearest known district and return its safety score.
    Body: { "lat": 28.6, "lng": 77.2 }
    """
    data = request.get_json(force=True, silent=True) or {}
    lat  = float(data.get('lat', 28.613))
    lng  = float(data.get('lng', 77.209))

    # Find closest district with known coordinates
    best = None
    best_dist = float('inf')
    for val in safety_scores.values():
        if val.get('lat') and val.get('lng'):
            d = ((val['lat'] - lat)**2 + (val['lng'] - lng)**2) ** 0.5
            if d < best_dist:
                best_dist = d
                best = val

    if best:
        return jsonify({**best, 'distance_deg': round(best_dist, 4)})

    return jsonify({'safety_score': 50.0, 'cluster': 'MODERATE', 'message': 'No nearby district found'})


@app.route('/api/stats', methods=['GET'])
def stats():
    """Summary statistics about the dataset."""
    if not safety_scores:
        return jsonify({'error': 'No data loaded — run train_model.py first'}), 503

    scores = [v['safety_score'] for v in safety_scores.values()]
    clusters = {}
    for v in safety_scores.values():
        c = v.get('cluster', 'UNKNOWN')
        clusters[c] = clusters.get(c, 0) + 1

    return jsonify({
        'total_districts': len(scores),
        'avg_safety_score': round(sum(scores) / len(scores), 1),
        'min_safety_score': round(min(scores), 1),
        'max_safety_score': round(max(scores), 1),
        'cluster_distribution': clusters,
    })


if __name__ == '__main__':
    port = int(os.environ.get('ML_PORT', 5001))
    print(f"Raksha Map ML API starting on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=False)
