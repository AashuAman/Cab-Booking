/* ================================================================
   ZENO — API KEYS TEMPLATE  (safe to commit to git)
   ================================================================
   1. Copy this file → rename to  api-keys.js
   2. Fill in your real keys
   3. Set useMock: false  for each platform you have keys for
   ================================================================ */

const ZENO_API_CONFIG = {

  uber: {
    apiKey:       "YOUR_UBER_API_KEY",
    clientId:     "YOUR_UBER_CLIENT_ID",
    clientSecret: "YOUR_UBER_CLIENT_SECRET",
    serverToken:  "YOUR_UBER_SERVER_TOKEN",
    baseUrl:      "https://api.uber.com/v1.2",
    useMock:      true
  },

  ola: {
    apiKey:       "YOUR_OLA_API_KEY",
    appId:        "YOUR_OLA_APP_ID",
    appSecret:    "YOUR_OLA_APP_SECRET",
    baseUrl:      "https://devapi.olacabs.com/v1",
    useMock:      true
  },

  rapido: {
    apiKey:       "YOUR_RAPIDO_API_KEY",
    partnerId:    "YOUR_RAPIDO_PARTNER_ID",
    secretToken:  "YOUR_RAPIDO_SECRET_TOKEN",
    baseUrl:      "https://api.rapido.bike/v1",
    useMock:      true
  },

  maps: {
    provider:     "openstreetmap",
    googleApiKey: "YOUR_GOOGLE_MAPS_KEY_IF_NEEDED",
    useMock:      false
  }

};

export default ZENO_API_CONFIG;