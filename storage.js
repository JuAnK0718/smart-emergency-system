/* ============================================================
   SIGEU — storage.js
   Shared data layer using localStorage.
   All pages load this file to read/write emergencies and session.
   ============================================================ */

'use strict';

/* ── Storage keys ── */
const KEYS = {
  SESSION:     'sigeu_session',      // Current logged-in user
  EMERGENCIES: 'sigeu_emergencies',  // Array of emergency reports
  USERS:       'sigeu_users',        // Registered users array
};

/* ── Hardcoded credentials ── */
const CREDENTIALS = {
  citizen: { username: 'user',  password: '1234', role: 'citizen' },
  entity:  { username: 'admin', password: '1234', role: 'entity'  },
};

/* ── Emergency type catalogue ── */
const EMERGENCY_TYPES = {
  accident: { label: 'Accidente',  icon: '🚗', color: '#f59e0b' },
  fire:     { label: 'Incendio',   icon: '🔥', color: '#ef4444' },
  robbery:  { label: 'Robo',       icon: '🦹', color: '#8b5cf6' },
  medical:  { label: 'Emergencia médica', icon: '🏥', color: '#3b82f6' },
  other:    { label: 'Otro',       icon: '⚠️',  color: '#6b7280' },
};

/* ── Status catalogue ── */
const STATUS_TYPES = {
  pending:    { label: 'Pendiente',   color: '#f59e0b' },
  attending:  { label: 'Atendiendo',  color: '#3b82f6' },
  resolved:   { label: 'Resuelto',    color: '#22d46e' },
};

/* ============================================================
   SESSION helpers
   ============================================================ */

/**
 * Saves the authenticated user to localStorage.
 * @param {{ username: string, role: 'citizen'|'entity' }} user
 */
function saveSession(user) {
  localStorage.setItem(KEYS.SESSION, JSON.stringify(user));
}

/**
 * Reads the current session from localStorage.
 * @returns {{ username: string, role: string }|null}
 */
function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.SESSION));
  } catch {
    return null;
  }
}

/** Removes the session (logout). */
function clearSession() {
  localStorage.removeItem(KEYS.SESSION);
}

/* ============================================================
   EMERGENCY helpers
   ============================================================ */

/**
 * Returns the full list of emergencies stored in localStorage.
 * @returns {Array<Object>}
 */
function getEmergencies() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.EMERGENCIES)) || [];
  } catch {
    return [];
  }
}

/**
 * Saves the full emergencies array to localStorage.
 * @param {Array<Object>} list
 */
function saveEmergencies(list) {
  try {
    localStorage.setItem(KEYS.EMERGENCIES, JSON.stringify(list));
  } catch (e) {
    /* localStorage quota exceeded — strip photos and retry */
    console.warn('SIGEU: localStorage quota exceeded, saving without photos.');
    const stripped = list.map(em => ({ ...em, photo: em.photo ? '[foto_guardada]' : null }));
    try {
      localStorage.setItem(KEYS.EMERGENCIES, JSON.stringify(stripped));
    } catch (e2) {
      console.error('SIGEU: Could not save emergencies even without photos.', e2);
    }
  }
}

/**
 * Adds a new emergency report and returns it.
 * @param {{ type: string, description: string, location: string }} data
 * @param {{ username: string }} reporter
 * @returns {Object} The newly created emergency object
 */
function addEmergency(data, reporter) {
  const list = getEmergencies();

  const emergency = {
    id:          `EM-${Date.now()}`,
    type:        data.type,
    description: data.description || '',
    location:    data.location    || 'Sin ubicación',
    photo:       data.photo       || null,
    coords:      data.coords      || null,
    reporter:    reporter.username,
    status:      'pending',
    timestamp:   new Date().toISOString(),
  };

  list.unshift(emergency); // newest first
  saveEmergencies(list);
  return emergency;
}

/**
 * Updates the status of an emergency by ID.
 * @param {string} id
 * @param {string} newStatus - 'pending' | 'attending' | 'resolved'
 * @returns {boolean} true if found and updated
 */
function updateEmergencyStatus(id, newStatus) {
  const list = getEmergencies();
  const idx  = list.findIndex(e => e.id === id);
  if (idx === -1) return false;

  list[idx].status    = newStatus;
  list[idx].updatedAt = new Date().toISOString();
  saveEmergencies(list);
  return true;
}

/* ============================================================
   AUTHENTICATION
   ============================================================ */

/**
 * Returns all registered users from localStorage.
 */
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.USERS)) || [];
  } catch {
    return [];
  }
}

/**
 * Registers a new user.
 * @param {Object} data - { fullName, contact, password, role, entityName? }
 * @returns {{ ok: boolean, user?: Object, error?: string }}
 */
function registerUser(data) {
  const users = getUsers();

  const dup = users.find(u => u.contact === data.contact && u.role === data.role);
  if (dup) return { ok: false, error: 'Ya existe una cuenta con ese correo/celular.' };

  const user = {
    id:         `USR-${Date.now()}`,
    fullName:   data.fullName,
    contact:    data.contact,
    password:   data.password,
    role:       data.role,
    entityName: data.entityName || null,
    username:   data.contact,
    createdAt:  new Date().toISOString(),
  };

  users.push(user);
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  return { ok: true, user };
}

/**
 * Validates login credentials against hardcoded defaults AND registered users.
 * @param {string} username
 * @param {string} password
 * @param {string} selectedRole - 'citizen' | 'entity'
 * @returns {{ ok: boolean, user?: Object, error?: string }}
 */
function authenticate(username, password, selectedRole) {
  /* 1. Check hardcoded defaults */
  const cred = CREDENTIALS[selectedRole];
  if (cred && username === cred.username && password === cred.password) {
    return { ok: true, user: { username, role: selectedRole } };
  }

  /* 2. Check registered users */
  const users = getUsers();
  const found = users.find(u =>
    u.contact === username &&
    u.password === password &&
    u.role === selectedRole
  );

  if (found) {
    return {
      ok: true,
      user: {
        username:   found.contact,
        fullName:   found.fullName,
        role:       found.role,
        entityName: found.entityName || null,
      }
    };
  }

  return { ok: false, error: 'Usuario o contraseña incorrectos.' };
}

/* ============================================================
   ROUTE GUARD — call at top of protected pages
   ============================================================ */

/**
 * Redirects to login if there is no active session,
 * or if the session role doesn't match the required role.
 * @param {'citizen'|'entity'} requiredRole
 * @returns {{ username: string, role: string }} The valid session
 */
function requireRole(requiredRole) {
  const session = getSession();
  if (!session || session.role !== requiredRole) {
    window.location.href = 'index.html';
    throw new Error('Unauthorized'); // Stop further execution
  }
  return session;
}

/* ============================================================
   UTILITY
   ============================================================ */

/**
 * Formats an ISO timestamp into a human-readable Spanish string.
 * @param {string} isoString
 * @returns {string} e.g. "hoy, 14:35" or "ayer, 09:12"
 */
function formatTime(isoString) {
  const date  = new Date(isoString);
  const now   = new Date();
  const diff  = now - date;                           // ms
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);

  if (mins < 1)  return 'Ahora mismo';
  if (mins < 60) return `Hace ${mins} min`;
  if (hours < 24) return `Hace ${hours}h`;

  return date.toLocaleDateString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

/**
 * Generates a random location string for simulation purposes.
 * @returns {string}
 */
function randomLocation() {
  const places = [
    'Calle 72 con Cra 15, Bogotá',
    'Av. El Dorado, Bogotá',
    'Cra 7 con Calle 45, Bogotá',
    'Usaquén, Bogotá',
    'Kennedy, Bogotá',
    'Chapinero, Bogotá',
    'Suba, Bogotá',
    'Bosa, Bogotá',
  ];
  return places[Math.floor(Math.random() * places.length)];
}

/** Returns a promise resolving after `ms` milliseconds. */
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
