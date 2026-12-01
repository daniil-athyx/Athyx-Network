/**
 * Athyx Network — Global Firebase Chat & Live Online Users Rail
 * Persists across all browser tabs inside the top-level shell (index.html)
 */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  query,
  orderBy,
  limit,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { firebaseConfig } from './auth.js?v=2';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM refs
let chatDrawer = null;
let chatMessagesEl = null;
let chatForm = null;
let chatInput = null;
let chatSendBtn = null;
let chatCharCount = null;
let chatStatusBanner = null;
let chatCloseBtn = null;
let chatOnlineSub = null;
let dockChatBtn = null;
let unreadBadge = null;

let onlineRail = null;
let onlineListEl = null;
let onlineCountEl = null;
let onlineToggleBtn = null;

// State
let isDrawerOpen = false;
let unreadCount = 0;
let initialMessagesLoaded = false;
let lastSeenMessageId = null;
let currentAuthUser = null;
let heartbeatInterval = null;
let onlineUsersMap = new Map();
let presenceUsersMap = new Map();
let lastPresenceCutoffTimer = null;

function getDeviceId() {
  let id = localStorage.getItem('athyx_device_id');
  if (!id || id.length < 5) {
    id = 'dev_' + (crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).slice(2, 12) + Date.now().toString(36)));
    try { localStorage.setItem('athyx_device_id', id); } catch (e) {}
  }
  return id;
}

function getDisplayUsername() {
  const raw =
    currentAuthUser?.displayName ||
    localStorage.getItem('athyx_user') ||
    (currentAuthUser?.email ? currentAuthUser.email.split('@')[0] : '') ||
    'Member';
  const cleaned = raw.trim().replace(/\s+/g, '_').slice(0, 20);
  return cleaned || 'Member';
}

function showChatError(msg) {
  if (!chatStatusBanner) return;
  chatStatusBanner.textContent = msg;
  chatStatusBanner.classList.add('visible');
  clearTimeout(showChatError._t);
  showChatError._t = setTimeout(() => {
    chatStatusBanner.classList.remove('visible');
  }, 4500);
}

function formatTime(ts) {
  try {
    const d = ts?.toDate ? ts.toDate() : (ts ? new Date(ts) : new Date());
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}

function syncChromeTopOffset() {
  const container = document.getElementById('iframe-container');
  if (!container) return;
  const top = Math.max(0, Math.round(container.getBoundingClientRect().top));
  document.documentElement.style.setProperty('--athyx-chrome-top', `${top}px`);
}

function updateUnreadBadge() {
  if (!unreadBadge) return;
  if (unreadCount > 0 && !isDrawerOpen) {
    unreadBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    unreadBadge.classList.add('visible');
  } else {
    unreadBadge.classList.remove('visible');
  }
}

export function toggleAthyxChat(forceState) {
  if (!chatDrawer) return;
  isDrawerOpen = typeof forceState === 'boolean' ? forceState : !isDrawerOpen;
  syncChromeTopOffset();
  chatDrawer.classList.toggle('open', isDrawerOpen);
  if (dockChatBtn) {
    dockChatBtn.classList.toggle('active', isDrawerOpen);
  }
  if (isDrawerOpen) {
    unreadCount = 0;
    updateUnreadBadge();
    if (chatMessagesEl) {
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }
    setTimeout(() => chatInput?.focus(), 220);
  }
}
window.toggleAthyxChat = toggleAthyxChat;

function renderMessages(docs) {
  if (!chatMessagesEl) return;

  const wasAtBottom =
    chatMessagesEl.scrollHeight - chatMessagesEl.scrollTop - chatMessagesEl.clientHeight < 64;

  // docs are ordered desc from Firestore; reverse to display oldest -> newest
  const items = docs.slice().reverse();

  if (items.length === 0) {
    chatMessagesEl.innerHTML = `
      <div class="chat-empty-state">
        <i class="fa-regular fa-comments"></i>
        <span>No messages yet. Say hello to Athyx Network!</span>
      </div>`;
    return;
  }

  const newestId = items[items.length - 1].id;
  if (initialMessagesLoaded && newestId !== lastSeenMessageId && !isDrawerOpen) {
    const newestData = items[items.length - 1].data();
    if (!currentAuthUser || newestData.userId !== currentAuthUser.uid) {
      unreadCount += 1;
      updateUnreadBadge();
    }
  }
  lastSeenMessageId = newestId;
  initialMessagesLoaded = true;

  const frag = document.createDocumentFragment();
  const myUid = currentAuthUser?.uid || '';
  const myName = getDisplayUsername().toLowerCase();

  for (const snap of items) {
    const data = snap.data() || {};
    const author = String(data.nickname || 'Member');
    const text = String(data.text || '');
    const isOwn = (myUid && data.userId === myUid) || author.toLowerCase() === myName;

    const row = document.createElement('div');
    row.className = 'chat-msg-item' + (isOwn ? ' own' : '');

    const avatar = document.createElement('div');
    avatar.className = 'chat-msg-avatar';
    avatar.textContent = author.charAt(0).toUpperCase() || '?';

    const body = document.createElement('div');
    body.className = 'chat-msg-body';

    const meta = document.createElement('div');
    meta.className = 'chat-msg-meta';

    const nameEl = document.createElement('span');
    nameEl.className = 'chat-msg-author';
    nameEl.textContent = author;

    const timeEl = document.createElement('span');
    timeEl.className = 'chat-msg-time';
    timeEl.textContent = formatTime(data.createdAt);

    const textEl = document.createElement('div');
    textEl.className = 'chat-msg-text';
    textEl.textContent = text;

    meta.appendChild(nameEl);
    meta.appendChild(timeEl);
    body.appendChild(meta);
    body.appendChild(textEl);
    row.appendChild(avatar);
    row.appendChild(body);
    frag.appendChild(row);
  }

  chatMessagesEl.replaceChildren(frag);
  if (wasAtBottom || isDrawerOpen) {
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }
}

async function ensureUserProfileDoc(user, nickname) {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      nickname,
      username: nickname,
      role: 'member',
      banned: false,
      deviceId: getDeviceId(),
      online: true,
      lastSeen: serverTimestamp()
    });
  }
}

async function handleSendMessage(e) {
  if (e) e.preventDefault();
  if (!chatInput || !chatSendBtn) return;

  const text = chatInput.value.trim();
  if (!text) return;
  if (text.length > 100) {
    showChatError('Messages are limited to 100 characters.');
    return;
  }

  const user = auth.currentUser || currentAuthUser;
  if (!user || !user.uid) {
    showChatError('Please sign in to send messages in Athyx Chat.');
    return;
  }

  const nickname = getDisplayUsername();
  chatSendBtn.disabled = true;

  try {
    await ensureUserProfileDoc(user, nickname);
    await addDoc(collection(db, 'messages'), {
      text,
      nickname,
      userId: user.uid,
      createdAt: serverTimestamp()
    });
    chatInput.value = '';
    if (chatCharCount) chatCharCount.textContent = '0/100';
    if (chatMessagesEl) {
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }
  } catch (err) {
    console.error('[Athyx Chat] Send error:', err);
    if (err?.code === 'permission-denied') {
      showChatError('Unable to send message (account not verified or muted).');
    } else {
      showChatError('Failed to send message. Try again.');
    }
  } finally {
    chatSendBtn.disabled = false;
    chatInput.focus();
  }
}

// ==========================================================================
// REAL-TIME ONLINE USERS PRESENCE (Right Custom Rail)
// ==========================================================================
const ONLINE_WINDOW_MS = 3 * 60 * 1000; // 3 minutes

function renderOnlineRail() {
  if (!onlineListEl) return;

  const now = Date.now();
  const merged = new Map();
  const myUid = currentAuthUser?.uid || '';
  const myName = getDisplayUsername();
  const myKey = myUid || `name:${myName.toLowerCase()}`;

  const addEntry = (key, name, tsMs, uid) => {
    if (!name) return;
    if (tsMs && now - tsMs > ONLINE_WINDOW_MS) return;
    const normKey = uid || `name:${name.toLowerCase()}`;
    const existing = merged.get(normKey);
    if (!existing || tsMs > existing.tsMs) {
      merged.set(normKey, { key: normKey, name, tsMs: tsMs || now, uid: uid || '' });
    }
  };

  for (const [k, v] of onlineUsersMap.entries()) {
    addEntry(k, v.name, v.tsMs, v.uid);
  }
  for (const [k, v] of presenceUsersMap.entries()) {
    addEntry(k, v.name, v.tsMs, v.uid);
  }

  // Always include self if signed in or saved session exists
  if (myUid || localStorage.getItem('athyx_user')) {
    merged.set(myKey, { key: myKey, name: myName, tsMs: now, uid: myUid, isSelf: true });
  }

  const users = Array.from(merged.values()).sort((a, b) => {
    const aSelf = a.key === myKey || a.name.toLowerCase() === myName.toLowerCase();
    const bSelf = b.key === myKey || b.name.toLowerCase() === myName.toLowerCase();
    if (aSelf && !bSelf) return -1;
    if (!aSelf && bSelf) return 1;
    return a.name.localeCompare(b.name);
  });

  const count = Math.max(1, users.length);
  if (onlineCountEl) onlineCountEl.textContent = String(count);
  if (chatOnlineSub) chatOnlineSub.textContent = `${count} ${count === 1 ? 'user' : 'users'} online`;

  const frag = document.createDocumentFragment();
  for (const u of users) {
    const isSelf = u.key === myKey || u.name.toLowerCase() === myName.toLowerCase();
    const row = document.createElement('div');
    row.className = 'online-user-row' + (isSelf ? ' self' : '');
    row.title = isSelf ? `${u.name} (You)` : `${u.name} • Online`;

    const avatarWrap = document.createElement('div');
    avatarWrap.className = 'online-user-avatar-wrap';

    const avatar = document.createElement('div');
    avatar.className = 'online-user-avatar';
    avatar.textContent = u.name.charAt(0).toUpperCase() || '?';

    const dot = document.createElement('span');
    dot.className = 'online-user-dot';

    avatarWrap.appendChild(avatar);
    avatarWrap.appendChild(dot);

    const info = document.createElement('div');
    info.className = 'online-user-info';

    const nameEl = document.createElement('span');
    nameEl.className = 'online-user-name';
    nameEl.textContent = isSelf ? `${u.name} (You)` : u.name;

    const tagEl = document.createElement('span');
    tagEl.className = 'online-user-tag';
    tagEl.textContent = 'Online';

    info.appendChild(nameEl);
    info.appendChild(tagEl);

    row.appendChild(avatarWrap);
    row.appendChild(info);
    frag.appendChild(row);
  }

  onlineListEl.replaceChildren(frag);
}

async function sendPresenceHeartbeat(online = true) {
  const user = auth.currentUser || currentAuthUser;
  const username = getDisplayUsername();
  const presenceId = user?.uid || getDeviceId();

  try {
    await setDoc(
      doc(db, 'site_presence', presenceId),
      {
        username,
        uid: user?.uid || '',
        online,
        lastSeen: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {}

  if (user?.uid) {
    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data();
        await updateDoc(userRef, {
          nickname: d.nickname || username,
          username: d.username || username,
          role: d.role || 'member',
          banned: Boolean(d.banned),
          online,
          lastSeen: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (e) {}
  }
}

function startPresenceHeartbeat() {
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  sendPresenceHeartbeat(true);
  heartbeatInterval = setInterval(() => {
    if (!document.hidden) {
      sendPresenceHeartbeat(true);
    }
  }, 45000);
}

function initFirebaseListeners() {
  // 1. Real-time global chat messages
  const msgQuery = query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(60));
  onSnapshot(
    msgQuery,
    (snapshot) => {
      renderMessages(snapshot.docs);
    },
    (err) => {
      console.warn('[Athyx Chat] Messages listener error:', err);
    }
  );

  // 2. Real-time online users from `users` collection
  const usersQuery = query(collection(db, 'users'), where('online', '==', true));
  onSnapshot(
    usersQuery,
    (snapshot) => {
      onlineUsersMap.clear();
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() || {};
        const name = d.nickname || d.username || '';
        const tsMs = d.lastSeen?.toDate ? d.lastSeen.toDate().getTime() : 0;
        if (name) {
          onlineUsersMap.set(docSnap.id, { name, tsMs, uid: docSnap.id });
        }
      });
      renderOnlineRail();
    },
    (err) => {
      console.warn('[Athyx Chat] Users presence error:', err);
    }
  );

  // 3. Real-time presence from `site_presence` collection
  const cutoff = Timestamp.fromMillis(Date.now() - ONLINE_WINDOW_MS);
  const presenceQuery = query(collection(db, 'site_presence'), where('lastSeen', '>=', cutoff));
  onSnapshot(
    presenceQuery,
    (snapshot) => {
      presenceUsersMap.clear();
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() || {};
        if (d.online === false) return;
        const name = d.username || '';
        const tsMs = d.lastSeen?.toDate ? d.lastSeen.toDate().getTime() : Date.now();
        if (name) {
          presenceUsersMap.set(docSnap.id, { name, tsMs, uid: d.uid || '' });
        }
      });
      renderOnlineRail();
    },
    (err) => {
      console.warn('[Athyx Chat] Site presence error:', err);
    }
  );

  // Periodically prune stale entries from UI
  if (lastPresenceCutoffTimer) clearInterval(lastPresenceCutoffTimer);
  lastPresenceCutoffTimer = setInterval(renderOnlineRail, 30000);
}

function initChatUI() {
  chatDrawer = document.getElementById('athyx-chat-drawer');
  chatMessagesEl = document.getElementById('athyx-chat-messages');
  chatForm = document.getElementById('athyx-chat-form');
  chatInput = document.getElementById('athyx-chat-input');
  chatSendBtn = document.getElementById('athyx-chat-send');
  chatCharCount = document.getElementById('athyx-chat-char-count');
  chatStatusBanner = document.getElementById('athyx-chat-status');
  chatCloseBtn = document.getElementById('athyx-chat-close');
  chatOnlineSub = document.getElementById('athyx-chat-online-sub');
  dockChatBtn = document.getElementById('dock-chat-btn');
  unreadBadge = document.getElementById('chat-unread-badge');

  onlineRail = document.getElementById('athyx-online-rail');
  onlineListEl = document.getElementById('athyx-online-list');
  onlineCountEl = document.getElementById('athyx-online-count');
  onlineToggleBtn = document.getElementById('athyx-online-toggle');

  syncChromeTopOffset();
  window.addEventListener('resize', syncChromeTopOffset);

  if (dockChatBtn) {
    dockChatBtn.addEventListener('click', () => toggleAthyxChat());
  }
  if (chatCloseBtn) {
    chatCloseBtn.addEventListener('click', () => toggleAthyxChat(false));
  }
  if (chatForm) {
    chatForm.addEventListener('submit', handleSendMessage);
  }
  if (chatInput && chatCharCount) {
    chatInput.addEventListener('input', () => {
      chatCharCount.textContent = `${chatInput.value.length}/100`;
    });
  }

  // Right Online Rail collapse/expand toggle
  if (onlineRail && onlineToggleBtn) {
    const savedCollapsed = localStorage.getItem('athyx_online_rail_collapsed') === 'true';
    if (savedCollapsed) onlineRail.classList.add('collapsed');

    onlineToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const collapsed = onlineRail.classList.toggle('collapsed');
      localStorage.setItem('athyx_online_rail_collapsed', String(collapsed));
    });

    onlineRail.addEventListener('click', () => {
      if (onlineRail.classList.contains('collapsed')) {
        onlineRail.classList.remove('collapsed');
        localStorage.setItem('athyx_online_rail_collapsed', 'false');
      }
    });
  }

  // Close chat on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isDrawerOpen) {
      toggleAthyxChat(false);
    }
  });

  // Auth listener + presence heartbeat
  onAuthStateChanged(auth, (user) => {
    currentAuthUser = user;
    renderOnlineRail();
    startPresenceHeartbeat();
  });

  // Best-effort offline ping on unload
  window.addEventListener('pagehide', () => {
    sendPresenceHeartbeat(false);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      sendPresenceHeartbeat(true);
    }
  });

  initFirebaseListeners();
  renderOnlineRail();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChatUI);
} else {
  initChatUI();
}
