/* ────────────────────────────────────────────────────────
   Raksha Map — Web Dashboard JavaScript
   ────────────────────────────────────────────────────────
   Change API_BASE_URL to your deployed Render backend URL
   once deployed (e.g. https://raksha-map-api.onrender.com)
───────────────────────────────────────────────────────── */

const API_BASE_URL = 'http://localhost:5000'; // ← update after backend deploy

const INCIDENT_TYPES = [
  'Harassment', 'Theft', 'Unlit Area', 'Road Hazard', 'Suspicious Activity', 'Other',
];

const TYPE_META = {
  'Harassment':          { color: '#FF3B30', icon: '😰' },
  'Theft':               { color: '#FF9500', icon: '🔓' },
  'Unlit Area':          { color: '#FFCC00', icon: '🌑' },
  'Road Hazard':         { color: '#34C759', icon: '⚠️' },
  'Suspicious Activity': { color: '#5AC8FA', icon: '👁️' },
  'Other':               { color: '#6C63FF', icon: '📌' },
};

// ── State ─────────────────────────────────────────────────
let map, heatLayer, markerGroup;
let allIncidents   = [];
let activeFilter   = 'all';
let heatmapVisible = false;
let userLatLng     = null;
let pinnedLatLng   = null; // from map click for reporting
let modalType      = '';

// ── Init ──────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  initMap();
  buildLegend();
  buildTypeFilters();
  buildModalTypeGrid();
  attachEventListeners();
  fetchIncidents();
  fetchAlertCount();
  getBrowserLocation();

  // Auto-refresh every 30 seconds
  setInterval(() => { fetchIncidents(); fetchAlertCount(); }, 30000);
});

// ── Map Init ──────────────────────────────────────────────
function initMap() {
  map = L.map('map', {
    center: [20.5937, 78.9629], // India center
    zoom: 5,
    zoomControl: false,
  });

  // Dark tile — CartoDB Dark Matter
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap contributors',
    subdomains: 'abcd',
    maxZoom: 19,
  }).addTo(map);

  // Custom zoom control position
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  // Marker cluster group
  markerGroup = L.layerGroup().addTo(map);

  // Click on map to pin location for reporting
  map.on('click', (e) => {
    pinnedLatLng = e.latlng;
    updateModalLocation(pinnedLatLng.lat, pinnedLatLng.lng);
  });
}

// ── Browser Geolocation ───────────────────────────────────
function getBrowserLocation() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      userLatLng = L.latLng(pos.coords.latitude, pos.coords.longitude);
      pinnedLatLng = userLatLng;
      updateModalLocation(userLatLng.lat, userLatLng.lng);

      // Blue user marker
      const userIcon = L.divIcon({
        className: '',
        html: `<div style="
          width:18px; height:18px; border-radius:50%;
          background:#007AFF; border:3px solid #fff;
          box-shadow:0 0 14px rgba(0,122,255,0.7);
        "></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userLatLng.lat, userLatLng.lng], { icon: userIcon, zIndexOffset: 1000 })
        .bindPopup('<b>📍 You are here</b>')
        .addTo(map);

      map.flyTo(userLatLng, 13, { duration: 1.8 });

      // Fetch nearby incidents
      fetchIncidents(userLatLng.lat, userLatLng.lng);
    },
    () => {} // silently ignore if denied
  );
}

// ── Data Fetching ─────────────────────────────────────────
async function fetchIncidents(lat, lng) {
  setRefreshSpinning(true);
  try {
    let url = `${API_BASE_URL}/api/incidents`;
    if (lat && lng) url += `?lat=${lat}&lng=${lng}&radius=50000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allIncidents = await res.json();
    renderMarkers(allIncidents);
    renderIncidentList(allIncidents);
    document.getElementById('count-incidents').textContent = allIncidents.length;
  } catch (err) {
    console.warn('Fetch incidents failed:', err.message);
    showToast('⚠️ Could not load incidents — check backend connection');
    renderIncidentList([]);
  } finally {
    setRefreshSpinning(false);
  }
}

async function fetchAlertCount() {
  // We don't have a GET /api/emergency endpoint, so just keep at 0
  // Add one to backend later if needed
  document.getElementById('count-alerts').textContent = '0';
}

// ── Markers ───────────────────────────────────────────────
function renderMarkers(incidents) {
  markerGroup.clearLayers();
  if (heatLayer) { map.removeLayer(heatLayer); heatLayer = null; }

  const filtered = activeFilter === 'all'
    ? incidents
    : incidents.filter(i => i.type === activeFilter);

  // Heat data
  const heatPoints = [];

  filtered.forEach((incident) => {
    const [lng, lat] = incident.location?.coordinates || [];
    if (!lat || !lng) return;

    const meta = TYPE_META[incident.type] || TYPE_META['Other'];
    heatPoints.push([lat, lng, 0.8]);

    const icon = L.divIcon({
      className: '',
      html: `<div style="
        width:22px; height:22px; border-radius:50%;
        background:${meta.color}; border:3px solid rgba(255,255,255,0.85);
        box-shadow:0 2px 10px rgba(0,0,0,0.5);
        display:flex; align-items:center; justify-content:center;
        font-size:10px;
      " title="${incident.type}"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    const timeStr = incident.timestamp
      ? new Date(incident.timestamp).toLocaleString()
      : 'Unknown time';

    L.marker([lat, lng], { icon })
      .bindPopup(`
        <div style="font-family:Inter,sans-serif; min-width:160px;">
          <div style="font-weight:700; font-size:14px; margin-bottom:4px;">
            ${meta.icon} ${incident.type}
          </div>
          <div style="color:#888; font-size:12px; margin-bottom:8px;">${timeStr}</div>
          <div style="font-size:13px; line-height:1.5; color:#ccc;">${incident.description || '—'}</div>
        </div>
      `, {
        className: 'dark-popup',
        maxWidth: 260,
      })
      .addTo(markerGroup);
  });

  // Heatmap
  if (heatmapVisible && heatPoints.length > 0) {
    heatLayer = L.heatLayer(heatPoints, {
      radius: 30, blur: 20, maxZoom: 17,
      gradient: { 0.2: '#6c63ff', 0.5: '#ff9500', 0.8: '#ff3b30' },
    }).addTo(map);
  }
}

// ── Incident List ─────────────────────────────────────────
function renderIncidentList(incidents) {
  const list = document.getElementById('incident-list');

  const filtered = activeFilter === 'all'
    ? incidents
    : incidents.filter(i => i.type === activeFilter);

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state">
      ${allIncidents.length === 0
        ? '🌐 No incidents reported yet.<br>Be the first to keep the community safe!'
        : `No "${activeFilter}" incidents found.`}
    </div>`;
    return;
  }

  list.innerHTML = filtered
    .slice()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .map((inc, i) => {
      const meta = TYPE_META[inc.type] || TYPE_META['Other'];
      const time = inc.timestamp
        ? timeAgo(new Date(inc.timestamp))
        : 'Just now';
      const [lng, lat] = inc.location?.coordinates || [];
      return `
        <div class="incident-card" data-lat="${lat}" data-lng="${lng}">
          <div class="incident-card-header">
            <div class="incident-type-badge">
              <div class="incident-type-dot" style="background:${meta.color}"></div>
              <span style="color:${meta.color}">${meta.icon} ${inc.type}</span>
            </div>
            <span class="incident-time">${time}</span>
          </div>
          <div class="incident-desc">${inc.description || '—'}</div>
        </div>
      `;
    })
    .join('');

  // Clicking a card flies to the marker
  list.querySelectorAll('.incident-card').forEach(card => {
    card.addEventListener('click', () => {
      const lat = parseFloat(card.dataset.lat);
      const lng = parseFloat(card.dataset.lng);
      if (lat && lng) map.flyTo([lat, lng], 16, { duration: 1.2 });
    });
  });
}

// ── Legend ────────────────────────────────────────────────
function buildLegend() {
  const legend = document.getElementById('legend');
  Object.entries(TYPE_META).forEach(([type, meta]) => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `
      <div class="legend-dot" style="background:${meta.color}"></div>
      <span>${type}</span>
    `;
    legend.appendChild(item);
  });
}

// ── Type Filters ──────────────────────────────────────────
function buildTypeFilters() {
  const container = document.getElementById('filter-pills');
  INCIDENT_TYPES.forEach(type => {
    const meta = TYPE_META[type] || {};
    const btn = document.createElement('button');
    btn.className = 'filter-pill';
    btn.dataset.type = type;
    btn.textContent = `${meta.icon || ''} ${type}`;
    container.appendChild(btn);
  });

  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-pill');
    if (!btn) return;
    container.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.type;
    renderMarkers(allIncidents);
    renderIncidentList(allIncidents);
  });
}

// ── Modal Type Grid ───────────────────────────────────────
function buildModalTypeGrid() {
  const grid = document.getElementById('modal-type-grid');
  INCIDENT_TYPES.forEach(type => {
    const meta = TYPE_META[type] || {};
    const chip = document.createElement('button');
    chip.className = 'type-chip';
    chip.dataset.type = type;
    chip.innerHTML = `<span>${meta.icon || '📌'}</span> ${type}`;
    chip.addEventListener('click', () => {
      grid.querySelectorAll('.type-chip').forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      modalType = type;
    });
    grid.appendChild(chip);
  });
}

function updateModalLocation(lat, lng) {
  const el = document.getElementById('modal-location-text');
  if (el) el.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

// ── Event Listeners ───────────────────────────────────────
function attachEventListeners() {
  // Sidebar toggle
  document.getElementById('toggle-sidebar-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('collapsed');
  });

  // Refresh
  document.getElementById('refresh-btn').addEventListener('click', () => {
    fetchIncidents(userLatLng?.lat, userLatLng?.lng);
    showToast('🔄 Refreshing incidents…');
  });

  // Locate me
  document.getElementById('locate-btn').addEventListener('click', () => {
    if (userLatLng) {
      map.flyTo(userLatLng, 15, { duration: 1.2 });
    } else {
      showToast('📡 Location not available. Allow browser location access.');
    }
  });

  // Heatmap toggle
  document.getElementById('heatmap-btn').addEventListener('click', () => {
    heatmapVisible = !heatmapVisible;
    document.getElementById('heatmap-btn').classList.toggle('active', heatmapVisible);
    renderMarkers(allIncidents);
    showToast(heatmapVisible ? '🌡️ Heatmap enabled' : '🌡️ Heatmap disabled');
  });

  // Report modal
  document.getElementById('report-btn').addEventListener('click', openReportModal);
  document.getElementById('close-report-btn').addEventListener('click', closeReportModal);
  document.getElementById('report-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeReportModal();
  });

  // Submit report
  document.getElementById('submit-report-btn').addEventListener('click', submitReport);

  // SOS
  document.getElementById('sos-btn').addEventListener('click', openSosModal);
  document.getElementById('close-sos-btn').addEventListener('click', closeSosModal);
  document.getElementById('cancel-sos-btn').addEventListener('click', closeSosModal);
  document.getElementById('confirm-sos-btn').addEventListener('click', sendSOS);
  document.getElementById('sos-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeSosModal();
  });

  // Keyboard close
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeReportModal(); closeSosModal(); }
  });
}

// ── Report Modal ──────────────────────────────────────────
function openReportModal() {
  document.getElementById('report-modal').style.display = 'flex';
  document.getElementById('modal-desc').value = '';
  document.querySelectorAll('.type-chip').forEach(c => c.classList.remove('selected'));
  modalType = '';
  if (pinnedLatLng) updateModalLocation(pinnedLatLng.lat, pinnedLatLng.lng);
}
function closeReportModal() {
  document.getElementById('report-modal').style.display = 'none';
}

async function submitReport() {
  if (!modalType) { showToast('❗ Please select an incident type'); return; }
  const desc = document.getElementById('modal-desc').value.trim();
  if (!desc) { showToast('❗ Please enter a description'); return; }

  const latlng = pinnedLatLng || userLatLng;
  if (!latlng) { showToast('❗ Location unavailable — click the map to pin a location'); return; }

  const btn = document.getElementById('submit-report-btn');
  btn.disabled = true;
  btn.textContent = 'Submitting…';

  try {
    const res = await fetch(`${API_BASE_URL}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: modalType,
        description: desc,
        longitude: latlng.lng,
        latitude: latlng.lat,
      }),
    });
    if (!res.ok) throw new Error('Server error');
    closeReportModal();
    showToast('✅ Incident reported successfully!');
    await fetchIncidents(userLatLng?.lat, userLatLng?.lng);
  } catch (err) {
    showToast('❌ Submission failed — check backend connection');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Submit Report';
  }
}

// ── SOS ───────────────────────────────────────────────────
function openSosModal()  { document.getElementById('sos-modal').style.display = 'flex'; }
function closeSosModal() { document.getElementById('sos-modal').style.display = 'none'; }

async function sendSOS() {
  const latlng = userLatLng || pinnedLatLng;
  if (!latlng) {
    showToast('❗ Location unavailable — allow browser location access first');
    return;
  }
  const btn = document.getElementById('confirm-sos-btn');
  btn.disabled = true;
  btn.textContent = 'Sending…';

  try {
    const res = await fetch(`${API_BASE_URL}/api/emergency`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'web-user',
        longitude: latlng.lng,
        latitude: latlng.lat,
      }),
    });
    if (!res.ok) throw new Error();
    closeSosModal();
    showToast('🚨 SOS sent! Emergency alert dispatched.');
    fetchAlertCount();
  } catch {
    showToast('❌ SOS failed — check backend connection');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send SOS Now';
  }
}

// ── Helpers ───────────────────────────────────────────────
function timeAgo(date) {
  const diff = (Date.now() - date) / 1000;
  if (diff < 60)    return 'Just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleDateString();
}

function setRefreshSpinning(on) {
  document.getElementById('refresh-btn').classList.toggle('spinning', on);
}

function showToast(msg) {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}
