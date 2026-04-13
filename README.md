# ZENO — Premium Cab Booking & Aggregator

## Project Structure

```
Cab Booking/
├── config/
│   ├── api-keys.js          ← YOUR API KEYS GO HERE (never commit this)
│   └── api-keys.example.js  ← Safe template (commit this)
├── css/
│   ├── style.css
│   └── animations.css
├── js/
│   ├── main.js              ← Homepage + booking page logic
│   ├── mock-apis.js         ← Mock microservices for Uber/Ola/Rapido
│   └── aggregator.js        ← Aggregation engine (mock → real switch)
├── index.html               ← Homepage
├── booking.html             ← Direct booking (ZENO fleet)
├── aggregator.html          ← Price comparison (Uber / Ola / Rapido)
├── .gitignore
└── README.md
```

---

## Setting Up API Keys

1. Open `config/api-keys.js`
2. Replace the dummy values with your real keys (see comments in the file)
3. Set `useMock: false` for each platform you have keys for

### Where to get real keys

| Platform | Developer Portal | What you need |
|----------|-----------------|---------------|
| Uber | https://developer.uber.com | API Key + Client ID + Server Token |
| Ola | https://devportal.olacabs.com | API Key + App ID |
| Rapido | https://partners.rapido.bike | API Key + Partner ID |

---

## Mock vs Live

Each platform has a `useMock` flag in `config/api-keys.js`:

- `useMock: true`  → Uses `mock-apis.js` (works offline, no keys needed)
- `useMock: false` → Calls the real API endpoint with your key

You can go live one platform at a time.

---

## Running the Project

Open with Live Server in VS Code, or double-click `index.html`.
The aggregator page is at `aggregator.html`.

---

## Pages

| Page | URL | Description |
|------|-----|-------------|
| Home | `index.html` | Landing page with fleet showcase |
| Direct Booking | `booking.html` | Book ZENO's own fleet (4-step form + map) |
| Compare Rides | `aggregator.html` | Compare Uber, Ola, Rapido side-by-side |