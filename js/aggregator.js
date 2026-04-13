/* ================================================================
   ZENO — AGGREGATOR ENGINE
   ================================================================
   Reads useMock flags from api-keys.js.
   If useMock = true  → calls mock-apis.js (works offline)
   If useMock = false → calls real platform endpoints

   Category filter mapping across platforms:
     economy  → UberGo, Ola Mini, Rapido Cab
     premium  → UberXL, Prime Sedan, Rapido Cab+
     bike     → UberMoto, Ola Bike, Rapido Bike
     auto     → UberAuto, Ola Auto, Rapido Auto
     luxury   → Uber Black, Ola Lux
     all      → everything
   ================================================================ */

import CONFIG from '../config/api-keys.js';
import {
  fetchUberEstimates,
  fetchOlaEstimates,
  fetchRapidoEstimates
} from './mock-apis.js';

/* ── FETCH WRAPPER ─────────────────────────────────────────── */
/* Switches between mock and real based on useMock flag */

async function getUberResults(params) {
  if (CONFIG.uber.useMock) return fetchUberEstimates(params);

  // Real Uber API call (when useMock = false)
  const res = await fetch(`${CONFIG.uber.baseUrl}/estimates/price`, {
    headers: {
      'Authorization': `Token ${CONFIG.uber.serverToken}`,
      'Content-Type': 'application/json'
    },
    // In production you'd pass start_latitude, end_latitude etc.
  });
  const raw = await res.json();
  return normaliseUberResponse(raw, params);
}

async function getOlaResults(params) {
  if (CONFIG.ola.useMock) return fetchOlaEstimates(params);

  const res = await fetch(`${CONFIG.ola.baseUrl}/products/fare/estimate?pickup_lat=${params.pickupLat}&pickup_lng=${params.pickupLng}&drop_lat=${params.dropLat}&drop_lng=${params.dropLng}`, {
    headers: { 'X-APP-TOKEN': CONFIG.ola.apiKey }
  });
  const raw = await res.json();
  return normaliseOlaResponse(raw, params);
}

async function getRapidoResults(params) {
  if (CONFIG.rapido.useMock) return fetchRapidoEstimates(params);

  const res = await fetch(`${CONFIG.rapido.baseUrl}/fare/estimate`, {
    method: 'POST',
    headers: {
      'api-key': CONFIG.rapido.apiKey,
      'partner-id': CONFIG.rapido.partnerId,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ pickup: { lat: params.pickupLat, lng: params.pickupLng }, drop: { lat: params.dropLat, lng: params.dropLng } })
  });
  const raw = await res.json();
  return normaliseRapidoResponse(raw, params);
}

/* ── NORMALISE REAL RESPONSES ──────────────────────────────── */
/* These transform real API responses into the same shape as mock */

function normaliseUberResponse(raw, params) {
  if (!raw.prices) return { platform: 'uber', status: 'error', data: [] };
  return {
    platform: 'uber', status: 'success',
    data: raw.prices.map(p => ({
      platform: 'uber', platformLabel: 'Uber',
      productId: p.product_id, productName: p.display_name,
      fare: Math.round((p.low_estimate + p.high_estimate) / 2),
      fareDisplay: `₹${Math.round((p.low_estimate + p.high_estimate) / 2)}`,
      fareMin: p.low_estimate, fareMax: p.high_estimate,
      surge: p.surge_multiplier > 1,
      surgeMultiplier: p.surge_multiplier,
      etaMinutes: Math.round(p.duration / 60),
      etaDisplay: `${Math.round(p.duration / 60)} min`,
      durationMin: Math.round(p.duration / 60),
      distanceKm: parseFloat((p.distance * 1.60934).toFixed(1)),
      driverRating: '4.5',
      driversNearby: 5,
      features: [],
      deepLink: `https://m.uber.com/ul/`
    }))
  };
}

function normaliseOlaResponse(raw, params) {
  if (!raw.categories) return { platform: 'ola', status: 'error', data: [] };
  return {
    platform: 'ola', status: 'success',
    data: raw.categories.map(c => ({
      platform: 'ola', platformLabel: 'Ola',
      productId: c.id, productName: c.display_name,
      fare: Math.round(c.fare.min_fare),
      fareDisplay: `₹${Math.round(c.fare.min_fare)}`,
      fareMin: c.fare.min_fare, fareMax: c.fare.max_fare,
      surge: c.surge > 1, surgeMultiplier: c.surge,
      etaMinutes: c.eta, etaDisplay: `${c.eta} min`,
      durationMin: c.ride_estimate,
      distanceKm: parseFloat((c.distance / 1000).toFixed(1)),
      driverRating: '4.4', driversNearby: 4,
      features: [], deepLink: `https://book.olacabs.com/`
    }))
  };
}

function normaliseRapidoResponse(raw, params) {
  if (!raw.data) return { platform: 'rapido', status: 'error', data: [] };
  return {
    platform: 'rapido', status: 'success',
    data: raw.data.map(s => ({
      platform: 'rapido', platformLabel: 'Rapido',
      productId: s.service_type, productName: s.name,
      fare: s.fare, fareDisplay: `₹${s.fare}`,
      fareMin: s.fare_min, fareMax: s.fare_max,
      surge: false, surgeMultiplier: 1,
      etaMinutes: s.eta, etaDisplay: `${s.eta} min`,
      durationMin: s.duration, distanceKm: s.distance_km,
      driverRating: '4.3', driversNearby: 6,
      features: [], deepLink: `https://rapido.bike/`
    }))
  };
}

/* ── MAIN AGGREGATION FUNCTION ─────────────────────────────── */

async function aggregateAllPlatforms(params) {
  const [uberRes, olaRes, rapidoRes] = await Promise.allSettled([
    getUberResults(params),
    getOlaResults(params),
    getRapidoResults(params)
  ]);

  const allResults = [];
  [uberRes, olaRes, rapidoRes].forEach(r => {
    if (r.status === 'fulfilled' && r.value.status === 'success') {
      allResults.push(...r.value.data);
    }
  });

  return allResults;
}

/* ── FIND BEST VALUE ────────────────────────────────────────── */

function findBestValues(results) {
  const byCategory = {};

  results.forEach(r => {
    if (!byCategory[r.category]) byCategory[r.category] = [];
    byCategory[r.category].push(r);
  });

  const bestIds = new Set();

  // Best overall price per category
  Object.values(byCategory).forEach(group => {
    const cheapest = group.reduce((a, b) => a.fare < b.fare ? a : b);
    cheapest._bestLabel = 'Best Price';
    bestIds.add(`${cheapest.platform}-${cheapest.productId}`);
  });

  // Fastest ETA across all
  if (results.length) {
    const fastest = results.reduce((a, b) => a.etaMinutes < b.etaMinutes ? a : b);
    const key = `${fastest.platform}-${fastest.productId}`;
    if (!bestIds.has(key)) {
      fastest._bestLabel = 'Fastest';
      bestIds.add(key);
    } else {
      fastest._bestLabel = fastest._bestLabel + ' · Fastest';
    }
  }

  return results;
}

export { aggregateAllPlatforms, findBestValues };