/**
 * SeaBreeze — Auth Module
 * Mock authentication (UI-only). Replace with real API calls.
 */

'use strict';

// ─── Mock User Store ──────────────────────────────────────
const MOCK_USERS = [
  {
    id: 'user-1',
    name: 'Zaur Mammadov',
    email: 'mammadov.zaur@seabreeze.az',
    password: null,
    role: 'Geospatial Analyst',
    initials: 'ZM',
  },
  {
    id: 'user-2',
    name: 'Jane Doe',
    email: 'jane.doe@seabreeze.io',
    password: null,
    role: 'Geospatial Analyst',
    initials: 'JD',
  },
  {
    id: 'user-3',
    name: 'Demo Viewer',
    email: 'demo@seabreeze.io',
    password: null,
    role: 'Viewer',
    initials: 'DV',
  },
];

// Any password with 4+ characters works for mock auth
const AUTH_KEY = 'sb_auth_user';
const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 hours

// ─── Auth API ─────────────────────────────────────────────
const Auth = {
  currentUser: null,

  /**
   * Attempt login with email and password.
   * Returns Promise<{user, error}>
   */
  async login(email, password) {
    // Simulate network latency
    await new Promise(r => setTimeout(r, 900 + Math.random() * 400));

    if (!email || !password) {
      return { user: null, error: 'Please enter your email and password.' };
    }

    const emailLower = email.trim().toLowerCase();
    const user = MOCK_USERS.find(u => u.email.toLowerCase() === emailLower);

    if (!user) {
      return { user: null, error: 'No account found with that email address.' };
    }
    if (password.length < 4) {
      return { user: null, error: 'Password must be at least 4 characters.' };
    }

    // Store session
    const { password: _password, ...publicUser } = user;
    const session = { ...publicUser, loginAt: Date.now() };
    Storage.set(AUTH_KEY, session);
    this.currentUser = session;

    return { user: session, error: null };
  },

  /**
   * Log out current user.
   */
  logout() {
    Storage.remove(AUTH_KEY);
    this.currentUser = null;
  },

  /**
   * Returns the current user session if valid, otherwise null.
   */
  getSession() {
    const session = Storage.get(AUTH_KEY);
    if (!session) return null;
    // Check session expiry
    if (Date.now() - session.loginAt > SESSION_TIMEOUT_MS) {
      this.logout();
      return null;
    }
    this.currentUser = session;
    return session;
  },

  /**
   * Returns true if a valid session exists.
   */
  isAuthenticated() {
    return !!this.getSession();
  },
};

// ─── Login Page Controller ────────────────────────────────
(function initLoginPage() {
  const loginPage = document.getElementById('login-page');
  if (!loginPage) return; // Not on login page

  // Redirect if already logged in
  if (Auth.isAuthenticated()) {
    window.location.href = 'app.html';
    return;
  }

  const form          = document.getElementById('login-form');
  const emailInput    = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const submitBtn     = document.getElementById('login-submit');
  const errorBox      = document.getElementById('login-error');
  const errorText     = document.getElementById('login-error-text');
  const togglePwdBtn  = document.getElementById('toggle-password');
  const eyeIcon       = document.getElementById('eye-icon');
  const forgotBtn     = document.getElementById('forgot-password');
  const ssoGoogle     = document.getElementById('sso-google');
  const ssoMicrosoft  = document.getElementById('sso-microsoft');
  const requestAccess = document.getElementById('request-access');

  // Password visibility toggle
  if (togglePwdBtn) {
    togglePwdBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      eyeIcon.innerHTML = isPassword
        ? `<path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>`
        : `<path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>`;
    });
  }

  // Show/hide error
  function showError(msg) {
    if (errorText) errorText.textContent = msg;
    show(errorBox);
  }
  function clearError() { hide(errorBox); }

  // Form submit
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const email    = emailInput?.value?.trim() || '';
      const password = passwordInput?.value || '';

      // Basic validation
      if (!email) { showError('Please enter your email address.'); emailInput?.focus(); return; }
      if (!password) { showError('Please enter your password.'); passwordInput?.focus(); return; }

      // Loading state
      submitBtn.classList.add('loading');
      submitBtn.disabled = true;
      const loader = submitBtn.querySelector('.btn-loader');
      if (loader) loader.classList.remove('hidden');

      const { user, error } = await Auth.login(email, password);

      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
      if (loader) loader.classList.add('hidden');

      if (error) {
        showError(error);
        passwordInput?.focus();
        passwordInput.value = '';
        return;
      }

      window.location.href = 'app.html';
    });
  }

  // Forgot password
  if (forgotBtn) {
    forgotBtn.addEventListener('click', () => {
      Toast.info('Password reset link sent! (Mock — check your inbox)', 4000);
    });
  }

  // SSO buttons
  [ssoGoogle, ssoMicrosoft].forEach(btn => {
    if (btn) btn.addEventListener('click', () => {
      Toast.info('SSO integration coming soon.', 3000);
    });
  });

  // Request access
  if (requestAccess) {
    requestAccess.addEventListener('click', (e) => {
      e.preventDefault();
      Toast.info('Contact your administrator for access.', 4000);
    });
  }
})();

// ─── App Page Auth Guard ──────────────────────────────────
(function initAppAuth() {
  const appPage = document.getElementById('app-page');
  if (!appPage) return;

  const session = Auth.getSession();
  if (!session) {
    window.location.href = 'index.html';
    return;
  }

  // Populate user info in header
  const nameEl      = document.getElementById('header-user-name');
  const avatarEl    = document.getElementById('user-avatar-initials');
  const ddNameEl    = document.getElementById('dropdown-user-name');
  const ddEmailEl   = document.getElementById('dropdown-user-email');

  if (nameEl)    nameEl.textContent    = session.name;
  if (avatarEl)  avatarEl.textContent  = session.initials;
  if (ddNameEl)  ddNameEl.textContent  = session.name;
  if (ddEmailEl) ddEmailEl.textContent = session.email;

  // User dropdown toggle
  const userMenuBtn  = document.getElementById('user-menu-btn');
  const userDropdown = document.getElementById('user-dropdown');

  if (userMenuBtn && userDropdown) {
    userMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !userDropdown.classList.contains('hidden');
      userMenuBtn.setAttribute('aria-expanded', String(!isOpen));
      toggle(userDropdown, isOpen);
    });

    document.addEventListener('click', () => {
      hide(userDropdown);
      userMenuBtn.setAttribute('aria-expanded', 'false');
    });
    userDropdown.addEventListener('click', e => e.stopPropagation());
  }

  // Logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      Auth.logout();
      Toast.info('You have been signed out.');
      setTimeout(() => { window.location.href = 'index.html'; }, 800);
    });
  }

  // Nav items
  const navItems = qsa('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      if (item.dataset.view !== 'map') {
        Toast.info('This view is coming soon.', 2500);
      }
    });
  });
})();

// Expose Auth globally
window.Auth = Auth;
