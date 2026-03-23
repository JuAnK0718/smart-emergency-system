/* ============================================================
   SIGEU — register.js
   Registration page logic
   ============================================================ */

'use strict';

/* ── If already logged in, redirect ── */
(function checkExistingSession() {
  const session = getSession();
  if (session) {
    window.location.href =
      session.role === 'citizen' ? 'citizen.html' : 'entity.html';
  }
})();

/* ── DOM references ── */
const registerForm    = document.getElementById('registerForm');
const fullNameIn      = document.getElementById('fullName');
const entityNameIn    = document.getElementById('entityName');
const grpEntity       = document.getElementById('grpEntity');
const contactInput    = document.getElementById('contactInput');
const contactIcon     = document.getElementById('contactIcon');
const passwordIn      = document.getElementById('password');
const confirmIn       = document.getElementById('confirmPassword');
const submitBtn       = document.getElementById('submitBtn');
const alertBox        = document.getElementById('alertBox');
const togglePwd       = document.getElementById('togglePwd');
const eyeIcon         = document.getElementById('eyeIcon');
const strengthFill    = document.getElementById('strengthFill');
const strengthLabel   = document.getElementById('strengthLabel');
const typeBtns        = Array.from(document.querySelectorAll('.type-btn'));
const ctoggleBtns     = Array.from(document.querySelectorAll('.ctoggle-btn'));

/* ── State ── */
let selectedRole    = 'citizen';
let selectedContact = 'email';  // 'email' | 'phone'

/* ============================================================
   ROLE SELECTION
   ============================================================ */

typeBtns.forEach(btn => {
  btn.addEventListener('click', function () {
    typeBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    this.classList.add('active');
    this.setAttribute('aria-pressed', 'true');
    selectedRole = this.dataset.type;

    /* Show entity name field only for entities */
    grpEntity.style.display = selectedRole === 'entity' ? 'block' : 'none';

    hideAlert();
    clearErrors();
  });
});

/* ============================================================
   CONTACT TYPE TOGGLE (email / phone)
   ============================================================ */

ctoggleBtns.forEach(btn => {
  btn.addEventListener('click', function () {
    ctoggleBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    this.classList.add('active');
    this.setAttribute('aria-pressed', 'true');
    selectedContact = this.dataset.contact;

    if (selectedContact === 'email') {
      contactInput.type        = 'email';
      contactInput.placeholder = 'tu@correo.com';
      contactInput.autocomplete = 'email';
      contactIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none"><rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" stroke-width="2"/><path d="m2 7 10 7 10-7" stroke="currentColor" stroke-width="2"/></svg>`;
    } else {
      contactInput.type        = 'tel';
      contactInput.placeholder = '+57 300 000 0000';
      contactInput.autocomplete = 'tel';
      contactIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.37 2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.78a16 16 0 0 0 6 6l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.73 16l.27.92z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    }

    contactInput.value = '';
    document.getElementById('grpContact').classList.remove('err');
    hideAlert();
  });
});

/* ============================================================
   PASSWORD VISIBILITY TOGGLE
   ============================================================ */

togglePwd.addEventListener('click', function () {
  const hidden = passwordIn.type === 'password';
  passwordIn.type = hidden ? 'text' : 'password';
  eyeIcon.innerHTML = hidden
    ? `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
       <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
       <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    : `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" stroke-width="2"/>
       <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>`;
});

/* ============================================================
   PASSWORD STRENGTH
   ============================================================ */

passwordIn.addEventListener('input', function () {
  const val = this.value;
  let score = 0;
  if (val.length >= 6)  score++;
  if (val.length >= 10) score++;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
  if (/[0-9]/.test(val) || /[^A-Za-z0-9]/.test(val)) score++;

  strengthFill.className = 'strength-fill' + (score > 0 ? ` s${score}` : '');

  const labels = ['', 'Muy débil', 'Débil', 'Buena', 'Fuerte'];
  const colors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#22d46e'];
  strengthLabel.textContent = val.length > 0 ? labels[score] : '';
  strengthLabel.style.color = val.length > 0 ? colors[score] : '';

  /* Clear confirm error if they start retyping password */
  document.getElementById('grpConfirm').classList.remove('err');
});

/* ============================================================
   ALERT / ERROR HELPERS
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

function setErr(groupId, on) {
  document.getElementById(groupId)?.classList.toggle('err', on);
}

function clearErrors() {
  ['grpName', 'grpEntity', 'grpContact', 'grpPass', 'grpConfirm'].forEach(id => setErr(id, false));
}

/* Clear errors on input */
fullNameIn.addEventListener('input',    () => { setErr('grpName',    false); hideAlert(); });
entityNameIn.addEventListener('input',  () => { setErr('grpEntity',  false); hideAlert(); });
contactInput.addEventListener('input',  () => { setErr('grpContact', false); hideAlert(); });
confirmIn.addEventListener('input',     () => { setErr('grpConfirm', false); hideAlert(); });

/* ============================================================
   VALIDATION HELPERS
   ============================================================ */

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function isValidPhone(v) {
  /* Accepts +57 3XX XXX XXXX or just 10-digit Colombian numbers */
  return /^(\+?57)?[3][0-9]{9}$/.test(v.replace(/[\s\-()]/g, ''));
}

/* ============================================================
   FORM SUBMISSION
   ============================================================ */

registerForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  hideAlert();
  clearErrors();

  const fullName   = fullNameIn.value.trim();
  const entityName = entityNameIn.value.trim();
  const contact    = contactInput.value.trim();
  const password   = passwordIn.value;
  const confirm    = confirmIn.value;

  /* ── Validation ── */
  let hasError = false;

  if (!fullName) {
    setErr('grpName', true); hasError = true;
  }

  if (selectedRole === 'entity' && !entityName) {
    setErr('grpEntity', true); hasError = true;
  }

  if (!contact) {
    setErr('grpContact', true); hasError = true;
  } else if (selectedContact === 'email' && !isValidEmail(contact)) {
    setErr('grpContact', true);
    showAlert('Ingresa un correo electrónico válido.');
    return;
  } else if (selectedContact === 'phone' && !isValidPhone(contact)) {
    setErr('grpContact', true);
    showAlert('Ingresa un número de celular válido (ej: 3001234567).');
    return;
  }

  if (!password || password.length < 6) {
    setErr('grpPass', true);
    if (!hasError) { showAlert('La contraseña debe tener al menos 6 caracteres.'); return; }
    hasError = true;
  }

  if (password !== confirm) {
    setErr('grpConfirm', true);
    if (!hasError) { showAlert('Las contraseñas no coinciden.'); return; }
    hasError = true;
  }

  if (hasError) {
    showAlert('Por favor completa todos los campos correctamente.');
    return;
  }

  /* ── Submit ── */
  submitBtn.disabled = true;
  submitBtn.classList.add('loading');
  await sleep(800);

  const result = registerUser({
    fullName,
    contact,
    password,
    role: selectedRole,
    entityName: selectedRole === 'entity' ? entityName : null,
  });

  if (!result.ok) {
    submitBtn.disabled = false;
    submitBtn.classList.remove('loading');
    showAlert(result.error);
    return;
  }

  /* ── Success: save session and redirect ── */
  saveSession(result.user);
  showAlert('¡Cuenta creada! Redirigiendo...', 'success');

  await sleep(900);
  window.location.href =
    result.user.role === 'citizen' ? 'citizen.html' : 'entity.html';
});
