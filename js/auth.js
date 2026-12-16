/**
 * Athyx Network — Client Authentication & Gateway System
 * Powered by Firebase Auth & Firestore
 */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { 
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  indexedDBLocalPersistence,
  setPersistence,
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  onIdTokenChanged,
  updateProfile 
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  onSnapshot,
  serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

// Athyx Firebase Config
export const firebaseConfig = {
  apiKey: 'AIzaSyD6Yxgw8mvgQRmn87PtyfKl-pEUlbLRl7A',
  authDomain: 'athyx-network.firebaseapp.com',
  projectId: 'athyx-network',
  storageBucket: 'athyx-network.firebasestorage.app',
  messagingSenderId: '159446068149',
  appId: '1:159446068149:web:60062fc1ccb5b83e8e47fc'
};

// Restore Firebase localStorage auth key from backup if browser cleared firebase:* keys
const FB_AUTH_LS_KEY = `firebase:authUser:${firebaseConfig.apiKey}:[DEFAULT]`;
const FB_AUTH_BACKUP_KEY = 'athyx_fb_auth_backup';
try {
  if (!localStorage.getItem(FB_AUTH_LS_KEY)) {
    const backup = localStorage.getItem(FB_AUTH_BACKUP_KEY);
    if (backup) {
      localStorage.setItem(FB_AUTH_LS_KEY, backup);
    }
  }
} catch (e) {}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
let auth;
try {
  auth = initializeAuth(app, {
    persistence: [browserLocalPersistence, indexedDBLocalPersistence]
  });
} catch (e) {
  auth = getAuth(app);
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}
const db = getFirestore(app);

// Share live Firebase instances with same-origin child pages (e.g. pages/chat.html)
window.__ATHYX_AUTH__ = auth;
window.__ATHYX_DB__ = db;

function backupFirebaseAuthToken(user) {
  try {
    const raw = localStorage.getItem(FB_AUTH_LS_KEY);
    if (raw) {
      localStorage.setItem(FB_AUTH_BACKUP_KEY, raw);
    } else if (user && typeof user.toJSON === 'function') {
      localStorage.setItem(FB_AUTH_BACKUP_KEY, JSON.stringify(user.toJSON()));
    }
  } catch (e) {}
}

// Durable Session Persistence Helpers (localStorage + 365-day cookie fallback)
const SESSION_KEY = 'athyx_auth_session';
const SESSION_COOKIE = 'athyx_session';

function setSessionCookie(value) {
  try {
    const maxAge = 60 * 60 * 24 * 365; // 1 year
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
  } catch (e) {}
}

function getSessionCookie() {
  try {
    const match = document.cookie.match(new RegExp('(?:^|; )' + SESSION_COOKIE + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : null;
  } catch (e) {
    return null;
  }
}

function clearSessionCookie() {
  try {
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  } catch (e) {}
}

function saveSession(username, uid = '', email = '') {
  const cleanUser = (username || 'Member').trim() || 'Member';
  const payload = { username: cleanUser, uid: uid || '', email: email || '', signedInAt: Date.now() };
  try {
    localStorage.setItem('athyx_user', cleanUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch (e) {}
  setSessionCookie(cleanUser);
}

function readSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username) return parsed;
    }
  } catch (e) {}
  try {
    const legacy = localStorage.getItem('athyx_user');
    if (legacy) return { username: legacy, uid: '', email: '' };
  } catch (e) {}
  const fromCookie = getSessionCookie();
  if (fromCookie) {
    try { localStorage.setItem('athyx_user', fromCookie); } catch (e) {}
    return { username: fromCookie, uid: '', email: '' };
  }
  return null;
}

const PERSIST_CRED_KEY = 'athyx_persist_cred';

function savePersistCred(email, password) {
  try {
    if (!email || !password) return;
    const raw = JSON.stringify({ e: email, p: password });
    localStorage.setItem(PERSIST_CRED_KEY, btoa(unescape(encodeURIComponent(raw))));
  } catch (e) {}
}

function readPersistCred() {
  try {
    const enc = localStorage.getItem(PERSIST_CRED_KEY);
    if (!enc) return null;
    const parsed = JSON.parse(decodeURIComponent(escape(atob(enc))));
    if (parsed && parsed.e && parsed.p) return parsed;
  } catch (e) {}
  return null;
}

let silentReauthPromise = null;
async function ensureAuthenticatedSession(forceReauth = false) {
  if (explicitLogout) return null;
  if (!forceReauth && auth.currentUser) {
    try {
      await auth.currentUser.getIdToken(false);
      return auth.currentUser;
    } catch (_) {
      // Token expired and securetoken refresh failed — fall through to silent re-sign-in
    }
  }
  const cred = readPersistCred();
  if (!cred) return auth.currentUser || null;
  if (silentReauthPromise) return await silentReauthPromise;
  silentReauthPromise = (async () => {
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const userCred = await signInWithEmailAndPassword(auth, cred.e, cred.p);
      const u = userCred.user;
      if (u) {
        backupFirebaseAuthToken(u);
        const uname = u.displayName || (u.email ? u.email.split('@')[0] : '') || readSavedSession()?.username || 'Member';
        saveSession(uname, u.uid, u.email || '');
      }
      return u || null;
    } catch (e) {
      return auth.currentUser || null;
    } finally {
      silentReauthPromise = null;
    }
  })();
  return await silentReauthPromise;
}

window.__ATHYX_ENSURE_AUTH__ = ensureAuthenticatedSession;

function clearSavedSession() {
  try {
    localStorage.removeItem('athyx_user');
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(FB_AUTH_BACKUP_KEY);
    localStorage.removeItem(PERSIST_CRED_KEY);
  } catch (e) {}
  clearSessionCookie();
}

function collectDeviceSignals() {
  const parts = [
    navigator.platform || '',
    String(navigator.hardwareConcurrency || ''),
    String(navigator.deviceMemory || ''),
    navigator.language || '',
    (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; } })(),
    `${screen.width}x${screen.height}x${screen.colorDepth}`,
    String(window.devicePixelRatio || 1)
  ];
  try {
    const c = document.createElement('canvas');
    c.width = 220;
    c.height = 40;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial, sans-serif';
      ctx.fillStyle = '#f60';
      ctx.fillRect(10, 4, 60, 20);
      ctx.fillStyle = '#069';
      ctx.fillText('AthyxDeviceFP!2026', 4, 8);
      parts.push(c.toDataURL().slice(-64));
    }
  } catch (_) {}
  try {
    const glCanvas = document.createElement('canvas');
    const gl = glCanvas.getContext('webgl') || glCanvas.getContext('experimental-webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        parts.push(String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || ''));
        parts.push(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || ''));
      } else {
        parts.push(String(gl.getParameter(gl.RENDERER) || ''));
      }
    }
  } catch (_) {}
  return parts.join('|');
}

function fnv1aHex(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (ch + i);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

let cachedHardwareDeviceId = '';
let hardwareIdPromise = null;

async function computeHardwareDeviceId() {
  if (cachedHardwareDeviceId) return cachedHardwareDeviceId;
  if (hardwareIdPromise) return hardwareIdPromise;
  hardwareIdPromise = (async () => {
    const raw = collectDeviceSignals();
    let hex = '';
    try {
      if (crypto && crypto.subtle) {
        const bytes = new TextEncoder().encode(raw);
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
      }
    } catch (_) {}
    if (!hex) hex = fnv1aHex(raw);
    const id = `dev_${hex}`;
    cachedHardwareDeviceId = id;
    try { localStorage.setItem('athyx_device_id', id); } catch (_) {}
    return id;
  })();
  return hardwareIdPromise;
}

// Deterministic hardware Device ID (stays identical across alt accounts & incognito/cleared storage)
function getOrCreateDeviceId() {
  if (cachedHardwareDeviceId) return cachedHardwareDeviceId;
  const syncHex = fnv1aHex(collectDeviceSignals());
  const stored = localStorage.getItem('athyx_device_id') || '';
  const id = (stored && /^dev_[0-9a-f]{24}$/.test(stored)) ? stored : `dev_${syncHex}`;
  cachedHardwareDeviceId = id;
  try { localStorage.setItem('athyx_device_id', id); } catch (_) {}
  computeHardwareDeviceId().catch(() => {});
  return id;
}

// Convert username to Athyx internal email for Firebase Auth
function usernameToEmail(username) {
  const clean = username.trim().toLowerCase();
  if (clean.includes('@')) return clean;
  return `${clean}@athyx-network.local`;
}

// State
let isSignUpMode = false;
let currentUser = null;
let explicitLogout = false;
let unsubUserDoc = null;
let unsubDeviceBan = null;
let globalPresenceTimer = null;

async function sendGlobalPresence(online = true) {
  const saved = readSavedSession();
  const fbUser = auth.currentUser || currentUser;
  const username = (fbUser?.displayName || saved?.username || (fbUser?.email ? fbUser.email.split('@')[0] : '') || '').trim();
  if (!username) return;
  const uid = fbUser?.uid || saved?.uid || '';
  const presenceId = uid || getOrCreateDeviceId();

  try {
    await setDoc(
      doc(db, 'site_presence', presenceId),
      {
        username,
        uid,
        online: !!online,
        lastSeen: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {}

  if (auth.currentUser && auth.currentUser.uid) {
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data() || {};
        await updateDoc(userRef, {
          nickname: d.nickname || username,
          username: d.username || username,
          role: d.role || 'member',
          banned: Boolean(d.banned),
          online: !!online,
          lastSeen: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (e) {}
  }
}

function startGlobalPresenceHeartbeat() {
  if (globalPresenceTimer) clearInterval(globalPresenceTimer);
  sendGlobalPresence(true);
  globalPresenceTimer = setInterval(() => {
    if (!document.hidden && !explicitLogout) {
      sendGlobalPresence(true);
    }
  }, 45000);
}

function stopGlobalPresenceHeartbeat() {
  if (globalPresenceTimer) {
    clearInterval(globalPresenceTimer);
    globalPresenceTimer = null;
  }
}

function setAdminUIVisible(isAdmin) {
  localStorage.setItem('athyx_is_admin', isAdmin ? 'true' : 'false');
  const dropAdminBtn = document.getElementById('user-admin-btn');
  const dockAdminBtn = document.getElementById('dock-admin-btn');
  if (dropAdminBtn) dropAdminBtn.style.display = isAdmin ? 'flex' : 'none';
  if (dockAdminBtn) dockAdminBtn.style.display = isAdmin ? 'inline-flex' : 'none';
}

const BAN_STORAGE_KEY = 'athyx_banned_state';
let isDeviceBanActive = false;
let unsubStoredAccountBan = null;

function getStoredBanState() {
  try {
    const raw = localStorage.getItem(BAN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.type ? parsed : null;
  } catch (e) {
    return null;
  }
}

function setStoredBanState(type, reason, uid, deviceId) {
  try {
    localStorage.setItem(BAN_STORAGE_KEY, JSON.stringify({
      type: type || 'account',
      reason: reason || 'You are banned and can only play games.',
      uid: uid || '',
      deviceId: deviceId || ''
    }));
  } catch (e) {}
}

function clearStoredBanState() {
  try { localStorage.removeItem(BAN_STORAGE_KEY); } catch (e) {}
}

function clearBannedUserStats() {
  try {
    localStorage.removeItem('athyx_game_stats');
    localStorage.removeItem('athyx_points');
  } catch (e) {}
}

function applyBanRestrictionsUI() {
  const banned = isDeviceBanActive || Boolean(getStoredBanState());
  document.documentElement.classList.toggle('athyx-user-banned', banned);
  const chatDockBtn = document.querySelector('.nav-app-btn[data-tab="chat"]');
  const acctDockBtn = document.getElementById('nav-account-btn');
  if (chatDockBtn) chatDockBtn.style.display = banned ? 'none' : '';
  if (acctDockBtn) acctDockBtn.style.display = banned ? 'none' : '';
  if (banned) {
    clearBannedUserStats();
    if (gatewayOverlay) gatewayOverlay.classList.add('unlocked');
    if (typeof window.navigateRoute === 'function') {
      const activeUrl = (typeof window.getActiveTabUrl === 'function') ? window.getActiveTabUrl() : '';
      if (activeUrl === 'ath://chat' || activeUrl === 'ath://account' || activeUrl === 'ath://admin') {
        window.navigateRoute('ath://games');
      }
    }
  }
}

function watchStoredAccountBan() {
  if (unsubStoredAccountBan) {
    try { unsubStoredAccountBan(); } catch (e) {}
    unsubStoredAccountBan = null;
  }
  const stored = getStoredBanState();
  if (!stored || stored.type !== 'account' || !stored.uid) return;
  unsubStoredAccountBan = onSnapshot(doc(db, 'users', stored.uid), (snap) => {
    const d = snap.exists() ? (snap.data() || {}) : {};
    if (!snap.exists() || d.banned !== true) {
      clearStoredBanState();
      if (unsubStoredAccountBan) {
        try { unsubStoredAccountBan(); } catch (e) {}
        unsubStoredAccountBan = null;
      }
      applyBanRestrictionsUI();
    }
  }, () => {});
}

window.__ATHYX_IS_BANNED__ = () => isDeviceBanActive || Boolean(getStoredBanState());

function showPermabanScreen(reason, uid, deviceId, banType = 'account') {
  setStoredBanState(banType, reason, uid, deviceId);
  clearBannedUserStats();
  hidePermabanScreen();
  setAdminUIVisible(false);
  clearSavedSession();
  document.documentElement.classList.remove('auth-session-present');
  if (gatewayOverlay) gatewayOverlay.classList.add('unlocked');
  try { signOut(auth).catch(() => {}); } catch (e) {}
  applyBanRestrictionsUI();
  if (banType === 'account' && uid) {
    watchStoredAccountBan();
  }
  if (typeof window.navigateRoute === 'function') {
    const activeUrl = (typeof window.getActiveTabUrl === 'function') ? window.getActiveTabUrl() : '';
    if (activeUrl === 'ath://chat' || activeUrl === 'ath://account' || activeUrl === 'ath://admin') {
      window.navigateRoute('ath://games');
    }
  }
}

function hidePermabanScreen() {
  const overlay = document.getElementById('athyx-ban-screen');
  if (overlay) overlay.classList.remove('active');
}

function watchDeviceBan() {
  if (unsubDeviceBan) {
    try { unsubDeviceBan(); } catch (e) {}
    unsubDeviceBan = null;
  }
  const deviceId = getOrCreateDeviceId();
  unsubDeviceBan = onSnapshot(doc(db, 'banned_devices', deviceId), (snap) => {
    if (snap.exists()) {
      isDeviceBanActive = true;
      const d = snap.data() || {};
      showPermabanScreen(d.reason || 'This device is banned. You can only play games.', auth.currentUser?.uid || '', deviceId, 'device');
    } else {
      isDeviceBanActive = false;
      const stored = getStoredBanState();
      if (stored && stored.type === 'device') {
        clearStoredBanState();
      }
      applyBanRestrictionsUI();
    }
  }, () => {});
}

async function watchUserRoleAndBan(user) {
  if (unsubUserDoc) {
    try { unsubUserDoc(); } catch (e) {}
    unsubUserDoc = null;
  }
  if (!user || !user.uid) {
    setAdminUIVisible(false);
    return;
  }
  const isOwnerEmail = (user.email || '').toLowerCase() === 'athyx@athyx-network.local';
  if (isOwnerEmail) {
    setAdminUIVisible(true);
  }
  const deviceId = await computeHardwareDeviceId().catch(() => getOrCreateDeviceId());
  unsubUserDoc = onSnapshot(doc(db, 'users', user.uid), (snap) => {
    const d = snap.exists() ? (snap.data() || {}) : {};
    if (d.banned === true && !isOwnerEmail) {
      showPermabanScreen(d.banReason || 'Your account is banned. You can only play games.', user.uid, deviceId, 'account');
      return;
    }
    if (snap.exists() && d.deviceId !== deviceId && d.nickname && d.username && d.role) {
      updateDoc(doc(db, 'users', user.uid), {
        nickname: d.nickname,
        username: d.username,
        role: d.role,
        banned: Boolean(d.banned),
        deviceId
      }).catch(() => {});
    }
    const stored = getStoredBanState();
    if (stored && stored.type === 'account' && (!stored.uid || stored.uid === user.uid)) {
      clearStoredBanState();
      applyBanRestrictionsUI();
    }
    const isAdmin = isOwnerEmail || d.role === 'admin';
    setAdminUIVisible(isAdmin);
  }, () => {
    setAdminUIVisible(isOwnerEmail);
  });
}

// DOM Elements
let gatewayOverlay = null;
let authForm = null;
let usernameInput = null;
let passwordInput = null;
let confirmPwInput = null;
let confirmPwGroup = null;
let submitBtn = null;
let alertBox = null;
let alertText = null;
let tabSignInBtn = null;
let tabSignUpBtn = null;
let tabSlider = null;
let togglePwBtn = null;
let togglePwIcon = null;
let toggleLink = null;
let footerText = null;
let userProfileBtn = null;
let userProfileName = null;
let userDropdownMenu = null;
let userLogoutBtn = null;

function showAlert(message) {
  if (!alertBox || !alertText) return;
  alertText.textContent = message;
  alertBox.style.display = 'flex';
}

function hideAlert() {
  if (!alertBox) return;
  alertBox.style.display = 'none';
}

function setFormLoading(loading) {
  if (!submitBtn) return;
  submitBtn.disabled = loading;
  if (loading) {
    submitBtn.classList.add('loading');
  } else {
    submitBtn.classList.remove('loading');
  }
}

function setMode(signUp) {
  isSignUpMode = signUp;
  hideAlert();

  if (tabSlider) {
    if (signUp) tabSlider.classList.add('right');
    else tabSlider.classList.remove('right');
  }

  if (tabSignInBtn && tabSignUpBtn) {
    tabSignInBtn.classList.toggle('active', !signUp);
    tabSignUpBtn.classList.toggle('active', signUp);
  }

  if (confirmPwGroup) {
    confirmPwGroup.style.display = signUp ? 'flex' : 'none';
    if (confirmPwInput) confirmPwInput.required = signUp;
  }

  const signupRulesBox = document.getElementById('signupRulesBox');
  if (signupRulesBox) {
    signupRulesBox.style.display = signUp ? 'flex' : 'none';
  }
  if (usernameInput) {
    usernameInput.minLength = signUp ? 5 : 3;
    usernameInput.maxLength = signUp ? 9 : 20;
  }
  updateSignupRulesUI();

  const btnText = document.getElementById('authBtnText');
  if (btnText) {
    btnText.textContent = signUp ? 'Create Account' : 'Log In';
  }

  if (footerText && toggleLink) {
    if (signUp) {
      footerText.textContent = 'Already have an account?';
      toggleLink.innerHTML = 'Log in &rarr;';
    } else {
      footerText.textContent = "Don't have an account?";
      toggleLink.innerHTML = 'Create one now &rarr;';
    }
  }
}

function updateSignupRulesUI() {
  if (!isSignUpMode || !usernameInput) return;
  const val = usernameInput.value.trim();
  const hasVal = val.length > 0;

  const setRuleState = (id, passed) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('valid', 'invalid');
    const icon = el.querySelector('i');
    if (!hasVal) {
      if (icon) icon.className = 'fa-solid fa-circle-dot';
      return;
    }
    el.classList.add(passed ? 'valid' : 'invalid');
    if (icon) icon.className = passed ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';
  };

  setRuleState('rule-len', val.length > 4 && val.length < 10);
  setRuleState('rule-not-only-numbers', !/^\d+$/.test(val));
  setRuleState('rule-not-only-letters', /[^a-zA-Z]/.test(val));
  setRuleState('rule-chars', /^[a-zA-Z0-9_-]+$/.test(val));
}

async function handleFormSubmit(e) {
  if (e) e.preventDefault();
  hideAlert();

  const rawUsername = usernameInput ? usernameInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value : '';
  const confirmPassword = confirmPwInput ? confirmPwInput.value : '';

  // Validation
  if (!rawUsername) {
    showAlert('Please enter your username.');
    return;
  }

  if (isSignUpMode) {
    // Sign-up rules: 5-9 characters (longer than 4, shorter than 10), no numbers-only / school IDs, no letters-only
    if (rawUsername.length <= 4 || rawUsername.length >= 10) {
      showAlert('Username must be longer than 4 characters and shorter than 10 characters (5–9 characters).');
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(rawUsername)) {
      showAlert('Username can only contain letters, numbers, hyphens (-), or underscores (_) with no spaces.');
      return;
    }
    if (/^\d+$/.test(rawUsername)) {
      showAlert('Do not use your school ID or a numbers-only username.');
      return;
    }
    if (/^[a-zA-Z]+$/.test(rawUsername)) {
      showAlert('Username cannot be just letters. Include at least one number, underscore (_), or hyphen (-).');
      return;
    }
  } else {
    // Log-in validation: allow existing accounts (3-20 characters)
    const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
    if (!usernameRegex.test(rawUsername)) {
      showAlert('Username must be 3-20 characters and contain only letters, numbers, hyphens, or underscores (no spaces).');
      return;
    }
  }

  if (!password || password.length < 6) {
    showAlert('Password must be at least 6 characters.');
    return;
  }

  if (isSignUpMode) {
    if (password !== confirmPassword) {
      showAlert('Passwords do not match. Please re-type your password.');
      return;
    }
  }

  const email = usernameToEmail(rawUsername);
  setFormLoading(true);

  if (isSignUpMode) {
    // --- SIGN UP FLOW ---
    try {
      const deviceId = await computeHardwareDeviceId().catch(() => getOrCreateDeviceId());
      const devBanSnap = await getDoc(doc(db, 'banned_devices', deviceId)).catch(() => null);
      if ((devBanSnap && devBanSnap.exists()) || isDeviceBanActive || getStoredBanState()) {
        showAlert('You are banned from creating an account. You can only play games.');
        setFormLoading(false);
        return;
      }

      // 1. Check if username is already registered in usernames collection
      const usernameDocRef = doc(db, 'usernames', rawUsername.toLowerCase());
      const usernameSnap = await getDoc(usernameDocRef);
      if (usernameSnap.exists()) {
        showAlert('This username is already taken. Please choose another username.');
        setFormLoading(false);
        return;
      }

      // 2. Ensure persistent local storage before creating account
      await setPersistence(auth, browserLocalPersistence).catch(() => {});

      // 3. Create user in Firebase Auth
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCred.user;

      // 4. Update Auth Profile Display Name
      await updateProfile(user, { displayName: rawUsername });

      // 5. Register in Firestore usernames collection
      await setDoc(usernameDocRef, {
        uid: user.uid,
        email: email
      });

      // 6. Register user profile in Firestore users collection
      await setDoc(doc(db, 'users', user.uid), {
        nickname: rawUsername,
        username: rawUsername,
        role: 'member',
        banned: false,
        deviceId: deviceId
      });

      explicitLogout = false;
      savePersistCred(email, password);
      saveSession(rawUsername, user.uid, user.email || email);
      unlockGateway(user);
      console.log('[Athyx Auth] Successfully created account for:', rawUsername);

    } catch (err) {
      console.error('[Athyx Auth] Sign up error:', err);
      let msg = 'Failed to create account. Please try again.';
      if (err.code === 'auth/email-already-in-use') {
        msg = 'This username is already registered. Try logging in instead.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'Password should be at least 6 characters.';
      } else if (err.code === 'auth/network-request-failed') {
        msg = 'Network connection error. Check your internet connection.';
      } else if (err.message) {
        msg = err.message;
      }
      showAlert(msg);
      setFormLoading(false);
    }

  } else {
    // --- LOG IN FLOW ---
    try {
      const deviceId = await computeHardwareDeviceId().catch(() => getOrCreateDeviceId());
      const devBanSnap = await getDoc(doc(db, 'banned_devices', deviceId)).catch(() => null);
      if ((devBanSnap && devBanSnap.exists()) || isDeviceBanActive) {
        showAlert('This device is banned. You can only play games.');
        setFormLoading(false);
        return;
      }

      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      const user = userCred.user;
      const isOwnerEmail = (user.email || '').toLowerCase() === 'athyx@athyx-network.local';
      const userSnap = await getDoc(doc(db, 'users', user.uid)).catch(() => null);
      const userData = (userSnap && userSnap.exists()) ? (userSnap.data() || {}) : {};
      if (userData.banned === true && !isOwnerEmail) {
        showPermabanScreen(userData.banReason || 'Your account is banned. You can only play games.', user.uid, deviceId, 'account');
        showAlert('This account is banned. You can only play games.');
        setFormLoading(false);
        return;
      }
      clearStoredBanState();
      applyBanRestrictionsUI();

      const username = user.displayName || rawUsername;
      explicitLogout = false;
      savePersistCred(email, password);
      saveSession(username, user.uid, user.email || email);
      unlockGateway(user);
      console.log('[Athyx Auth] Logged in as:', username);

    } catch (err) {
      console.error('[Athyx Auth] Log in error:', err);
      let msg = 'Invalid username or password.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Incorrect username or password. Please try again.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Too many failed login attempts. Please wait a few moments and try again.';
      } else if (err.code === 'auth/network-request-failed') {
        msg = 'Network error. Please check your connection.';
      }
      showAlert(msg);
      setFormLoading(false);
    }
  }
}

// Unlock UI when authenticated
function unlockGateway(user) {
  currentUser = user;
  const saved = readSavedSession();
  const username = user?.displayName || saved?.username || 'Member';
  saveSession(username, user?.uid || saved?.uid || '', user?.email || saved?.email || '');
  document.documentElement.classList.add('auth-session-present');

  // Smoothly unlock and hide gateway overlay
  if (gatewayOverlay) {
    gatewayOverlay.classList.add('unlocked');
  }

  // Update navbar user pill
  if (userProfileName) {
    userProfileName.textContent = username;
  }
  const dropdownName = document.getElementById('dropdown-user-name');
  if (dropdownName) dropdownName.textContent = username;

  const dropdownAvatar = document.getElementById('dropdown-avatar-char');
  if (dropdownAvatar && username) {
    dropdownAvatar.textContent = username.charAt(0).toUpperCase();
  }

  backupFirebaseAuthToken(user);
  setTimeout(() => backupFirebaseAuthToken(auth.currentUser || user), 400);
  startGlobalPresenceHeartbeat();
  setFormLoading(false);

  if (pendingAuthRoute) {
    const dest = pendingAuthRoute;
    pendingAuthRoute = null;
    if (typeof window.navigateRoute === 'function') {
      window.navigateRoute(dest);
    }
  }
}

let pendingAuthRoute = null;

window.__ATHYX_IS_AUTHENTICATED__ = () => {
  return Boolean(currentUser || readSavedSession());
};

window.__ATHYX_OPEN_AUTH__ = (targetRoute = null) => {
  if (window.__ATHYX_IS_BANNED__()) {
    applyBanRestrictionsUI();
    return;
  }
  pendingAuthRoute = targetRoute || null;
  setMode(false);
  document.documentElement.classList.remove('auth-session-present');
  if (gatewayOverlay) {
    gatewayOverlay.classList.remove('unlocked');
  }
  setTimeout(() => usernameInput?.focus(), 120);
};

window.__ATHYX_CLOSE_AUTH__ = () => {
  pendingAuthRoute = null;
  if (gatewayOverlay) {
    gatewayOverlay.classList.add('unlocked');
  }
};

// Allow child pages (like account) to trigger logout
window.__ATHYX_LOGOUT__ = () => {
  logOutUser();
};

// Allow child pages (like chat) to trigger a quick sign-in modal if Firebase token expired
window.__ATHYX_OPEN_REAUTH__ = (message) => {
  setMode(false);
  const saved = readSavedSession();
  if (usernameInput && saved?.username && !usernameInput.value) {
    usernameInput.value = saved.username;
  }
  if (message) showAlert(message);
  document.documentElement.classList.remove('auth-session-present');
  if (gatewayOverlay) {
    gatewayOverlay.classList.remove('unlocked');
  }
  setTimeout(() => passwordInput?.focus(), 150);
};

// Keep main site accessible when not signed in; auth modal only opens for Chat / Account
function lockGateway() {
  currentUser = null;
  clearSavedSession();
  document.documentElement.classList.remove('auth-session-present');
  if (gatewayOverlay) {
    gatewayOverlay.classList.add('unlocked');
  }
  if (userProfileName) {
    userProfileName.textContent = 'Account';
  }
  if (userDropdownMenu) {
    userDropdownMenu.classList.remove('show');
  }
  if (explicitLogout && typeof window.navigateRoute === 'function') {
    window.navigateRoute('ath://home');
  }
  setFormLoading(false);
}

// Sign out
export async function logOutUser() {
  explicitLogout = true;
  stopGlobalPresenceHeartbeat();
  try {
    await sendGlobalPresence(false);
  } catch (_) {}
  try {
    clearSavedSession();
    document.documentElement.classList.remove('auth-session-present');
    await signOut(auth);
  } catch (err) {
    console.error('[Athyx Auth] Sign out error:', err);
  } finally {
    lockGateway();
  }
}

// Initialize Auth DOM bindings and listeners
export function initAuth() {
  gatewayOverlay = document.getElementById('athyx-auth-gateway');
  authForm = document.getElementById('authForm');
  usernameInput = document.getElementById('authUsername');
  passwordInput = document.getElementById('authPassword');
  confirmPwInput = document.getElementById('authConfirmPassword');
  confirmPwGroup = document.getElementById('confirmPwGroup');
  submitBtn = document.getElementById('authSubmitBtn');
  alertBox = document.getElementById('authAlert');
  alertText = document.getElementById('authAlertText');
  tabSignInBtn = document.getElementById('tabSignInBtn');
  tabSignUpBtn = document.getElementById('tabSignUpBtn');
  tabSlider = document.getElementById('authTabSlider');
  togglePwBtn = document.getElementById('togglePwBtn');
  togglePwIcon = document.getElementById('togglePwIcon');
  toggleLink = document.getElementById('authToggleLink');
  footerText = document.getElementById('authFooterText');
  userProfileBtn = document.getElementById('user-profile-btn');
  userProfileName = document.getElementById('user-profile-name');
  userDropdownMenu = document.getElementById('user-dropdown-menu');
  userLogoutBtn = document.getElementById('user-logout-btn');

  // Tab switching
  if (tabSignInBtn) tabSignInBtn.onclick = () => setMode(false);
  if (tabSignUpBtn) tabSignUpBtn.onclick = () => setMode(true);
  if (toggleLink) toggleLink.onclick = () => setMode(!isSignUpMode);

  const authCloseBtn = document.getElementById('authCloseBtn');
  if (authCloseBtn) {
    authCloseBtn.onclick = () => window.__ATHYX_CLOSE_AUTH__();
  }
  if (gatewayOverlay) {
    gatewayOverlay.addEventListener('click', (e) => {
      if (e.target === gatewayOverlay) window.__ATHYX_CLOSE_AUTH__();
    });
  }

  // Form submit
  if (authForm) authForm.onsubmit = handleFormSubmit;

  // Live sign-up username rule checklist
  if (usernameInput) {
    usernameInput.addEventListener('input', updateSignupRulesUI);
  }

  // Toggle password visibility
  if (togglePwBtn && passwordInput && togglePwIcon) {
    togglePwBtn.onclick = () => {
      const isPw = passwordInput.type === 'password';
      passwordInput.type = isPw ? 'text' : 'password';
      togglePwIcon.className = isPw ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
    };
  }

  // Account dropdown in navigation
  if (userProfileBtn && userDropdownMenu) {
    userProfileBtn.onclick = (e) => {
      e.stopPropagation();
      userDropdownMenu.classList.toggle('show');
    };
  }

  if (userLogoutBtn) {
    userLogoutBtn.onclick = (e) => {
      e.stopPropagation();
      logOutUser();
    };
  }

  const userAdminBtn = document.getElementById('user-admin-btn');
  if (userAdminBtn) {
    userAdminBtn.onclick = (e) => {
      e.stopPropagation();
      if (userDropdownMenu) userDropdownMenu.classList.remove('show');
      if (typeof window.navigateRoute === 'function') {
        window.navigateRoute('ath://admin');
      }
    };
  }

  computeHardwareDeviceId().then(() => {
    watchDeviceBan();
    watchStoredAccountBan();
    applyBanRestrictionsUI();
  }).catch(() => {
    watchDeviceBan();
    watchStoredAccountBan();
    applyBanRestrictionsUI();
  });

  document.addEventListener('click', (e) => {
    if (userDropdownMenu && !userDropdownMenu.contains(e.target) && e.target !== userProfileBtn) {
      userDropdownMenu.classList.remove('show');
    }
  });

  // Immediately restore saved session UI before Firebase finishes hydrating
  const initialSaved = readSavedSession();
  if (initialSaved && !explicitLogout) {
    unlockGateway({
      displayName: initialSaved.username,
      uid: initialSaved.uid,
      email: initialSaved.email
    });
  }

  // Listen to Firebase Auth state (wait for initial persistence hydration first)
  const startAuthListener = () => {
    // Keep backed-up Firebase auth token and local session synced on every token refresh
    onIdTokenChanged(auth, (user) => {
      if (user) {
        backupFirebaseAuthToken(user);
        const uname = user.displayName || (user.email ? user.email.split('@')[0] : '') || readSavedSession()?.username || 'Member';
        saveSession(uname, user.uid, user.email || '');
      }
    });

    // Proactive silent session renewal every 45 minutes (before 1-hour Firebase token expires)
    setInterval(() => {
      if (!explicitLogout) {
        ensureAuthenticatedSession(true).catch(() => {});
      }
    }, 45 * 60 * 1000);

    onAuthStateChanged(auth, (user) => {
      if (user) {
        explicitLogout = false;
        console.log('[Athyx Auth] Session detected:', user.uid, user.displayName);
        unlockGateway(user);
        watchUserRoleAndBan(user);
      } else {
        const saved = readSavedSession();
        if (!explicitLogout && saved) {
          console.log('[Athyx Auth] Preserving saved session across reload:', saved.username);
          unlockGateway({
            displayName: saved.username,
            uid: saved.uid,
            email: saved.email
          });
          if (saved.username && saved.username.toLowerCase() === 'athyx') {
            setAdminUIVisible(true);
          }
          // Silently re-authenticate in background so Firebase Auth never drops
          ensureAuthenticatedSession(true).catch(() => {});
        } else {
          setAdminUIVisible(false);
          console.log('[Athyx Auth] No active session. Gateway locked.');
          lockGateway();
        }
      }
    });
  };

  if (typeof auth.authStateReady === 'function') {
    auth.authStateReady().then(startAuthListener).catch(startAuthListener);
  } else {
    startAuthListener();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !explicitLogout && readSavedSession()) {
      sendGlobalPresence(true);
    }
  });
  window.addEventListener('pagehide', () => {
    stopGlobalPresenceHeartbeat();
    sendGlobalPresence(false);
  });
}

// Auto-run when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}
