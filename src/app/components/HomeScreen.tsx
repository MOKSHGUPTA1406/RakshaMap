import { useState, useEffect, useRef } from 'react';
import { Search, AlertTriangle, MapPin, Shield, Activity, RefreshCw } from 'lucide-react';

const API = 'http://localhost:5000';
const ML  = 'http://localhost:5001';

// Cluster color mapping
const CLUSTER_STYLE: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  SAFE:      { bg: 'bg-[#2A9D8F]/10', text: 'text-[#2A9D8F]', dot: '#2A9D8F', label: 'Safe' },
  MODERATE:  { bg: 'bg-[#F4A261]/10', text: 'text-[#F4A261]', dot: '#F4A261', label: 'Moderate' },
  HIGH_RISK: { bg: 'bg-[#E63946]/10', text: 'text-[#E63946]', dot: '#E63946', label: 'High Risk' },
};

const TYPE_ICONS: Record<string, string> = {
  Harassment: '😰', Theft: '🔓', 'Unlit Area': '🌑',
  'Road Hazard': '⚠️', 'Suspicious Activity': '👁️', Other: '📌',
};

export function HomeScreen({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<any>(null);
  const heatLayer  = useRef<any>(null);
  const markersLayer = useRef<any>(null);

  const [mlScore, setMlScore] = useState<number | null>(null);
  const [mlCluster, setMlCluster] = useState('MODERATE');
  const [incidents, setIncidents] = useState<any[]>([]);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [nearestDistrict, setNearestDistrict] = useState('');

  useEffect(() => {
    initMap();
    loadData();
  }, []);

  function initMap() {
    if (leafletMap.current || !mapRef.current) return;
    // Dynamically load Leaflet (already in web-dashboard CDN; use dynamic import pattern)
    const L = (window as any).L;
    if (!L) return;

    const map = L.map(mapRef.current, { zoomControl: false }).setView([20.59, 78.96], 5);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© CARTO © OpenStreetMap',
      subdomains: 'abcd', maxZoom: 19,
    }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);
    leafletMap.current = map;

    // Try geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        map.flyTo([lat, lng], 13, { duration: 1.5 });

        // User dot
        const userIcon = L.divIcon({
          className: '',
          html: `<div style="width:16px;height:16px;border-radius:50%;background:#007AFF;border:3px solid #fff;box-shadow:0 0 12px rgba(0,122,255,.7)"></div>`,
          iconSize: [16, 16], iconAnchor: [8, 8],
        });
        L.marker([lat, lng], { icon: userIcon }).bindPopup('<b>📍 You are here</b>').addTo(map);

        // Nearby risk from ML
        fetchNearbyRisk(lat, lng);
      }, (err) => {
        console.warn("Geolocation error:", err);
      }, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      const [incRes, heatRes] = await Promise.all([
        fetch(`${API}/api/incidents`).then(r => r.json()).catch(() => []),
        fetch(`${ML}/api/heatmap`).then(r => r.json()).catch(() => []),
      ]);
      setIncidents(Array.isArray(incRes) ? incRes : []);
      setHeatmapData(Array.isArray(heatRes) ? heatRes : []);
      renderOnMap(incRes, heatRes);
    } finally {
      setLoading(false);
    }
  }

  async function fetchNearbyRisk(lat: number, lng: number) {
    try {
      const data = await fetch(`${ML}/api/nearby-risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      }).then(r => r.json());
      if (data.safety_score !== undefined) {
        setMlScore(data.safety_score);
        setMlCluster(data.cluster || 'MODERATE');
        setNearestDistrict(data.district || '');
      }
    } catch {}
  }

  function renderOnMap(incidentList: any[], heatData: any[]) {
    const L = (window as any).L;
    if (!L || !leafletMap.current) return;

    markersLayer.current?.clearLayers();
    if (heatLayer.current) { leafletMap.current.removeLayer(heatLayer.current); }

    // Heatmap from ML data
    if (heatData.length > 0) {
      const pts = heatData.map((d: any) => [d.lat, d.lng, (100 - d.score) / 100]);
      heatLayer.current = (L as any).heatLayer(pts, {
        radius: 40, blur: 25,
        gradient: { 0.2: '#6c63ff', 0.5: '#ff9500', 0.9: '#ff3b30' },
      }).addTo(leafletMap.current);
    }

    // Incident markers
    const colors: Record<string, string> = {
      Harassment: '#FF3B30', Theft: '#FF9500', 'Unlit Area': '#FFCC00',
      'Road Hazard': '#34C759', 'Suspicious Activity': '#5AC8FA', Other: '#6C63FF',
    };
    incidentList.forEach((inc: any) => {
      const [lng, lat] = inc.location?.coordinates || [];
      if (!lat || !lng) return;
      const color = colors[inc.type] || '#6C63FF';
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:20px;height:20px;border-radius:50%;background:${color};border:3px solid rgba(255,255,255,.85);box-shadow:0 2px 8px rgba(0,0,0,.5)"></div>`,
        iconSize: [20, 20], iconAnchor: [10, 10],
      });
      L.marker([lat, lng], { icon })
        .bindPopup(`<div style="font-family:Inter,sans-serif"><b>${TYPE_ICONS[inc.type] || '📌'} ${inc.type}</b><br><span style="color:#888;font-size:12px">${inc.description || ''}</span></div>`)
        .addTo(markersLayer.current);
    });
  }

  const style = CLUSTER_STYLE[mlCluster] || CLUSTER_STYLE.MODERATE;
  const score = mlScore !== null ? Math.round(mlScore) : null;

  return (
    <div className="relative w-full h-full bg-[#0d0d0f] overflow-hidden flex flex-col">

      {/* MAP — needs Leaflet loaded globally */}
      <div ref={mapRef} className="absolute inset-0" style={{ zIndex: 0 }} />

      {/* Top Search Bar */}
      <div className="absolute top-0 left-0 right-0 z-20 p-3">
        <div className="bg-[rgba(22,22,26,0.95)] backdrop-blur-lg rounded-2xl shadow-xl p-3 flex items-center gap-3 border border-white/8">
          <Search className="w-5 h-5 text-[#8a8a99]" />
          <input type="text" placeholder="Search district for safety score…"
            className="flex-1 outline-none bg-transparent text-white placeholder-[#555565] text-sm" />
          {loading && <RefreshCw className="w-4 h-4 text-[#6c63ff] animate-spin" />}
        </div>
      </div>

      {/* ML Safety Badge */}
      {score !== null && (
        <div className="absolute top-20 left-3 right-3 z-20">
          <div className={`${style.bg} backdrop-blur-lg rounded-2xl p-3 flex items-center justify-between border border-white/10`}>
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5" style={{ color: style.dot }} />
              <div>
                <p className="text-white text-sm font-semibold">
                  {nearestDistrict || 'Your Area'} — ML Safety Score
                </p>
                <p className={`text-xs font-medium ${style.text}`}>{style.label} Zone</p>
              </div>
            </div>
            <div className="text-right">
              <p className={`text-2xl font-black ${style.text}`}>{score}</p>
              <p className="text-xs text-[#8a8a99]">/ 100</p>
            </div>
          </div>
        </div>
      )}

      {/* FABs */}
      <div className="absolute bottom-36 right-4 z-20 flex flex-col gap-3">
        <button onClick={() => onNavigate('report')}
          className="w-14 h-14 bg-[rgba(22,22,26,0.95)] backdrop-blur-lg rounded-2xl shadow-xl flex items-center justify-center border border-white/10 active:scale-95 transition-transform"
          aria-label="Report incident">
          <AlertTriangle className="w-6 h-6 text-[#FF9500]" />
        </button>
        <button onClick={loadData}
          className="w-14 h-14 bg-[rgba(22,22,26,0.95)] backdrop-blur-lg rounded-2xl shadow-xl flex items-center justify-center border border-white/10 active:scale-95 transition-transform"
          aria-label="Refresh">
          <RefreshCw className="w-5 h-5 text-[#6c63ff]" />
        </button>
      </div>

      {/* SOS */}
      <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-20">
        <button onClick={() => onNavigate('emergency')}
          className="w-20 h-20 bg-[#E63946] rounded-full shadow-2xl flex items-center justify-center active:scale-95 transition-transform"
          style={{ boxShadow: '0 0 0 6px rgba(230,57,70,.25)' }}
          aria-label="Emergency SOS">
          <Shield className="w-10 h-10 text-white" />
        </button>
      </div>

      {/* Bottom Sheet */}
      <div className={`absolute bottom-0 left-0 right-0 bg-[rgba(22,22,26,0.97)] backdrop-blur-xl rounded-t-3xl z-30 transition-all duration-300 border-t border-white/8 ${sheetExpanded ? 'h-72' : 'h-28'}`}>
        <div className="p-4">
          <button onClick={() => setSheetExpanded(!sheetExpanded)}
            className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-3 block" />

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#6c63ff]" />
              <div>
                <h3 className="font-semibold text-white text-sm">Nearby Incidents</h3>
                <p className="text-xs text-[#8a8a99]">{incidents.length} reported</p>
              </div>
            </div>
            {score !== null && (
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${style.bg}`}>
                <div className="w-2 h-2 rounded-full" style={{ background: style.dot }} />
                <span className={`text-sm font-bold ${style.text}`}>{score}%</span>
              </div>
            )}
          </div>

          {sheetExpanded && (
            <div className="space-y-2 overflow-y-auto max-h-40">
              {incidents.length === 0 ? (
                <p className="text-xs text-[#555565] text-center py-4">No incidents yet</p>
              ) : incidents.slice(-5).reverse().map((inc: any, i: number) => (
                <div key={i} className="flex items-start gap-3 p-2.5 bg-white/5 rounded-xl">
                  <span className="text-lg">{TYPE_ICONS[inc.type] || '📌'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{inc.type}</p>
                    <p className="text-xs text-[#8a8a99] truncate">{inc.description}</p>
                  </div>
                </div>
              ))}
              <button onClick={() => onNavigate('route')}
                className="w-full bg-[#6c63ff] text-white py-2.5 rounded-xl text-sm font-semibold mt-2 active:scale-[0.98] transition-transform">
                Find Safe Route
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
