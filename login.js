/* ============================================================
   SIGEU — login.js
   Login page logic: type selection, validation, authentication
   ============================================================ */

'use strict';

/* ── If already logged in, redirect to the correct panel ── */
(function checkExistingSession() {
  const session = getSession();
  if (session) {
    window.location.href =
      session.role === 'citizen' ? 'citizen.html' : 'entity.html';
  }
})();

/* ── DOM references ── */
const loginForm  = document.getElementById('loginForm');
const usernameIn = document.getElementById('username');
const passwordIn = document.getElementById('password');
const submitBtn  = document.getElementById('submitBtn');
const alertBox   = document.getElementById('alertBox');
const hintText   = document.getElementById('hintText');
const togglePwd  = document.getElementById('togglePwd');
const eyeIcon    = document.getElementById('eyeIcon');
const btnCitizen = document.getElementById('btnCitizen');
const btnEntity  = document.getElementById('btnEntity');

/* ── Currently selected user role ── */
let selectedRole = 'citizen';

/* ============================================================
   USER TYPE TOGGLE
   ============================================================ */

/**
 * Activates the selected role button and updates hint + accent color.
 * @param {'citizen'|'entity'} role
 */
function selectRole(role) {
  selectedRole = role;

  /* Update button pressed states */
  btnCitizen.classList.toggle('active', role === 'citizen');
  btnCitizen.setAttribute('aria-pressed', String(role === 'citizen'));
  btnEntity.classList.toggle('active',  role === 'entity');
  btnEntity.setAttribute('aria-pressed', String(role === 'entity'));

  /* Update credentials hint */
  if (role === 'citizen') {
    hintText.innerHTML = 'Usuario: <strong>user</strong> · Contraseña: <strong>1234</strong>';
  } else {
    hintText.innerHTML = 'Usuario: <strong>admin</strong> · Contraseña: <strong>1234</strong>';
  }

  /* Clear form on switch */
  usernameIn.value = '';
  passwordIn.value = '';
  hideAlert();
  clearErrors();
}

btnCitizen.addEventListener('click', () => selectRole('citizen'));
btnEntity.addEventListener ('click', () => selectRole('entity'));

/* ============================================================
   PASSWORD VISIBILITY TOGGLE
   ============================================================ */

togglePwd.addEventListener('click', function () {
  const hidden = passwordIn.type === 'password';
  passwordIn.type = hidden ? 'text' : 'password';

  eyeIcon.innerHTML = hidden
    ? /* eye-off */
      `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8
         a18.45 18.45 0 0 1 5.06-5.94" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
       <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8
         a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
       <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    : /* eye-open */
      `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
         stroke="currentColor" stroke-width="2"/>
       <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>`;
});

/* ============================================================
   ALERT HELPERS
   ============================================================ */

function showAlert(msg, type = 'error') {
  alertBox.textContent = (type === 'error' ? '⚠️  ' : '✅  ') + msg;
  alertBox.className   = `alert ${type}`;
}

function hideAlert() {
  alertBox.className   = 'alert';
  alertBox.textContent = '';
}

/* ============================================================
   FIELD ERROR HELPERS
   ============================================================ */

function setErr(groupId, on) {
  document.getElementById(groupId)?.classList.toggle('err', on);
}

function clearErrors() {
  setErr('grpUser', false);
  setErr('grpPass', false);
}

/* ── Clear errors on typing ── */
usernameIn.addEventListener('input', () => { setErr('grpUser', false); hideAlert(); });
passwordIn.addEventListener('input', () => { setErr('grpPass', false); hideAlert(); });

/* ============================================================
   LOADING STATE
   ============================================================ */

function setLoading(on) {
  submitBtn.disabled = on;
  on ? submitBtn.classList.add('loading') : submitBtn.classList.remove('loading');
}

/* ============================================================
   FORM SUBMISSION
   ============================================================ */

loginForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  hideAlert();
  clearErrors();

  const username = usernameIn.value.trim();
  const password = passwordIn.value.trim();

  /* Client-side empty check */
  let hasError = false;
  if (!username) { setErr('grpUser', true); hasError = true; }
  if (!password) { setErr('grpPass', true); hasError = true; }
  if (hasError) { showAlert('Por favor completa todos los campos.'); return; }

  setLoading(true);
  await sleep(800); // simulate network latency

  const result = authenticate(username, password, selectedRole);

  if (result.ok) {
    /* Save session and redirect */
    saveSession(result.user);
    showAlert('¡Acceso concedido! Redirigiendo...', 'success');

    await sleep(900);
    window.location.href =
      result.user.role === 'citizen' ? 'citizen.html' : 'entity.html';
  } else {
    setLoading(false);
    showAlert(result.error);

    /* Visual shake feedback */
    const card = document.querySelector('.login-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = 'shake 0.45s ease';
  }
});
