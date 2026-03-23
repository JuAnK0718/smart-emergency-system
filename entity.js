/* ============================================================
   SIGEU — entity.js
   Entity panel: real-time emergency feed, filters, status management
   ============================================================ */

'use strict';

/* ── Route guard: only entities can access this page ── */
const session = requireRole('entity');

/* ── DOM references ── */
const topbarUser    = document.getElementById('topbarUser');
const logoutBtn     = document.getElementById('logoutBtn');
const emergencyList = document.getElementById('emergencyList');
const emptyState    = document.getElementById('emptyState');
const lastUpdate    = document.getElementById('lastUpdate');
const filterBtns    = Array.from(document.querySelectorAll('.filter-btn'));

/* ── State ── */
let currentFilter    = 'all';   // active filter tab
let lastKnownIds     = new Set(); // IDs rendered on last cycle (detect new ones)
let previousCount    = 0;        // to detect new arrivals for animation

/* ── Polling interval (ms) — checks localStorage every 3 seconds ── */
const POLL_INTERVAL = 3000;

/* ============================================================
   INIT
   ============================================================ */

function init() {
  topbarUser.textContent = `🏛️ ${session.username}`;
  renderDashboard();

  /* Start real-time polling loop */
  setInterval(renderDashboard, POLL_INTERVAL);
}

init();

/* ============================================================
   LOGOUT
   ============================================================ */

logoutBtn.addEventListener('click', function () {
  clearSession();
  window.location.href = 'index.html';
});

/* ============================================================
   FILTERS
   ============================================================ */

filterBtns.forEach(btn => {
  btn.addEventListener('click', function () {
    filterBtns.forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    currentFilter = this.dataset.filter;
    renderDashboard();
  });
});

/* ============================================================
   MAIN RENDER — called on init and every POLL_INTERVAL
   ============================================================ */

/**
 * Reads all emergencies from localStorage, updates stats,
 * then re-renders only cards that have changed (add/update).
 * This prevents full DOM re-renders on every tick.
 */
function renderDashboard() {
  const all = getEmergencies();

  /* ── Update KPI stats ── */
  updateStats(all);

  /* ── Apply active filter ── */
  const filtered = currentFilter === 'all'
    ? all
    : all.filter(e => e.status === currentFilter);

  /* ── Detect new emergencies (for animation) ── */
  const currentIds = new Set(filtered.map(e => e.id));
  const newIds     = [...currentIds].filter(id => !lastKnownIds.has(id));

  /* ── Toggle empty state ── */
  emptyState.style.display = filtered.length === 0 ? 'block' : 'none';

  /* ── Smart re-render: update existing, add new, remove stale ── */
  const renderedIds = new Set(
    [...emergencyList.querySelectorAll('.em-card')].map(c => c.dataset.id)
  );

  /* Remove cards no longer in the filtered list */
  renderedIds.forEach(id => {
    if (!currentIds.has(id)) {
      const el = emergencyList.querySelector(`[data-id="${id}"]`);
      if (el) el.remove();
    }
  });

  /* Add new cards at the top; update existing ones */
  filtered.forEach((emergency, index) => {
    const existing = emergencyList.querySelector(`[data-id="${emergency.id}"]`);

    if (existing) {
      /* Update status selector and card class if status changed */
      updateCardStatus(existing, emergency.status);
    } else {
      /* Create a new card and insert at the right position */
      const card = buildEmergencyCard(emergency, newIds.includes(emergency.id));

      /* Insert before the card that comes after this one in filtered order */
      const nextCard = emergencyList.querySelector(
        `.em-card:nth-of-type(${index + 1})`
      );
      if (nextCard) {
        emergencyList.insertBefore(card, nextCard);
      } else {
        emergencyList.appendChild(card);
      }
    }
  });

  /* ── Update tracking set and timestamp ── */
  lastKnownIds = currentIds;

  const now  = new Date();
  const time = now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  lastUpdate.textContent = `Última actualización: ${time}`;
}

/* ============================================================
   STATS
   ============================================================ */

/**
 * Updates the four KPI stat cards.
 * @param {Array} emergencies - Full unfiltered list
 */
function updateStats(emergencies) {
  document.getElementById('valTotal').textContent =
    emergencies.length;

  document.getElementById('valPending').textContent =
    emergencies.filter(e => e.status === 'pending').length;

  document.getElementById('valAttending').textContent =
    emergencies.filter(e => e.status === 'attending').length;

  document.getElementById('valResolved').textContent =
    emergencies.filter(e => e.status === 'resolved').length;
}

/* ============================================================
   CARD BUILDER
   ============================================================ */

/**
 * Creates a full emergency card DOM element.
 * @param {Object}  emergency - The emergency data object
 * @param {boolean} isNew     - Whether to apply the "new" highlight animation
 * @returns {HTMLElement}
 */
function buildEmergencyCard(emergency, isNew) {
  const typeInfo   = EMERGENCY_TYPES[emergency.type]  || EMERGENCY_TYPES.other;
  const statusInfo = STATUS_TYPES[emergency.status]   || STATUS_TYPES.pending;

  const card = document.createElement('div');
  card.className  = `em-card status-${emergency.status}${isNew ? ' is-new' : ''}`;
  card.dataset.id = emergency.id;
  card.setAttribute('role', 'article');
  card.setAttribute('aria-label', `Emergencia ${typeInfo.label} - ${statusInfo.label}`);

  card.innerHTML = `
    <span class="em-type-icon" aria-hidden="true">${typeInfo.icon}</span>

    <div class="em-body">
      <div class="em-top">
        <span class="em-title">${typeInfo.label}</span>
        <span class="em-id">${emergency.id}</span>
      </div>

      <p class="em-meta">
        📍 ${emergency.location}
        &nbsp;·&nbsp;
        👤 Reportado por: <strong>${emergency.reporter}</strong>
        &nbsp;·&nbsp;
        🕐 ${formatTime(emergency.timestamp)}
      </p>

      ${emergency.coords
        ? `<p class="em-coords">🛰 Coordenadas: ${emergency.coords.lat}, ${emergency.coords.lng}
             <a class="em-map-link" href="https://www.google.com/maps?q=${emergency.coords.lat},${emergency.coords.lng}" target="_blank" rel="noopener">Ver en mapa →</a>
           </p>`
        : ''}

      ${emergency.description
        ? `<p class="em-desc">"${emergency.description}"</p>`
        : ''}

      ${emergency.photo
        ? `<div class="em-photo-wrap">
             <img src="${emergency.photo}" class="em-photo" alt="Foto del reporte" loading="lazy"/>
           </div>`
        : ''}

      <select
        class="em-status-select status-${emergency.status}"
        data-id="${emergency.id}"
        aria-label="Cambiar estado de la emergencia"
      >
        <option value="pending"   ${emergency.status === 'pending'   ? 'selected' : ''}>🔴 Pendiente</option>
        <option value="attending" ${emergency.status === 'attending' ? 'selected' : ''}>🔵 Atendiendo</option>
        <option value="resolved"  ${emergency.status === 'resolved'  ? 'selected' : ''}>✅ Resuelto</option>
      </select>
    </div>
  `;

  /* Attach status change handler */
  const select = card.querySelector('.em-status-select');
  select.addEventListener('change', handleStatusChange);

  return card;
}

/* ============================================================
   STATUS UPDATE
   ============================================================ */

/**
 * Updates the visual status of an existing card without rebuilding it.
 * @param {HTMLElement} card
 * @param {string} status
 */
function updateCardStatus(card, status) {
  /* Sync the card's status class */
  card.classList.remove('status-pending', 'status-attending', 'status-resolved');
  card.classList.add(`status-${status}`);

  /* Sync the select element */
  const select = card.querySelector('.em-status-select');
  if (select && select.value !== status) {
    select.value = status;
    select.className = `em-status-select status-${status}`;
  }
}

/**
 * Handles a status change triggered by the entity user.
 * Saves the new status to localStorage immediately.
 * @param {Event} e - Change event from select element
 */
function handleStatusChange(e) {
  const id        = e.target.dataset.id;
  const newStatus = e.target.value;

  /* Persist the change */
  updateEmergencyStatus(id, newStatus);

  /* Update visual immediately without waiting for next poll */
  const card = emergencyList.querySelector(`[data-id="${id}"]`);
  if (card) updateCardStatus(card, newStatus);

  /* Refresh stats */
  updateStats(getEmergencies());
}

/* ============================================================
   MODULE 2 — Photo fullscreen modal
   ============================================================ */

/**
 * Opens a fullscreen modal when clicking a report photo.
 * Delegates click event from the emergency list container.
 */
emergencyList.addEventListener('click', function (e) {
  const wrap = e.target.closest('.em-photo-wrap');
  if (!wrap) return;

  const src = wrap.querySelector('.em-photo')?.src;
  if (!src) return;

  const modal = document.createElement('div');
  modal.className = 'photo-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-label', 'Foto de la emergencia en pantalla completa');
  modal.innerHTML = `
    <img src="${src}" alt="Foto de la emergencia"/>
    <button class="photo-modal-close" aria-label="Cerrar">✕</button>
  `;

  /* Close on backdrop or button click */
  modal.addEventListener('click', function (ev) {
    if (ev.target === modal || ev.target.closest('.photo-modal-close')) {
      modal.remove();
    }
  });

  /* Close with Escape key */
  function onKey(ev) {
    if (ev.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', onKey); }
  }
  document.addEventListener('keydown', onKey);

  document.body.appendChild(modal);
});
