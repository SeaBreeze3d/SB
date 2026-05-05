# SeaBreeze — Geospatial Intelligence Platform

A modern, ocean-inspired geospatial web application powered by **CesiumJS** and **Cesium Ion**. Visualize terrain, satellite imagery, and 3D city models in an interactive globe viewer.

---

## Quick Start

> **No build tools required.** This app runs entirely in the browser.

### Option 1 — Python local server (recommended)

```bash
# Python 3
python -m http.server 8080

# Then open:
# http://localhost:8080/index.html
```

### Option 2 — Node.js (if available)

```bash
npx serve .
# or
npx http-server . -p 8080
```

### Option 3 — VS Code Live Server

Install the **Live Server** extension, right-click `index.html` → **Open with Live Server**.

### Option 4 — Direct file open

Double-click `index.html`.

> Warning: Cesium asset loading and Ion requests may fail when the app is opened via `file://` in the browser. For reliable behavior, use a local HTTP server.

Note: some browsers restrict `fetch()` for local files (CORS), so a local server is preferred for geocoding search.

---

## Login Credentials (Mock Auth)

| Email                     | Password       | Role                |
|---------------------------|----------------|---------------------|
| `mammadov.zaur@seabreeze.az` | any (≥4 chars) | Geospatial Analyst  |
| `jane.doe@seabreeze.io`   | any (≥4 chars) | Geospatial Analyst  |
| `demo@seabreeze.io`       | any (≥4 chars) | Viewer              |

> Auth is UI-only / mock. Replace `js/auth.js` with real API calls for production.

---

## Project Structure

```
seabreeze/
├── index.html          # Login page
├── app.html            # Main map application
├── css/
│   ├── main.css        # Design system, variables, shared components
│   ├── login.css       # Login page styles
│   └── app.css         # App shell, map, sidebar, header styles
├── js/
│   ├── utils.js        # Toast, DOM helpers, debounce, storage
│   ├── auth.js         # Mock auth, session management, login/logout UI
│   ├── search.js       # Nominatim geocoding + location search
│   ├── layers.js       # Layer panel, toggle, opacity, drag-reorder
│   └── map.js          # CesiumJS init, scene modes, layer API
└── assets/             # (empty — for future icons/images)
```

---

## Cesium Ion Token

The app ships with a **demo token** for development. To use your own:

1. Sign up at [ion.cesium.com](https://ion.cesium.com)
2. Create an access token
3. Open `js/map.js` and replace the token:

```js
const CESIUM_ION_TOKEN = 'YOUR_TOKEN_HERE';
```

---

## Features

| Feature | Description |
|---------|-------------|
| **3D Globe** | Full Cesium 3D world with atmosphere, lighting, fog |
| **2D / 3D / Columbus** | Scene mode switcher in the header |
| **Terrain** | Cesium World Terrain (Ion asset 1) |
| **Imagery** | Bing Maps Aerial (fallback: OpenStreetMap) |
| **OSM Buildings** | 3D photorealistic buildings tileset (Ion #96188) |
| **Night Lights** | NASA VIIRS Black Marble WMS overlay |
| **Layer Panel** | Toggle, opacity slider, drag-to-reorder |
| **Search** | Nominatim geocoding with keyboard navigation |
| **Coordinates** | Live lat/lon/altitude readout on mouseover |
| **Compass** | Rotates with heading, click to reset north |
| **User Auth** | Login page with session persistence |
| **Responsive** | Desktop + tablet layouts |

---

## Replacing Mock Auth

The `Auth` object in `js/auth.js` exposes a `login(email, password)` method that returns `{ user, error }`. Replace the body with a real `fetch()` call:

```js
async login(email, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) return { user: null, error: data.message };
  Storage.set(AUTH_KEY, { ...data.user, loginAt: Date.now() });
  this.currentUser = data.user;
  return { user: data.user, error: null };
}
```

---

## Browser Support

Modern browsers with WebGL support: Chrome 90+, Firefox 88+, Edge 90+, Safari 15+.

---

## License

© 2024 SeaBreeze Technologies. All rights reserved.
"# SB" 
