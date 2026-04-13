/* ═══════════════════════════════════════════════
   ZENO — main.js
═══════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  /* ── CUSTOM CURSOR ── */
  const cursor    = document.getElementById('cursor');
  const cursorDot = document.getElementById('cursorDot');
  if (cursor && cursorDot) {
    let mx = 0, my = 0, cx = 0, cy = 0;
    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      cursorDot.style.left = mx + 'px';
      cursorDot.style.top  = my + 'px';
    });
    const animCursor = () => {
      cx += (mx - cx) * 0.12; cy += (my - cy) * 0.12;
      cursor.style.left = cx + 'px'; cursor.style.top = cy + 'px';
      requestAnimationFrame(animCursor);
    };
    animCursor();
    document.querySelectorAll('a,button,.vehicle-card,.service-card,.fleet__tab,.ride-type-btn,.payment-option').forEach(el => {
      el.addEventListener('mouseenter', () => { cursor.style.transform = 'translate(-50%,-50%) scale(1.6)'; cursor.style.background = 'rgba(201,168,76,0.06)'; });
      el.addEventListener('mouseleave', () => { cursor.style.transform = 'translate(-50%,-50%) scale(1)'; cursor.style.background = 'transparent'; });
    });
    document.addEventListener('mouseleave', () => { cursor.style.opacity='0'; cursorDot.style.opacity='0'; });
    document.addEventListener('mouseenter', () => { cursor.style.opacity='1'; cursorDot.style.opacity='1'; });
  }

  /* ── NAV SCROLL ── */
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 50), { passive:true });
  }

  /* ── MOBILE NAV ── */
  const hamburger  = document.getElementById('hamburger');
  const mobileNav  = document.getElementById('mobileNav');
  const mobileClose= document.getElementById('mobileClose');
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click',  () => mobileNav.classList.add('open'));
    mobileClose?.addEventListener('click', () => mobileNav.classList.remove('open'));
    mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileNav.classList.remove('open')));
  }
  window.closeMobileNav = () => mobileNav?.classList.remove('open');

  /* ── ANIMATED COUNTERS ── */
  const counters = document.querySelectorAll('.stat__num');
  if (counters.length) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target, target = parseInt(el.dataset.target, 10);
        const step = target / (1800 / 16);
        let cur = 0;
        const tick = () => {
          cur = Math.min(cur + step, target);
          el.textContent = target >= 100 ? Math.floor(cur).toLocaleString('en-IN') : (target < 10 ? cur.toFixed(1) : Math.floor(cur));
          if (cur < target) requestAnimationFrame(tick);
        };
        tick();
        obs.unobserve(el);
      });
    }, { threshold:0.5 });
    counters.forEach(el => obs.observe(el));
  }

  /* ── FLEET TABS ── */
  document.querySelectorAll('.fleet__tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.fleet__tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.fleet__panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const panel = document.getElementById('tab-' + tab.dataset.tab);
      if (panel) panel.classList.add('active');
    });
  });

  /* ── TESTIMONIAL DOTS ── */
  const track = document.getElementById('testimonialTrack');
  const dotsEl = document.getElementById('testimonialDots');
  const tCards = document.querySelectorAll('.testimonial-card');
  if (track && dotsEl && tCards.length) {
    tCards.forEach((_, i) => {
      const d = document.createElement('span');
      d.className = 'dot' + (i===0?' active':'');
      d.addEventListener('click', () => track.scrollTo({ left: tCards[i].offsetLeft, behavior:'smooth' }));
      dotsEl.appendChild(d);
    });
    track.addEventListener('scroll', () => {
      const dots = dotsEl.querySelectorAll('.dot');
      const mid = track.scrollLeft + track.clientWidth / 2;
      tCards.forEach((c, i) => {
        if (c.offsetLeft <= mid && mid <= c.offsetLeft + c.offsetWidth) {
          dots.forEach(d => d.classList.remove('active'));
          dots[i]?.classList.add('active');
        }
      });
    }, { passive:true });
  }

  /* ── RIDE TYPE BUTTONS ── */
  document.querySelectorAll('.ride-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ride-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  /* ── DATE / TIME DEFAULTS ── */
  const dateInput = document.getElementById('date');
  const timeInput = document.getElementById('time');
  if (dateInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.value = tomorrow.toISOString().split('T')[0];
    dateInput.min   = new Date().toISOString().split('T')[0];
  }
  if (timeInput) timeInput.value = '09:00';

  /* ── LEAFLET MAP ── */
  if (document.getElementById('map') && typeof L !== 'undefined') {
    initMap();
  }

});

/* ═══════════════════════════════════════════════
   MAP (Leaflet + OpenStreetMap)
═══════════════════════════════════════════════ */
let map, pickupMarker, dropoffMarker, routeLine;
let mapClickMode = 'pickup'; // 'pickup' or 'dropoff'
let pickupLatLng = null, dropoffLatLng = null;

const PICKUP_ICON = L.divIcon({
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#2ecc71;border:3px solid #fff;box-shadow:0 0 12px rgba(46,204,113,0.8);"></div>`,
  className: '', iconAnchor:[8,8]
});
const DROPOFF_ICON = L.divIcon({
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#C9A84C;border:3px solid #fff;box-shadow:0 0 12px rgba(201,168,76,0.8);"></div>`,
  className: '', iconAnchor:[8,8]
});

function initMap() {
  // Centre on Pune by default
  map = L.map('map', { zoomControl:true, attributionControl:true }).setView([18.5204, 73.8567], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(map);

  // Dark overlay for the tiles via CSS is handled in style.css

  map.on('click', onMapClick);

  // Update mode badge
  updateMapModeBadge();

  // Allow typing in inputs to also update the map marker via search
  const pickupInput  = document.getElementById('pickup');
  const dropoffInput = document.getElementById('dropoff');
  if (pickupInput)  pickupInput.addEventListener('change', () => searchAddress(pickupInput.value, 'pickup'));
  if (dropoffInput) dropoffInput.addEventListener('change', () => searchAddress(dropoffInput.value, 'dropoff'));
}

function onMapClick(e) {
  const { lat, lng } = e.latlng;
  if (mapClickMode === 'pickup') {
    setPickupPin(lat, lng);
    reverseGeocode(lat, lng, 'pickup');
    mapClickMode = 'dropoff';
  } else {
    setDropoffPin(lat, lng);
    reverseGeocode(lat, lng, 'dropoff');
    mapClickMode = 'pickup';
  }
  updateMapModeBadge();
  if (pickupLatLng && dropoffLatLng) drawRoute();
}

function setPickupPin(lat, lng) {
  if (pickupMarker) map.removeLayer(pickupMarker);
  pickupLatLng = [lat, lng];
  pickupMarker = L.marker([lat, lng], { icon: PICKUP_ICON })
    .bindPopup('<strong style="color:#2ecc71">📍 Pickup</strong>')
    .addTo(map);
}

function setDropoffPin(lat, lng) {
  if (dropoffMarker) map.removeLayer(dropoffMarker);
  dropoffLatLng = [lat, lng];
  dropoffMarker = L.marker([lat, lng], { icon: DROPOFF_ICON })
    .bindPopup('<strong style="color:#C9A84C">🏁 Drop-off</strong>')
    .addTo(map);
}

function reverseGeocode(lat, lng, type) {
  fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
    .then(r => r.json())
    .then(data => {
      const addr = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      const short = addr.split(',').slice(0,3).join(', ');
      const inputId = type === 'pickup' ? 'pickup' : 'dropoff';
      const input = document.getElementById(inputId);
      if (input) input.value = short;
    })
    .catch(() => {
      const inputId = type === 'pickup' ? 'pickup' : 'dropoff';
      const input = document.getElementById(inputId);
      if (input) input.value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    });
}

function searchAddress(query, type) {
  if (!query || query.length < 3) return;
  fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=in`)
    .then(r => r.json())
    .then(data => {
      if (!data || !data[0]) return;
      const lat = parseFloat(data[0].lat), lng = parseFloat(data[0].lon);
      if (type === 'pickup') {
        setPickupPin(lat, lng);
        mapClickMode = 'dropoff';
      } else {
        setDropoffPin(lat, lng);
        mapClickMode = 'pickup';
      }
      map.flyTo([lat, lng], 13, { duration: 1.2 });
      updateMapModeBadge();
      if (pickupLatLng && dropoffLatLng) drawRoute();
    });
}

function drawRoute() {
  if (routeLine) map.removeLayer(routeLine);

  // Draw a simple straight polyline between the two points
  routeLine = L.polyline([pickupLatLng, dropoffLatLng], {
    color: '#C9A84C',
    weight: 3,
    opacity: 0.8,
    dashArray: '8 6'
  }).addTo(map);

  // Fit map to show both markers
  const bounds = L.latLngBounds([pickupLatLng, dropoffLatLng]);
  map.fitBounds(bounds.pad(0.25));

  // Calculate distance & show fare estimate
  const distKm = calculateDistance(pickupLatLng[0], pickupLatLng[1], dropoffLatLng[0], dropoffLatLng[1]);
  showFareEstimate(distKm);
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function showFareEstimate(distKm) {
  const d = Math.round(distKm * 10) / 10;
  const rateMap = { sedan: 299, suv: 499, luxury: 999 };
  const rate = rateMap[window.selectedVehicleType] || 299;
  const fare = Math.round(d * rate);
  const durationMin = Math.round((distKm / 30) * 60); // ~30 km/h avg city speed

  const el = document.getElementById('fareEstimate');
  if (el) {
    el.style.display = 'block';
    document.getElementById('estDistance').textContent  = d + ' km';
    document.getElementById('estFare').textContent      = '₹' + fare.toLocaleString('en-IN') + ' onwards';
    document.getElementById('estDuration').textContent  = durationMin + ' mins';
    window.estimatedFare = '₹' + fare.toLocaleString('en-IN') + ' (est. ' + d + ' km)';
  }
}

function updateMapModeBadge() {
  const badge = document.getElementById('mapMode');
  if (!badge) return;
  if (mapClickMode === 'pickup') {
    badge.innerHTML = '<span class="map-badge map-badge--green">Setting: Pickup</span>';
  } else {
    badge.innerHTML = '<span class="map-badge map-badge--gold">Setting: Drop-off</span>';
  }
}

/* ═══════════════════════════════════════════════
   BOOKING FLOW
═══════════════════════════════════════════════ */
let currentStep = 1;
window.selectedVehicleType = null;
let selectedFareRate = 299;

window.nextStep = function(step) {
  if (step === 2 && currentStep === 1) {
    const pickup  = document.getElementById('pickup')?.value.trim();
    const dropoff = document.getElementById('dropoff')?.value.trim();
    const date    = document.getElementById('date')?.value;
    const time    = document.getElementById('time')?.value;
    if (!pickup || !dropoff) {
      showToast('Please set both pickup and drop-off locations.');
      highlightEmpty(['pickup','dropoff']);
      return;
    }
    if (!date || !time) {
      showToast('Please select a date and time.');
      highlightEmpty(['date','time']);
      return;
    }
  }
  if (step === 3 && currentStep === 2 && !window.selectedVehicleType) {
    showToast('Please select a vehicle to continue.');
    return;
  }
  if (step === 4 && currentStep === 3) {
    const fname = document.getElementById('fname')?.value.trim();
    const phone = document.getElementById('phone')?.value.trim();
    if (!fname || !phone) {
      showToast('Please enter your name and phone number.');
      highlightEmpty(['fname','phone']);
      return;
    }
    buildSummary();
  }

  document.getElementById('step-' + currentStep)?.classList.remove('active');
  document.querySelectorAll('.progress-step').forEach(s => {
    const n = parseInt(s.dataset.step);
    s.classList.remove('active');
    if (n < step) s.classList.add('done'); else s.classList.remove('done');
  });

  currentStep = step;
  document.getElementById('step-' + step)?.classList.add('active');
  document.querySelector(`.progress-step[data-step="${step}"]`)?.classList.add('active');
  window.scrollTo({ top: 0, behavior:'smooth' });
};

window.selectVehicle = function(card, type, rate) {
  document.querySelectorAll('.vehicle-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  window.selectedVehicleType = type;
  selectedFareRate = rate;
  document.getElementById('vehicleNext').disabled = false;

  // Recalculate fare estimate if distance already set
  if (pickupLatLng && dropoffLatLng) {
    const d = calculateDistance(pickupLatLng[0], pickupLatLng[1], dropoffLatLng[0], dropoffLatLng[1]);
    showFareEstimate(d);
  }
};

function buildSummary() {
  const pickup      = document.getElementById('pickup')?.value || '—';
  const dropoff     = document.getElementById('dropoff')?.value || '—';
  const date        = document.getElementById('date')?.value || '';
  const time        = document.getElementById('time')?.value || '';
  const passengers  = document.getElementById('passengers')?.value || '—';
  const fname       = document.getElementById('fname')?.value || '';
  const lname       = document.getElementById('lname')?.value || '';
  const phone       = document.getElementById('phone')?.value || '';
  const rideType    = document.querySelector('.ride-type-btn.active')?.textContent || 'One Way';
  const payment     = document.querySelector('input[name="payment"]:checked')?.value?.toUpperCase() || 'UPI';
  const vehicleMap  = { sedan:'Executive Sedan', suv:'Premium SUV', luxury:'Luxury Saloon' };

  setText('sum-type',       rideType);
  setText('sum-pickup',     pickup);
  setText('sum-dropoff',    dropoff);
  setText('sum-datetime',   date + (time ? ' at ' + time : ''));
  setText('sum-vehicle',    vehicleMap[window.selectedVehicleType] || '—');
  setText('sum-passengers', passengers);
  setText('sum-name',       [fname, lname].filter(Boolean).join(' ') || '—');
  setText('sum-phone',      phone || '—');
  setText('sum-payment',    payment);
  setText('sum-fare',       window.estimatedFare || '₹' + selectedFareRate + '/km onwards');
}

window.submitBooking = function() {
  const ref = 'ZEN-' + Math.floor(100000 + Math.random() * 900000);
  const refEl = document.getElementById('bookingRef');
  if (refEl) refEl.textContent = ref;

  document.getElementById('step-4')?.classList.remove('active');
  const success = document.getElementById('step-success');
  if (success) { success.style.display='block'; success.classList.add('active'); }

  document.querySelectorAll('.progress-step').forEach(s => { s.classList.add('done'); s.classList.remove('active'); });
  window.scrollTo({ top:0, behavior:'smooth' });
};

/* ── HELPERS ── */
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function highlightEmpty(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.value.trim()) {
      el.style.borderColor = '#e74c3c';
      el.style.boxShadow   = '0 0 0 3px rgba(231,76,60,0.15)';
      el.addEventListener('input', () => { el.style.borderColor=''; el.style.boxShadow=''; }, { once:true });
    }
  });
}

let toastTimer;
function showToast(msg) {
  let t = document.getElementById('zeno-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'zeno-toast';
    t.style.cssText = `position:fixed;bottom:32px;left:50%;transform:translateX(-50%) translateY(20px);background:#1A1A2E;border:1px solid rgba(201,168,76,0.4);color:#F0EEE8;padding:14px 28px;border-radius:100px;font-family:'DM Sans',sans-serif;font-size:0.9rem;z-index:9999;opacity:0;transition:opacity 0.3s,transform 0.3s;pointer-events:none;box-shadow:0 8px 30px rgba(0,0,0,0.5);white-space:nowrap;`;
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = '1';
  t.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.opacity='0'; t.style.transform='translateX(-50%) translateY(20px)'; }, 3200);
}