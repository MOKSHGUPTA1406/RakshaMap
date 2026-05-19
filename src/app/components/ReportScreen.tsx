import { useState, useEffect } from 'react';
import { ArrowLeft, AlertTriangle, Flame, User, Eye, MapPin, CheckCircle, Loader } from 'lucide-react';

const API = 'http://localhost:5000';

const INCIDENT_TYPES = [
  { id: 'Harassment',          label: 'Harassment',          icon: User,          color: '#E63946' },
  { id: 'Theft',               label: 'Theft',               icon: AlertTriangle, color: '#F4A261' },
  { id: 'Unlit Area',          label: 'Unlit Area',          icon: Flame,         color: '#FFCC00' },
  { id: 'Road Hazard',         label: 'Road Hazard',         icon: AlertTriangle, color: '#34C759' },
  { id: 'Suspicious Activity', label: 'Suspicious Activity', icon: Eye,           color: '#5AC8FA' },
  { id: 'Other',               label: 'Other',               icon: AlertTriangle, color: '#6C63FF' },
];

export function ReportScreen({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const [selectedType, setSelectedType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    detectLocation();
  }, []);

  function detectLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
        });
      },
      () => setLocation(null),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }

  async function handleSubmit() {
    if (!selectedType || !description.trim()) return;
    setSubmitting(true);
    setError('');

    try {
      const coords = location ?? { lat: 20.593, lng: 78.963 };
      const res = await fetch(`${API}/api/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: selectedType,
          description: description.trim(),
          latitude: coords.lat,
          longitude: coords.lng,
        }),
      });
      if (!res.ok) throw new Error('Server error');
      setSubmitted(true);
      setTimeout(() => onNavigate('home'), 2200);
    } catch (e: any) {
      setError('Failed to submit. Check backend connection.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="w-full h-full bg-[#0d0d0f] flex items-center justify-center p-6">
        <div className="bg-[#16161a] rounded-3xl p-8 text-center max-w-sm border border-white/8 shadow-2xl">
          <div className="w-20 h-20 bg-[#2A9D8F]/15 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-[#2A9D8F]" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Report Submitted!</h2>
          <p className="text-sm text-[#8a8a99]">Thank you for helping keep the community safe.</p>
          <div className="mt-4 w-full h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-[#2A9D8F] rounded-full animate-[progress_2s_linear]" style={{ width: '100%', animation: 'progress 2.2s linear' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0d0d0f] flex flex-col">
      {/* Header */}
      <div className="bg-[#16161a] border-b border-white/8 p-4 flex items-center gap-3">
        <button onClick={() => onNavigate('home')}
          className="w-10 h-10 flex items-center justify-center active:scale-95 transition-transform rounded-xl bg-white/5"
          aria-label="Go back">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="font-bold text-white text-lg">Report Incident</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* GPS Location */}
        <div>
          <label className="block mb-2 text-xs font-bold text-[#8a8a99] uppercase tracking-wider">Location</label>
          <div className="bg-[#16161a] rounded-2xl p-4 flex items-center gap-3 border border-[#6c63ff]/30">
            <MapPin className="w-5 h-5 text-[#6c63ff]" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">
                {location ? 'GPS Captured' : 'Detecting location…'}
              </p>
              <p className="text-xs text-[#8a8a99]">{location?.label ?? 'Allow location access'}</p>
            </div>
            <button onClick={detectLocation} className="text-xs text-[#6c63ff] font-semibold">
              Refresh
            </button>
          </div>
        </div>

        {/* Incident Type */}
        <div>
          <label className="block mb-3 text-xs font-bold text-[#8a8a99] uppercase tracking-wider">Incident Type *</label>
          <div className="grid grid-cols-2 gap-2.5">
            {INCIDENT_TYPES.map((type) => {
              const Icon = type.icon;
              const sel  = selectedType === type.id;
              return (
                <button key={type.id} onClick={() => setSelectedType(type.id)}
                  className={`p-4 rounded-2xl border-2 transition-all text-left ${sel ? 'border-[#6c63ff] bg-[#6c63ff]/10' : 'border-white/8 bg-[#16161a]'}`}
                  aria-label={type.label}>
                  <Icon className="w-5 h-5 mb-2" style={{ color: sel ? type.color : '#555565' }} />
                  <p className="text-xs font-semibold" style={{ color: sel ? '#fff' : '#8a8a99' }}>{type.label}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="desc" className="block mb-2 text-xs font-bold text-[#8a8a99] uppercase tracking-wider">
            Description *
          </label>
          <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened — time, severity, details…"
            className="w-full h-32 bg-[#16161a] rounded-2xl p-4 border border-white/8 resize-none outline-none focus:border-[#6c63ff] text-white placeholder-[#555565] text-sm transition-colors" />
        </div>

        {error && (
          <div className="bg-[#E63946]/10 border border-[#E63946]/30 rounded-xl p-3">
            <p className="text-sm text-[#E63946]">{error}</p>
          </div>
        )}
      </div>

      {/* Submit */}
      <div className="p-4 bg-[#16161a] border-t border-white/8">
        <button onClick={handleSubmit} disabled={!selectedType || !description || submitting}
          className={`w-full py-4 rounded-2xl font-bold text-base transition-all flex items-center justify-center gap-2
            ${selectedType && description && !submitting
              ? 'bg-[#6c63ff] text-white active:scale-[0.98] shadow-lg shadow-[#6c63ff]/25'
              : 'bg-white/8 text-[#555565] cursor-not-allowed'}`}>
          {submitting ? <Loader className="w-5 h-5 animate-spin" /> : null}
          {submitting ? 'Submitting…' : 'Submit Report'}
        </button>
      </div>
    </div>
  );
}
