/* ============================================================
   SIGEU — citizen.js
   Citizen panel: select emergency type, submit report, show own reports
   ============================================================ */

'use strict';

/* ── Route guard: only citizens can access this page ── */
const session = requireRole('citizen');

/* ── DOM references ── */
const topbarUser  = document.getElementById('topbarUser');
const logoutBtn   = document.getElementById('logoutBtn');
const alertBox    = document.getElementById('alertBox');
const reportForm  = document.getElementById('reportForm');
const locationIn  = document.getElementById('location');
const descIn      = document.getElementById('description');
const sendBtn     = document.getElementById('sendBtn');
const sendSpinner = document.getElementById('sendSpinner');
const etypeBtns   = Array.from(document.querySelectorAll('.etype-btn'));
const myReportsList = document.getElementById('myReportsList');
const noReports     = document.getElementById('noReports');

/* ── Currently selected emergency type ── */
let selectedType = null;

/* ============================================================
   INIT
   ============================================================ */

/** Sets up the page with session info and loads existing reports. */
function init() {
  topbarUser.textContent = `👤 ${session.username}`;
  renderMyReports();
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
   EMERGENCY TYPE SELECTION
   ============================================================ */

etypeBtns.forEach(btn => {
  btn.addEventListener('click', function () {
    /* Deselect all */
    etypeBtns.forEach(b => {
      b.classList.remove('selected');
      b.setAttribute('aria-pressed', 'false');
    });

    /* Select clicked */
    this.classList.add('selected');
    this.setAttribute('aria-pressed', 'true');
    selectedType = this.dataset.type;

    /* Enable submit button */
    sendBtn.disabled = false;

    hideAlert();
  });
});

/* ============================================================
   ALERT HELPERS
   ============================================================ */

function showAlert(msg, type = 'error') {
  alertBox.textContent = (type === 'error' ? '⚠️  ' : '✅  ') + msg;
  alertBox.className   = `alert ${type}`;
  alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideAlert() {
  alertBox.className   = 'alert';
  alertBox.textContent = '';
}

/* ============================================================
   FORM SUBMIT — SEND REPORT
   ============================================================ */

reportForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  hideAlert();

  /* Validation */
  if (!selectedType) {
    showAlert('Por favor selecciona un tipo de emergencia.');
    return;
  }

  /* Loading state */
  sendBtn.disabled = true;
  sendBtn.classList.add('loading');

  await sleep(900); // simulate submission delay

  /* Save emergency to localStorage */
  const emergency = addEmergency(
    {
      type:        selectedType,
      description: descIn.value.trim(),
      location:    locationIn.value.trim() || randomLocation(),
    },
    session
  );

  /* Reset form */
  sendBtn.classList.remove('loading');
  sendBtn.disabled = true; // require re-selecting type for next report
  etypeBtns.forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed','false'); });
  selectedType    = null;
  locationIn.value = '';
  descIn.value     = '';

  showAlert('✅  ¡Reporte enviado con éxito! Las entidades han sido notificadas.', 'success');
  renderMyReports();
});

/* ============================================================
   MY REPORTS — Render list
   ============================================================ */

/**
 * Renders the current user's reports in the "My reports" section.
 * Only shows reports made by the logged-in user.
 */
function renderMyReports() {
  const all   = getEmergencies();
  const mine  = all.filter(e => e.reporter === session.username);

  /* Clear current list (keep the "no reports" message element) */
  Array.from(myReportsList.querySelectorAll('.report-card'))
    .forEach(c => c.remove());

  if (mine.length === 0) {
    noReports.style.display = 'block';
    return;
  }

  noReports.style.display = 'none';

  mine.forEach(report => {
    const typeInfo   = EMERGENCY_TYPES[report.type]   || EMERGENCY_TYPES.other;
    const statusInfo = STATUS_TYPES[report.status]    || STATUS_TYPES.pending;

    const card = document.createElement('div');
    card.className   = 'report-card';
    card.setAttribute('role', 'article');
    card.setAttribute('aria-label', `Reporte ${typeInfo.label}`);

    card.innerHTML = `
      <span class="report-type-badge" aria-hidden="true">${typeInfo.icon}</span>
      <div class="report-info">
        <p class="report-title">${typeInfo.label}</p>
        <p class="report-meta">
          📍 ${report.location}
          &nbsp;·&nbsp;
          🕐 ${formatTime(report.timestamp)}
        </p>
        ${report.description
          ? `<p class="report-meta" style="margin-top:3px;font-style:italic;">"${report.description}"</p>`
          : ''}
      </div>
      <span class="report-status status-${report.status}" aria-label="Estado: ${statusInfo.label}">
        ${statusInfo.label}
      </span>
    `;

    myReportsList.appendChild(card);
  });
}
