/* ============================================================
   SIGEU — Sistema Inteligente de Gestión de Emergencias Urbanas
   script.js — Login module logic
   ============================================================ */

/* ── Hardcoded credentials (Module 1 — no backend yet) ── */
const VALID_CREDENTIALS = {
  username: 'admin',
  password: '1234',
};

/* ── DOM references ── */
const loginForm     = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const toggleBtn     = document.getElementById('togglePassword');
const eyeIcon       = document.getElementById('eyeIcon');
const alertBox      = document.getElementById('alertBox');
const submitBtn     = document.getElementById('submitBtn');
const btnSpinner    = document.getElementById('btnSpinner');

/* ============================================================
   TOGGLE PASSWORD VISIBILITY
   ============================================================ */

/**
 * Switches the password input between text/password
 * and updates the eye icon accordingly.
 */
function togglePasswordVisibility() {
  const isHidden = passwordInput.type === 'password';

  passwordInput.type = isHidden ? 'text' : 'password';

  /* Swap between open-eye and closed-eye SVG paths */
  eyeIcon.innerHTML = isHidden
    ? /* eye-off icon */
      `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"
            stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
       <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"
            stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
       <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    : /* eye-open icon */
      `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
            stroke="currentColor" stroke-width="2"/>
       <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>`;
}

toggleBtn.addEventListener('click', togglePasswordVisibility);

/* ============================================================
   ALERT HELPERS
   ============================================================ */

/**
 * Shows a styled alert message above the form.
 * @param {string} message  - Text to display (in Spanish)
 * @param {'error'|'success'} type - Visual style
 */
function showAlert(message, type) {
  alertBox.textContent = (type === 'error' ? '⚠️  ' : '✅  ') + message;
  alertBox.className = `alert alert-${type}`;
}

/** Hides and resets the alert box. */
function hideAlert() {
  alertBox.className = 'alert';
  alertBox.textContent = '';
}

/* ============================================================
   VALIDATION HELPERS
   ============================================================ */

/**
 * Marks a field group as invalid or clears its error state.
 * @param {HTMLElement} group   - The .field-group wrapper element
 * @param {boolean}     hasErr  - Whether to add the error class
 */
function setFieldError(group, hasErr) {
  if (hasErr) {
    group.classList.add('has-error');
  } else {
    group.classList.remove('has-error');
  }
}

/**
 * Validates that both fields are not empty.
 * Highlights the offending field(s).
 * @returns {boolean} true if both fields have a value
 */
function validateFields() {
  const usernameVal = usernameInput.value.trim();
  const passwordVal = passwordInput.value.trim();
  let isValid = true;

  setFieldError(document.getElementById('usernameGroup'), !usernameVal);
  setFieldError(document.getElementById('passwordGroup'), !passwordVal);

  if (!usernameVal || !passwordVal) {
    showAlert('Por favor completa todos los campos.', 'error');
    isValid = false;
  }

  return isValid;
}

/* ============================================================
   LOADING STATE HELPERS
   ============================================================ */

/** Puts the submit button into a loading/disabled state. */
function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  if (isLoading) {
    submitBtn.classList.add('loading');
  } else {
    submitBtn.classList.remove('loading');
  }
}

/* ============================================================
   AUTHENTICATION LOGIC
   ============================================================ */

/**
 * Simulates an async authentication check.
 * Replace this function with a real API call in future modules.
 * @param {string} username
 * @param {string} password
 * @returns {Promise<boolean>} resolves to true if credentials match
 */
function authenticate(username, password) {
  return new Promise((resolve) => {
    /* Simulate a 900ms network delay */
    setTimeout(() => {
      const isValid =
        username === VALID_CREDENTIALS.username &&
        password === VALID_CREDENTIALS.password;
      resolve(isValid);
    }, 900);
  });
}

/* ============================================================
   FORM SUBMIT HANDLER
   ============================================================ */

loginForm.addEventListener('submit', async function handleSubmit(event) {
  /* Prevent native browser form submission */
  event.preventDefault();

  /* Clear previous alerts and field errors */
  hideAlert();
  setFieldError(document.getElementById('usernameGroup'), false);
  setFieldError(document.getElementById('passwordGroup'), false);

  /* Run client-side validation first */
  if (!validateFields()) return;

  /* Read field values */
  const enteredUsername = usernameInput.value.trim();
  const enteredPassword = passwordInput.value.trim();

  /* Show loading state on button */
  setLoading(true);

  try {
    const isAuthenticated = await authenticate(enteredUsername, enteredPassword);

    if (isAuthenticated) {
      /* ── SUCCESS ── */
      showAlert('¡Inicio de sesión exitoso! Redirigiendo...', 'success');

      /* Wait briefly so the user can read the success message, then redirect */
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1200);

    } else {
      /* ── FAILURE ── */
      showAlert('Usuario o contraseña incorrectos. Intenta de nuevo.', 'error');
      setLoading(false);

      /* Shake the card to signal the error visually */
      const card = document.querySelector('.form-card');
      card.style.animation = 'none';
      void card.offsetWidth; /* force reflow to restart animation */
      card.style.animation = 'shakeCard 0.45s ease';
    }

  } catch (error) {
    /* Unexpected error fallback */
    showAlert('Ocurrió un error inesperado. Por favor intenta de nuevo.', 'error');
    setLoading(false);
    console.error('[SIGEU] Authentication error:', error);
  }
});

/* ============================================================
   SHAKE ANIMATION (injected at runtime)
   ============================================================ */

(function injectShakeKeyframe() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes shakeCard {
      0%  { transform: translateX(0); }
      20% { transform: translateX(-8px); }
      40% { transform: translateX(8px); }
      60% { transform: translateX(-5px); }
      80% { transform: translateX(5px); }
      100%{ transform: translateX(0); }
    }
  `;
  document.head.appendChild(style);
})();

/* ============================================================
   CLEAR FIELD ERRORS ON INPUT
   ============================================================ */

usernameInput.addEventListener('input', function () {
  setFieldError(document.getElementById('usernameGroup'), false);
  hideAlert();
});

passwordInput.addEventListener('input', function () {
  setFieldError(document.getElementById('passwordGroup'), false);
  hideAlert();
});
