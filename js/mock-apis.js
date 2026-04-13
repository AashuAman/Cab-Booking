/* ================================================================
   ZENO — MOCK API MICROSERVICES
   ================================================================
   Simulates the real response shapes of Uber, Ola, and Rapido.
   When real API keys are set (useMock: false in api-keys.js),
   aggregator.js will call the real endpoints instead.

   Each mock:
   - Takes { pickupLat, pickupLng, dropLat, dropLng, distanceKm }
   - Returns a standardised response matching the real API shape
   - Adds realistic variance, surge pricing, and ETA simulation
   ================================================================ */

/* ── SHARED UTILITIES ─────────────────────────────────────── */

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
            Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) *
            Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

function simulateDelay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* Surge multiplier: higher during 8-10am, 5-8pm, and rain probability */
function getSurgeMultiplier() {
  const hour = new Date().getHours();
  const isPeak = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
  if (isPeak && Math.random() > 0.5) return randomBetween(1.3, 2.1);
  if (Math.random() > 0.85) return randomBetween(1.1, 1.4); // random minor surge
  return 1.0;
}

function formatRating(base) {
  return (base + randomBetween(-0.3, 0.3)).toFixed(1);
}

/* ── UBER MOCK ─────────────────────────────────────────────── */

const UBER_PRODUCTS = [
  { id: "ubergo",   name: "UberGo",    baseRate: 12, perKm: 8,   perMin: 1.2, minFare: 50,  capacity: 4, category: "economy"  },
  { id: "ubermoto", name: "UberMoto",  baseRate: 8,  perKm: 5,   perMin: 0.8, minFare: 30,  capacity: 1, category: "bike"     },
  { id: "uberxl",   name: "UberXL",    baseRate: 20, perKm: 14,  perMin: 2.0, minFare: 100, capacity: 6, category: "premium"  },
  { id: "uberauto", name: "UberAuto",  baseRate: 10, perKm: 7,   perMin: 1.0, minFare: 40,  capacity: 3, category: "auto"     },
  { id: "uberblack","name": "Uber Black",baseRate:35, perKm: 22,  perMin: 3.0, minFare: 200, capacity: 4, category: "luxury"   }
];

async function fetchUberEstimates(params) {
  await simulateDelay(randomInt(400, 900)); // simulate real network latency

  const { pickupLat, pickupLng, dropLat, dropLng } = params;
  const distKm = haversineKm(pickupLat, pickupLng, dropLat, dropLng);
  const surge  = getSurgeMultiplier();
  const durationMin = Math.round((distKm / 28) * 60); // ~28km/h avg

  const prices = UBER_PRODUCTS.map(p => {
    const baseFare = p.baseRate + (distKm * p.perKm) + (durationMin * p.perMin);
    const fare = Math.max(p.minFare, Math.round(baseFare * surge));
    const eta  = randomInt(3, 15);

    return {
      platform:      "uber",
      platformLabel: "Uber",
      productId:     p.id,
      productName:   p.name,
      category:      p.category,
      capacity:      p.capacity,
      fare:          fare,
      fareDisplay:   `₹${fare}`,
      fareMin:       Math.round(fare * 0.92),
      fareMax:       Math.round(fare * 1.08),
      surge:         surge > 1.0,
      surgeMultiplier: parseFloat(surge.toFixed(1)),
      etaMinutes:    eta,
      etaDisplay:    `${eta} min`,
      durationMin:   durationMin,
      distanceKm:    parseFloat(distKm.toFixed(1)),
      driverRating:  formatRating(4.5),
      driversNearby: randomInt(2, 12),
      cancellationFee: p.minFare > 100 ? "₹50" : "Free",
      features:      getUberFeatures(p.id),
      deepLink:      `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${pickupLat}&pickup[longitude]=${pickupLng}&dropoff[latitude]=${dropLat}&dropoff[longitude]=${dropLng}`
    };
  });

  return { platform: "uber", status: "success", data: prices };
}

function getUberFeatures(id) {
  const map = {
    ubergo:    ["AC", "GPS tracked", "Cash/UPI"],
    ubermoto:  ["Helmet provided", "Fast lane", "Cash/UPI"],
    uberxl:    ["6 seats", "AC", "Extra luggage"],
    uberauto:  ["No AC", "Quick booking", "Cash/UPI"],
    uberblack: ["Luxury sedan", "Professional driver", "Complimentary water"]
  };
  return map[id] || ["AC", "GPS tracked"];
}

/* ── OLA MOCK ──────────────────────────────────────────────── */

const OLA_CATEGORIES = [
  { id: "mini",        name: "Ola Mini",    baseRate: 11, perKm: 7,   perMin: 1.0, minFare: 45,  capacity: 4, category: "economy"  },
  { id: "prime_sedan", name: "Prime Sedan", baseRate: 18, perKm: 13,  perMin: 1.8, minFare: 90,  capacity: 4, category: "premium"  },
  { id: "prime_suv",   name: "Prime SUV",   baseRate: 24, perKm: 17,  perMin: 2.4, minFare: 150, capacity: 6, category: "suv"      },
  { id: "ola_auto",    name: "Ola Auto",    baseRate: 9,  perKm: 6,   perMin: 0.9, minFare: 35,  capacity: 3, category: "auto"     },
  { id: "bike",        name: "Ola Bike",    baseRate: 7,  perKm: 4.5, perMin: 0.7, minFare: 25,  capacity: 1, category: "bike"     },
  { id: "lux",         name: "Ola Lux",     baseRate: 30, perKm: 20,  perMin: 2.8, minFare: 180, capacity: 4, category: "luxury"   }
];

async function fetchOlaEstimates(params) {
  await simulateDelay(randomInt(300, 800));

  const { pickupLat, pickupLng, dropLat, dropLng } = params;
  const distKm = haversineKm(pickupLat, pickupLng, dropLat, dropLng);
  const surge  = getSurgeMultiplier();
  const durationMin = Math.round((distKm / 26) * 60);

  const categories = OLA_CATEGORIES.map(p => {
    const baseFare = p.baseRate + (distKm * p.perKm) + (durationMin * p.perMin);
    const fare = Math.max(p.minFare, Math.round(baseFare * surge));
    const eta  = randomInt(2, 14);

    return {
      platform:        "ola",
      platformLabel:   "Ola",
      productId:       p.id,
      productName:     p.name,
      category:        p.category,
      capacity:        p.capacity,
      fare:            fare,
      fareDisplay:     `₹${fare}`,
      fareMin:         Math.round(fare * 0.90),
      fareMax:         Math.round(fare * 1.10),
      surge:           surge > 1.0,
      surgeMultiplier: parseFloat(surge.toFixed(1)),
      etaMinutes:      eta,
      etaDisplay:      `${eta} min`,
      durationMin:     durationMin,
      distanceKm:      parseFloat(distKm.toFixed(1)),
      driverRating:    formatRating(4.4),
      driversNearby:   randomInt(1, 10),
      cancellationFee: fare > 100 ? "₹50" : "Free within 2 min",
      olaMoneyApplicable: Math.random() > 0.5,
      features:        getOlaFeatures(p.id),
      deepLink:        `https://book.olacabs.com/?utm_source=api&serviceType=${p.id}&pickupLat=${pickupLat}&pickupLng=${pickupLng}&dropLat=${dropLat}&dropLng=${dropLng}`
    };
  });

  return { platform: "ola", status: "success", data: categories };
}

function getOlaFeatures(id) {
  const map = {
    mini:        ["AC", "Hatchback", "Cash/OlaMoney"],
    prime_sedan: ["AC", "Sedan", "In-app payment"],
    prime_suv:   ["AC", "6 seats", "Extra boot space"],
    ola_auto:    ["Open sides", "Metered", "Cash only"],
    bike:        ["Helmet", "Fastest route", "Cash/OlaMoney"],
    lux:         ["Premium sedan", "Chauffeur", "Wi-Fi"]
  };
  return map[id] || ["AC", "GPS tracked"];
}

/* ── RAPIDO MOCK ───────────────────────────────────────────── */

const RAPIDO_SERVICES = [
  { id: "bike",     name: "Rapido Bike",  baseRate: 6,  perKm: 4,   perMin: 0.6, minFare: 20,  capacity: 1, category: "bike"    },
  { id: "auto",     name: "Rapido Auto",  baseRate: 8,  perKm: 5.5, perMin: 0.8, minFare: 30,  capacity: 3, category: "auto"    },
  { id: "cab_eco",  name: "Rapido Cab",   baseRate: 10, perKm: 7,   perMin: 1.0, minFare: 40,  capacity: 4, category: "economy" },
  { id: "cab_plus", name: "Rapido Cab+",  baseRate: 16, perKm: 12,  perMin: 1.5, minFare: 80,  capacity: 4, category: "premium" },
  { id: "parcel",   name: "Rapido Parcel",baseRate: 5,  perKm: 4,   perMin: 0.5, minFare: 25,  capacity: 1, category: "parcel"  }
];

async function fetchRapidoEstimates(params) {
  await simulateDelay(randomInt(200, 700));

  const { pickupLat, pickupLng, dropLat, dropLng } = params;
  const distKm = haversineKm(pickupLat, pickupLng, dropLat, dropLng);
  const surge  = getSurgeMultiplier();
  const durationMin = Math.round((distKm / 30) * 60);

  const services = RAPIDO_SERVICES.map(p => {
    const baseFare = p.baseRate + (distKm * p.perKm) + (durationMin * p.perMin);
    const fare = Math.max(p.minFare, Math.round(baseFare * surge));
    const eta  = randomInt(2, 10);

    return {
      platform:        "rapido",
      platformLabel:   "Rapido",
      productId:       p.id,
      productName:     p.name,
      category:        p.category,
      capacity:        p.capacity,
      fare:            fare,
      fareDisplay:     `₹${fare}`,
      fareMin:         Math.round(fare * 0.95),
      fareMax:         Math.round(fare * 1.05),
      surge:           surge > 1.0,
      surgeMultiplier: parseFloat(surge.toFixed(1)),
      etaMinutes:      eta,
      etaDisplay:      `${eta} min`,
      durationMin:     durationMin,
      distanceKm:      parseFloat(distKm.toFixed(1)),
      driverRating:    formatRating(4.3),
      driversNearby:   randomInt(2, 15),
      cancellationFee: "Free",
      rapidoCoinsEarned: Math.round(fare * 0.05),
      features:        getRapidoFeatures(p.id),
      deepLink:        `https://rapido.bike/`
    };
  });

  return { platform: "rapido", status: "success", data: services };
}

function getRapidoFeatures(id) {
  const map = {
    bike:     ["Helmet", "Beat traffic", "Earn coins"],
    auto:     ["3 seats", "AC optional", "Earn coins"],
    cab_eco:  ["AC", "4 seats", "Cashback coins"],
    cab_plus: ["AC", "Sedan", "Priority support"],
    parcel:   ["Express delivery", "Live tracking", "Photo proof"]
  };
  return map[id] || ["GPS tracked", "Earn coins"];
}

/* ── AGGREGATOR EXPORT ─────────────────────────────────────── */

async function fetchAllPlatforms(params) {
  const results = await Promise.allSettled([
    fetchUberEstimates(params),
    fetchOlaEstimates(params),
    fetchRapidoEstimates(params)
  ]);

  return results.map(r => r.status === "fulfilled" ? r.value : { status: "error", platform: "unknown" });
}

export {
  fetchUberEstimates,
  fetchOlaEstimates,
  fetchRapidoEstimates,
  fetchAllPlatforms,
  haversineKm
};