(() => {
  const mapEl = document.getElementById('complaintMap') || document.getElementById('trackingMap');
  if (!mapEl || !window.L) return;
  const editable = mapEl.dataset.editable === 'true';
  const latField = document.getElementById('latitude');
  const lonField = document.getElementById('longitude');
  const status = document.getElementById('locationStatus');
  const list = document.getElementById('nearbyPlaces');
  const category = mapEl.dataset.category || 'Other';
  const departmentByCategory = {'Pothole':'Roads / Public Works Department','Garbage':'Sanitation / Solid Waste Department','Streetlight':'Electrical / Street Lighting Department','Water Leakage':'Water Supply Department','Other':'Municipal Helpdesk'};
  const departmentName = departmentByCategory[category] || 'Municipal Helpdesk';
  const hasPoint = Number.isFinite(Number(mapEl.dataset.lat)) && mapEl.dataset.lat !== '' &&
                   Number.isFinite(Number(mapEl.dataset.lon)) && mapEl.dataset.lon !== '';
  const initial = hasPoint ? [Number(mapEl.dataset.lat), Number(mapEl.dataset.lon)] : [17.45, 78.68];
  const map = L.map(mapEl).setView(initial, hasPoint ? 16 : 11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  let complaintMarker = null;
  let nearbyLayer = L.layerGroup().addTo(map);
  const officeIcon = L.divIcon({className:'office-marker', html:'<span>⌂</span>', iconSize:[28,28], iconAnchor:[14,14]});
  const setPin = (lat, lon, zoom=true) => {
    if (complaintMarker) complaintMarker.setLatLng([lat, lon]);
    else complaintMarker = L.marker([lat, lon], {draggable: editable}).addTo(map).bindPopup('Reported complaint location');
    if (editable && complaintMarker.dragging) complaintMarker.dragging.enable();
    complaintMarker.off('dragend').on('dragend', e => updatePoint(e.target.getLatLng().lat, e.target.getLatLng().lng));
    if (editable) {
      latField.value = lat.toFixed(7); lonField.value = lon.toFixed(7);
    }
    if (zoom) map.setView([lat, lon], 16);
    loadNearby(lat, lon);
  };
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const updatePoint = async (lat, lon) => {
    setPin(lat, lon, false);
    if (status) status.textContent = `Map pin selected: ${lat.toFixed(6)}, ${lon.toFixed(6)}. Looking up the nearest address…`;
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`);
      if (response.ok) {
        const data = await response.json();
        const address = data.display_name || '';
        const locationInput = document.getElementById('complaintLocation');
        if (locationInput && address && !locationInput.value.trim()) locationInput.value = address.split(',').slice(0,4).join(',');
        if (status) status.textContent = `Pin selected (${lat.toFixed(6)}, ${lon.toFixed(6)}). ${address ? 'Suggested address: ' + address : 'Enter a nearby landmark if needed.'}`;
      }
    } catch (_) {
      if (status) status.textContent = `Pin selected: ${lat.toFixed(6)}, ${lon.toFixed(6)}. Enter a landmark if needed.`;
    }
  };
  async function loadNearby(lat, lon) {
    if (!list) return;
    list.innerHTML = '<p class="muted">Searching OpenStreetMap for nearby mapped government / civic facilities (about 5 km)…</p>';
    const query = `[out:json][timeout:20];(node(around:5000,${lat},${lon})[office~"government|municipal|water_utility|energy_supplier"];way(around:5000,${lat},${lon})[office~"government|municipal|water_utility|energy_supplier"];node(around:5000,${lat},${lon})[amenity~"townhall|recycling"];way(around:5000,${lat},${lon})[amenity~"townhall|recycling"];);out center tags;`;
    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'}, body:'data='+encodeURIComponent(query)});
      if (!response.ok) throw new Error('Nearby place service unavailable');
      const data = await response.json();
      nearbyLayer.clearLayers();
      const places = (data.elements || []).map(item => {
        const tags = item.tags || {};
        const pLat = item.lat ?? item.center?.lat, pLon = item.lon ?? item.center?.lon;
        if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) return null;
        const name = tags.name || tags['name:en'] || tags.office || tags.amenity || 'Mapped civic facility';
        const type = tags.office || tags.amenity || tags.operator || 'Government / civic facility';
        return {name, type, lat:pLat, lon:pLon};
      }).filter(Boolean).slice(0,20);
      places.forEach(place => L.marker([place.lat,place.lon], {icon:officeIcon}).addTo(nearbyLayer)
        .bindPopup(`<strong>${escapeHtml(place.name)}</strong><br>${escapeHtml(place.type)}`));
      if (!places.length) {
        list.innerHTML = `<div class="department-contact-hint"><b>Suggested responsible team: ${escapeHtml(departmentName)}</b><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(departmentName + ' near ' + lat + ',' + lon)}">Find this department near the pin ↗</a></div><p class="muted">No nearby government / civic facilities were found in OpenStreetMap. This does not mean no department office exists locally.</p>`;
        return;
      }
      list.innerHTML = `<div class="department-contact-hint"><b>Suggested responsible team: ${escapeHtml(departmentName)}</b><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(departmentName + ' near ' + lat + ',' + lon)}">Find this department near the pin ↗</a></div><strong>Nearby mapped facilities (${places.length})</strong><div class="nearby-grid">${places.map(p => `<div class="nearby-card"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.type)}</small><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}">Directions ↗</a></div>`).join('')}</div><p class="hint">OpenStreetMap community data may be incomplete. These are nearby mapped facilities, not a verified assignment or official contact list for your complaint category.</p>`;
    } catch (_) {
      list.innerHTML = '<p class="muted">Nearby office lookup is temporarily unavailable. You can still use the map pin and Google Maps directions.</p>';
    }
  }
  if (hasPoint) setPin(initial[0], initial[1], false);
  if (editable) {
    map.on('click', e => updatePoint(e.latlng.lat, e.latlng.lng));
    const gpsButton = document.getElementById('getLocationBtn');
    if (gpsButton) gpsButton.addEventListener('click', () => {
      if (!navigator.geolocation) { if (status) status.textContent='GPS is not supported by this browser.'; return; }
      gpsButton.disabled = true;
      if (status) status.textContent='Requesting GPS permission…';
      navigator.geolocation.getCurrentPosition(pos => {
        updatePoint(pos.coords.latitude, pos.coords.longitude);
        if (status) status.textContent += ` Accuracy ±${Math.round(pos.coords.accuracy)} m.`;
        gpsButton.disabled = false;
      }, err => {
        if (status) status.textContent = err.code === 1 ? 'Location permission denied. Tap the map to choose a location.' : 'Could not get GPS. Tap the map to choose a location.';
        gpsButton.disabled = false;
      }, {enableHighAccuracy:true, timeout:15000, maximumAge:0});
    });
    const mapsButton = document.getElementById('openMapsBtn');
    if (mapsButton) mapsButton.addEventListener('click', () => {
      const lat = latField.value, lon = lonField.value;
      const q = lat && lon ? `${lat},${lon}` : document.getElementById('complaintLocation')?.value.trim();
      if (!q) { if (status) status.textContent='Choose a map point or enter a landmark first.'; return; }
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, '_blank', 'noopener');
    });
  }
  setTimeout(() => map.invalidateSize(), 150);
})();
