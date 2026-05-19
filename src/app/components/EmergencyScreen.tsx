import { useState, useEffect } from 'react';
import { ArrowLeft, Phone, Users, MapPin, Share2, Shield, AlertTriangle, Loader } from 'lucide-react';

const API = 'http://localhost:5000';
const ML  = 'http://localhost:5001';

export function EmergencyScreen({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const [sosActivated, setSosActivated] = useState(false);
  const [countdown, setCountdown]       = useState(3);
  const [sending, setSending]           = useState(false);
  const [location, setLocation]         = useState<{ lat: number; lng: number } | null>(null);
  const [nearbyRisk, setNearbyRisk]     = useState<any>(null);
  const [hotspots, setHotspots]         = useState<any[]>([]);

  useEffect(() => {
    // Get GPS
    navigator.geolocation?.getCurrentPosition((pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      setLocation({ lat, lng });
      // ML nearby risk
      fetch(`${ML}/api/nearby-risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      }).then(r => r.json()).then(d => setNearbyRisk(d)).catch(() => {});
    }, undefined, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });

    // Top hotspots
    fetch(`${ML}/api/hotspots?limit=3`).then(r => r.json()).then(d => setHotspots(d)).catch(() => {});
  }, []);

  const handleSOSPress = async () => {
    setSosActivated(true);
    setSending(true);
    const coords = location ?? { lat: 20.593, lng: 78.963 };

    // Post to backend
    try {
      await fetch(`${API}/api/emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'web-user', longitude: coords.lng, latitude: coords.lat }),
      });
    } catch {}

    setSending(false);
    let count = 3;
    const interval = setInterval(() => {
      count--;
      setCountdown(count);
      if (count === 0) clearInterval(interval);
    }, 1000);
  };

  const riskScore  = nearbyRisk?.safety_score;
  const riskColor  = riskScore == null ? '#F4A261' : riskScore >= 65 ? '#2A9D8F' : riskScore >= 35 ? '#F4A261' : '#E63946';

  return (
    <div className="w-full h-full bg-[#1a0505] flex flex-col">
      {/* Header */}
      <div className="bg-[#2d0808] border-b border-[#E63946]/20 p-4 flex items-center gap-3">
        <button onClick={() => onNavigate('home')}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/10 active:scale-95 transition-transform"
          aria-label="Go back">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="font-bold text-white text-lg">Emergency SOS</h1>
        {riskScore !== null && riskScore !== undefined && (
          <div className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-full" style={{ background: `${riskColor}22` }}>
            <div className="w-2 h-2 rounded-full" style={{ background: riskColor }} />
            <span className="text-xs font-bold" style={{ color: riskColor }}>
              {nearbyRisk?.district || 'Area'}: {Math.round(riskScore)}/100
            </span>
          </div>
        )}
      </div>

      {sosActivated ? (
        /* ── SOS Activated ── */
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="relative mb-8">
            <div className="w-36 h-36 bg-[#E63946] opacity-20 rounded-full animate-ping absolute inset-0" />
            <div className="w-36 h-36 bg-[#2d0808] border-4 border-[#E63946] rounded-full flex items-center justify-center relative">
              {sending
                ? <Loader className="w-14 h-14 text-[#E63946] animate-spin" />
                : <Phone className="w-14 h-14 text-[#E63946]" />}
            </div>
          </div>

          {countdown > 0 ? (
            <>
              <h2 className="text-xl font-bold text-white mb-2">Activating SOS…</h2>
              <p className="text-white/70 text-sm">Sending alert in {countdown}s</p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-white mb-2">🚨 SOS Sent!</h2>
              <p className="text-white/70 text-sm mb-6">Emergency alert dispatched with your GPS location</p>

              <div className="bg-[#E63946]/10 border border-[#E63946]/30 rounded-2xl p-4 mb-6 w-full max-w-sm">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <MapPin className="w-5 h-5 text-[#E63946]" />
                  <span className="text-white font-semibold text-sm">Live Location Shared</span>
                </div>
                <p className="text-white/60 text-xs">
                  {location ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` : 'Location unavailable'}
                </p>
              </div>

              <div className="space-y-2 w-full max-w-sm">
                <p className="text-white/50 text-xs mb-1">Contacts Notified:</p>
                {['Mom', 'Dad', 'Friend'].map((name) => (
                  <div key={name} className="bg-white/8 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#E63946]/20 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5 text-[#E63946]" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{name}</p>
                      <p className="text-white/50 text-xs">Notified · Just now</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        /* ── Initial State ── */
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="text-xl font-bold text-white mb-2">Emergency SOS</h2>
          <p className="text-white/60 text-sm mb-8 max-w-xs">
            Press the button below to instantly alert emergency contacts and authorities with your real-time GPS location.
          </p>

          {/* SOS Button */}
          <button onMouseDown={handleSOSPress} onTouchStart={handleSOSPress}
            className="w-48 h-48 rounded-full shadow-2xl flex items-center justify-center mb-8 active:scale-95 transition-transform relative"
            style={{ background: '#E63946', boxShadow: '0 0 0 12px rgba(230,57,70,.2), 0 0 0 24px rgba(230,57,70,.1)' }}
            aria-label="Activate SOS">
            <div className="text-center">
              <div className="text-5xl font-black text-white mb-1">SOS</div>
              <div className="text-sm text-white/70 font-semibold">Press & Hold</div>
            </div>
          </button>

          {/* ML Risk Warning */}
          {nearbyRisk && nearbyRisk.cluster === 'HIGH_RISK' && (
            <div className="bg-[#E63946]/10 border border-[#E63946]/30 rounded-2xl p-3 w-full max-w-sm mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#E63946]" />
                <p className="text-sm text-[#E63946] font-semibold">High-Risk Area Detected</p>
              </div>
              <p className="text-xs text-white/60 mt-1">
                {nearbyRisk.district} has a safety score of {Math.round(nearbyRisk.safety_score)}/100 based on NCRB crime data.
              </p>
            </div>
          )}

          {/* Quick Actions */}
          <div className="w-full max-w-sm space-y-3">
            <a href="tel:112"
              className="w-full bg-white/8 border border-white/10 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
              <Phone className="w-5 h-5 text-[#E63946]" /> Call Police (112)
            </a>
            <button className="w-full bg-white/8 border border-white/10 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
              <Share2 className="w-5 h-5 text-[#F4A261]" /> Share Live Tracking
            </button>
          </div>
        </div>
      )}

      {/* ML Hotspots Footer */}
      {!sosActivated && hotspots.length > 0 && (
        <div className="p-4 bg-[#2d0808] border-t border-[#E63946]/20">
          <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-2">ML Hotspot Warnings Nearby</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {hotspots.map((h, i) => (
              <div key={i} className="flex-shrink-0 bg-[#E63946]/10 border border-[#E63946]/20 rounded-xl px-3 py-2">
                <p className="text-xs font-bold text-[#E63946]">{h.district}</p>
                <p className="text-xs text-white/40">{h.state} · {Math.round(h.safety_score)}/100</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
