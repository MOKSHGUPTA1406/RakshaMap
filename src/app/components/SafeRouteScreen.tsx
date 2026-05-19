import { useState } from 'react';
import { ArrowLeft, MapPin, Navigation, Clock, Shield, Loader, AlertTriangle } from 'lucide-react';

const API = 'http://localhost:5000';
const ML  = 'http://localhost:5001';

export function SafeRouteScreen({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const [destination, setDestination] = useState('');
  const [loading, setLoading]         = useState(false);
  const [route, setRoute]             = useState<any>(null);
  const [mlRisk, setMlRisk]           = useState<any>(null);
  const [error, setError]             = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const getLocation = (): Promise<{ lat: number; lng: number }> =>
    new Promise((res, rej) =>
      navigator.geolocation?.getCurrentPosition(
        (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
        rej,
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      ) ?? rej(new Error('Geolocation unavailable'))
    );

  const handleFindRoute = async () => {
    if (!destination.trim()) return;
    setLoading(true);
    setError('');
    setRoute(null);

    try {
      // Get source
      let src = userLocation;
      if (!src) {
        src = await getLocation();
        setUserLocation(src);
      }

      // Geocode destination using Nominatim (free)
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(destination)}&format=json&limit=1`
      );
      const geoData = await geoRes.json();
      if (!geoData.length) throw new Error('Destination not found. Try a more specific location.');

      const dest = { lat: parseFloat(geoData[0].lat), lng: parseFloat(geoData[0].lon) };

      // Get real route from backend (ORS)
      const routeRes = await fetch(`${API}/api/safe-route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceLat: src.lat, sourceLng: src.lng,
          destLat: dest.lat, destLng: dest.lng,
        }),
      }).then(r => r.json());

      // ML risk for destination area
      const riskRes = await fetch(`${ML}/api/nearby-risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: dest.lat, lng: dest.lng }),
      }).then(r => r.json()).catch(() => null);

      setRoute({ ...routeRes, dest, src, destName: geoData[0].display_name });
      setMlRisk(riskRes);
    } catch (e: any) {
      setError(e.message || 'Route calculation failed');
    } finally {
      setLoading(false);
    }
  };

  const clusterColor = (c?: string) =>
    c === 'HIGH_RISK' ? '#E63946' : c === 'MODERATE' ? '#F4A261' : '#2A9D8F';

  const routeScore = mlRisk?.safety_score;

  return (
    <div className="w-full h-full bg-[#0d0d0f] flex flex-col">
      {/* Header */}
      <div className="bg-[#16161a] border-b border-white/8 p-4 flex items-center gap-3">
        <button onClick={() => onNavigate('home')}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 active:scale-95 transition-transform"
          aria-label="Go back">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="font-bold text-white text-lg">Safe Route</h1>
      </div>

      {/* Route Visual */}
      <div className="flex-1 relative bg-gradient-to-b from-[#0d0d0f] to-[#16161a] overflow-hidden">
        {route ? (
          <>
            {/* Route viz SVG */}
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 360 500">
              {/* High-risk segments dashed */}
              {mlRisk?.cluster === 'HIGH_RISK' && (
                <path d="M 180 420 Q 210 360, 230 300" stroke="#E63946" strokeWidth="5"
                  fill="none" strokeDasharray="10,6" opacity="0.5" />
              )}
              {/* Main safe route */}
              <path d="M 180 420 Q 140 370, 100 310 Q 70 260, 110 200 Q 150 150, 185 100"
                stroke="#2A9D8F" strokeWidth="7" fill="none"
                style={{ filter: 'drop-shadow(0 0 8px rgba(42,157,143,.5))' }} />
              {/* Waypoints */}
              {[310, 200].map((y, i) => (
                <circle key={i} cx={i === 0 ? 100 : 110} cy={y} r={5}
                  fill="#2A9D8F" opacity="0.8" />
              ))}
              {/* Start */}
              <circle cx="180" cy="420" r="12" fill="#6c63ff" stroke="white" strokeWidth="3" />
              {/* End */}
              <circle cx="185" cy="100" r="12" fill="#E63946" stroke="white" strokeWidth="3" />
            </svg>

            {/* Info Cards */}
            <div className="absolute top-4 left-4 right-4 space-y-2">
              {/* Safety Score */}
              <div className="bg-[rgba(22,22,26,0.95)] backdrop-blur-xl rounded-2xl p-4 border border-white/8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5" style={{ color: clusterColor(mlRisk?.cluster) }} />
                    <span className="font-bold text-white text-sm">Route Safety Analysis</span>
                  </div>
                  {routeScore !== undefined && (
                    <div className="px-3 py-1 rounded-full" style={{ background: `${clusterColor(mlRisk?.cluster)}22` }}>
                      <span className="text-sm font-black" style={{ color: clusterColor(mlRisk?.cluster) }}>
                        {Math.round(routeScore)}/100
                      </span>
                    </div>
                  )}
                </div>
                {mlRisk?.district && (
                  <p className="text-xs text-[#8a8a99] mt-1">Destination: {mlRisk.district} ({mlRisk.cluster})</p>
                )}
              </div>

              {/* Route Metrics */}
              <div className="bg-[rgba(22,22,26,0.95)] backdrop-blur-xl rounded-2xl p-3 border border-white/8 flex items-center justify-around">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#8a8a99]" />
                  <span className="text-white text-sm font-semibold">
                    {route.duration ? `${Math.round(route.duration / 60)} min` : '—'}
                  </span>
                </div>
                <div className="w-px h-6 bg-white/10" />
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#8a8a99]" />
                  <span className="text-white text-sm font-semibold">
                    {route.distance ? `${(route.distance / 1000).toFixed(1)} km` : '—'}
                  </span>
                </div>
                <div className="w-px h-6 bg-white/10" />
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#8a8a99]" />
                  <span className="text-xs text-[#8a8a99] max-w-[80px] truncate">
                    {route.destName?.split(',')[0] || destination}
                  </span>
                </div>
              </div>
            </div>

            {/* High-risk warning */}
            {mlRisk?.cluster === 'HIGH_RISK' && (
              <div className="absolute bottom-36 left-4 right-4">
                <div className="bg-[#E63946]/10 border border-[#E63946]/30 rounded-2xl p-3 flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#E63946] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-[#E63946]">High-Risk Destination</p>
                    <p className="text-xs text-white/60 mt-0.5">
                      NCRB data indicates elevated crime in {mlRisk.district}. Stay alert.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-[#555565]">
            {loading
              ? <><Loader className="w-8 h-8 animate-spin text-[#6c63ff]" /><p className="text-sm">Calculating safe route…</p></>
              : <><Navigation className="w-10 h-10" /><p className="text-sm">Enter destination to find safest path</p></>}
          </div>
        )}
      </div>

      {/* Input + Button */}
      <div className="bg-[#16161a] border-t border-white/8 p-4 space-y-3">
        <div className="flex items-center gap-3 bg-[#0d0d0f] rounded-2xl p-3 border border-[#6c63ff]/30">
          <div className="w-3 h-3 rounded-full bg-[#6c63ff]" />
          <span className="text-sm text-[#8a8a99]">
            {userLocation ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}` : 'Current Location'}
          </span>
        </div>

        <div className="flex items-center gap-3 bg-[#0d0d0f] rounded-2xl p-3 border border-white/8">
          <MapPin className="w-5 h-5 text-[#E63946]" />
          <input type="text" value={destination} onChange={(e) => setDestination(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleFindRoute()}
            className="flex-1 bg-transparent outline-none text-white placeholder-[#555565] text-sm"
            placeholder="Enter destination (e.g. Connaught Place, Delhi)" />
        </div>

        {error && <p className="text-xs text-[#E63946] px-1">{error}</p>}

        <button onClick={handleFindRoute} disabled={!destination || loading}
          className={`w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2
            ${destination && !loading
              ? 'bg-[#2A9D8F] text-white active:scale-[0.98] shadow-lg shadow-[#2A9D8F]/25'
              : 'bg-white/8 text-[#555565] cursor-not-allowed'}`}>
          {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Shield className="w-5 h-5" />}
          {route ? 'Start Navigation' : loading ? 'Calculating…' : 'Find Safe Route'}
        </button>
      </div>
    </div>
  );
}
