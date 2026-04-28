/**
 * SeaBreeze — Utility Functions
 */

'use strict';

// ─── Toast Notifications ──────────────────────────────────
const Toast = {
  show(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: '✓',
      error:   '✕',
      info:    'ℹ',
      warning: '⚠',
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto remove
    const remove = () => {
      toast.classList.add('toast-removing');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
      setTimeout(() => toast.remove(), 400);
    };
    setTimeout(remove, duration);
    toast.addEventListener('click', remove);
  },

  success(msg, dur) { this.show(msg, 'success', dur); },
  error(msg, dur)   { this.show(msg, 'error', dur || 5000); },
  info(msg, dur)    { this.show(msg, 'info', dur); },
  warn(msg, dur)    { this.show(msg, 'warning', dur); },
};

// ─── DOM helpers ─────────────────────────────────────────
function qs(selector, context = document) {
  return context.querySelector(selector);
}
function qsa(selector, context = document) {
  return Array.from(context.querySelectorAll(selector));
}

function show(el) {
  if (el) el.classList.remove('hidden');
}
function hide(el) {
  if (el) el.classList.add('hidden');
}
function toggle(el, force) {
  if (el) el.classList.toggle('hidden', force);
}

// ─── Debounce ─────────────────────────────────────────────
function debounce(fn, wait = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

// ─── Format coordinates ───────────────────────────────────
function formatCoord(deg, isLat) {
  if (deg === null || deg === undefined || isNaN(deg)) return '—';
  const abs = Math.abs(deg).toFixed(4);
  const dir = isLat
    ? (deg >= 0 ? 'N' : 'S')
    : (deg >= 0 ? 'E' : 'W');
  return `${abs}° ${dir}`;
}

// ─── Local Storage helpers ────────────────────────────────
const Storage = {
  get(key, fallback = null) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* ignore quota errors */ }
  },
  remove(key) { localStorage.removeItem(key); },
};

// ─── Expose globals ───────────────────────────────────────
window.Toast   = Toast;
window.qs      = qs;
window.qsa     = qsa;
window.show    = show;
window.hide    = hide;
window.toggle  = toggle;
window.debounce = debounce;
window.formatCoord = formatCoord;
window.Storage = Storage;
