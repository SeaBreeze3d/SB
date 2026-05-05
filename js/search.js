/**
 * SeaBreeze — Search Module
 * Nominatim (OpenStreetMap) geocoding with result flyTo.
 */

'use strict';

(function initSearch() {
  const appPage = document.getElementById('app-page');
  if (!appPage) return;

  const searchInput   = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const resultsList   = document.getElementById('search-results-list');
  const clearBtn      = document.getElementById('search-clear');

  if (!searchInput) return;

  // ─── Geocoding via Nominatim ────────────────────────────
  async function geocode(query) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=6&addressdetails=1`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'en' }
    });
    if (!res.ok) throw new Error('Geocoding request failed');
    return res.json();
  }

  // ─── Render Results ─────────────────────────────────────
  function renderResults(items) {
    resultsList.innerHTML = '';

    if (!items || items.length === 0) {
      resultsList.innerHTML = `<div class="search-no-results">No results found</div>`;
      return;
    }

    items.forEach(item => {
      const sub     = item.display_name || 'Unknown location';
      const name    = item.name || sub.split(',')[0];
      const lat     = parseFloat(item.lat);
      const lon     = parseFloat(item.lon);
      const typeIcon = getTypeIcon(item.type, item.class);

      const el = document.createElement('div');
      el.className = 'search-result-item';
      el.setAttribute('role', 'option');
      el.setAttribute('tabindex', '0');
      el.innerHTML = `
        <div class="search-result-icon">${typeIcon}</div>
        <div>
          <div class="search-result-name">${escapeHtml(name)}</div>
          <div class="search-result-sub">${escapeHtml(truncate(sub, 55))}</div>
        </div>
      `;

      const flyTo = () => {
        searchInput.value = name;
        clearBtn.classList.remove('hidden');
        hideResults();
        // Fly to location if Cesium is loaded
        if (window.MapController && window.MapController.flyTo) {
          window.MapController.flyTo(lon, lat);
        }
        Toast.info(`Flying to ${name}`, 2000);
      };

      el.addEventListener('click', flyTo);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') flyTo();
      });

      resultsList.appendChild(el);
    });
  }

  function renderLoading() {
    resultsList.innerHTML = `
      <div class="search-loading">
        <span class="spinner" style="width:16px;height:16px;"></span>
        <span>Searching…</span>
      </div>`;
  }

  function showResults() {
    show(searchResults);
  }
  function hideResults() {
    hide(searchResults);
  }

  // ─── Type Icons ─────────────────────────────────────────
  function getTypeIcon(type, cls) {
    const map = {
      city: '🏙️', town: '🏘️', village: '🏡', suburb: '🏢',
      country: '🌍', state: '🗺️',
      aeroway: '✈️', airport: '✈️',
      natural: '🌿', water: '💧', mountain: '⛰️', peak: '🏔️',
      railway: '🚆', road: '🛣️', highway: '🛣️',
      amenity: '📍', building: '🏛️',
    };
    return map[type] || map[cls] || '📍';
  }

  // ─── Helpers ────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  function truncate(str, n) {
    str = String(str);
    return str.length > n ? str.slice(0, n) + '…' : str;
  }

  // ─── Try parse coordinate string  "lat, lon" ────────────
  function tryParseCoords(query) {
    const match = query.match(/^(-?\d+\.?\d*)\s*[,\s]\s*(-?\d+\.?\d*)$/);
    if (!match) return null;
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat, lon };
  }

  // ─── Search handler ─────────────────────────────────────
  let currentQuery = '';

  const handleSearch = debounce(async (query) => {
    query = query.trim();
    if (!query || query.length < 2) {
      hideResults();
      return;
    }
    if (query === currentQuery) return;
    currentQuery = query;

    showResults();
    renderLoading();

    // Check for direct coordinate input
    const coords = tryParseCoords(query);
    if (coords) {
      const { lat, lon } = coords;
      resultsList.innerHTML = '';
      const el = document.createElement('div');
      el.className = 'search-result-item';
      el.setAttribute('role', 'option');
      el.setAttribute('tabindex', '0');
      el.innerHTML = `
        <div class="search-result-icon">📌</div>
        <div>
          <div class="search-result-name">Go to coordinates</div>
          <div class="search-result-sub">${formatCoord(lat, true)}, ${formatCoord(lon, false)}</div>
        </div>
      `;
      el.addEventListener('click', () => {
        hideResults();
        if (window.MapController?.flyTo) window.MapController.flyTo(lon, lat);
        Toast.info(`Flying to ${lat.toFixed(4)}, ${lon.toFixed(4)}`, 2000);
      });
      resultsList.appendChild(el);
      return;
    }

    try {
      const items = await geocode(query);
      if (query !== currentQuery) return; // Stale
      renderResults(items);
    } catch (err) {
      resultsList.innerHTML = `<div class="search-no-results">Search unavailable — check your connection</div>`;
    }
  }, 380);

  // ─── Event Listeners ────────────────────────────────────
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    toggle(clearBtn, !val);
    if (!val) {
      hideResults();
      currentQuery = '';
    } else {
      handleSearch(val);
    }
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchInput.value = '';
      hide(clearBtn);
      hideResults();
      currentQuery = '';
      searchInput.blur();
    }
    // Arrow key navigation
    if (e.key === 'ArrowDown') {
      const first = resultsList.querySelector('.search-result-item');
      if (first) { e.preventDefault(); first.focus(); }
    }
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    hide(clearBtn);
    hideResults();
    currentQuery = '';
    searchInput.focus();
  });

  // Hide on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#map-search')) hideResults();
  });

  // Keyboard nav within results
  resultsList.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      const next = document.activeElement.nextElementSibling;
      if (next) { e.preventDefault(); next.focus(); }
    }
    if (e.key === 'ArrowUp') {
      const prev = document.activeElement.previousElementSibling;
      if (prev) { e.preventDefault(); prev.focus(); }
      else { searchInput.focus(); }
    }
    if (e.key === 'Escape') {
      hideResults();
      searchInput.focus();
    }
  });

})();
