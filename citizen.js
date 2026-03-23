/* ============================================================
   SIGEU — citizen.js  (Module 1 + Module 2)
   Citizen panel: emergency type, camera, GPS location, submit report
   ============================================================ */

'use strict';

/* ============================================================
   PHOTO COMPRESSION
   ============================================================ */

function compressPhoto(base64) {
  return new Promise(function (resolve) {
    const img = new Image();
    img.onload = function () {
      const MAX = 800;
      let w = img.width;
      let h = img.height;
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
        else       { w = Math.round(w * MAX / h); h = MAX; }
      }
      const canvas = document.createElement('canvas');
      canvas.width  = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = function () { resolve(base64); };
    img.src = base64;
  });
}


/* Route guard: only citizens can access this page */
const session = requireRole('citizen');

/* ── DOM references ── */
const topbarUser    = document.getElementById('topbarUser');
const logoutBtn     = document.getElementById('logoutBtn');
const alertBox      = document.getElementById('alertBox');
const reportForm    = document.getElementById('reportForm');
const locationIn    = document.getElementById('location');
const descIn        = document.getElementById('description');
const sendBtn       = document.getElementById('sendBtn');
const etypeBtns     = Array.from(document.querySelectorAll('.etype-btn'));
const myReportsList = document.getElementById('myReportsList');
const noReports     = document.getElementById('noReports');

/* MODULE 2 — Location */
const locationBanner = document.getElementById('locationBanner');
const locationMsg    = document.getElementById('locationMsg');
const locSpinner     = document.getElementById('locSpinner');
const locIcon        = document.getElementById('locIcon');

/* MODULE 2 — Camera */
const startCameraBtn  = document.getElementById('startCameraBtn');
const closeCameraBtn  = document.getElementById('closeCameraBtn');
const captureBtn      = document.getElementById('captureBtn');
const retakeBtn       = document.getElementById('retakeBtn');
const fileInput       = document.getElementById('fileInput');
const videoFeed       = document.getElementById('videoFeed');
const snapCanvas      = document.getElementById('snapCanvas');
const photoPreview    = document.getElementById('photoPreview');
const cameraIdle      = document.getElementById('cameraIdle');
const cameraLive      = document.getElementById('cameraLive');
const cameraPreview   = document.getElementById('cameraPreview');

/* ── State ── */
let selectedType  = null;
let capturedPhoto = null;   // base64 string or null
let gpsCoords     = null;   // { lat, lng } or null
let cameraStream  = null;   // MediaStream or null

/* ============================================================
   PHOTO COMPRESSION — reduces base64 size before saving
   ============================================================ */

/**
 * Compresses a base64 image to max 800px and quality 0.6.
 * Keeps localStorage usage well under the 5MB browser limit.
 * @param {string} base64 - Original base64 string
 * @returns {Promise<string>} Compressed base64 string
 */
function compressPhoto(base64) {
  return new Promise(function (resolve) {
    const img = new Image();
    img.onload = function () {
      const MAX = 800;
      let w = img.width;
      let h = img.height;
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
        else       { w = Math.round(w * MAX / h); h = MAX; }
      }
      const canvas = document.createElement('canvas');
      canvas.width  = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = function () { resolve(base64); };
    img.src = base64;
  });
}

/* ============================================================
   INIT
   ============================================================ */

function init() {
  topbarUser.textContent = `👤 ${session.username}`;
  requestLocation();
  renderMyReports();
}

init();

/* ============================================================
   LOGOUT
   ============================================================ */

logoutBtn.addEventListener('click', function () {
  stopCamera();
  clearSession();
  window.location.href = 'index.html';
});

/* ============================================================
   MODULE 2 — GPS LOCATION
   ============================================================ */

/**
 * Requests geolocation from the browser.
 * On success: fills location input and shows success banner.
 * On failure: uses a simulated Bogotá location.
 */
function requestLocation() {
  setBannerLoading('Obteniendo ubicación GPS...');

  if (!navigator.geolocation) {
    useSimulatedLocation('GPS no disponible en este navegador');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    function onSuccess(position) {
      const lat = position.coords.latitude.toFixed(6);
      const lng = position.coords.longitude.toFixed(6);
      gpsCoords = { lat, lng };

      locationIn.value = `Lat: ${lat}, Lng: ${lng}`;
      setBannerSuccess('📍 Ubicación obtenida correctamente');
    },
    function onError(err) {
      const reasons = {
        1: 'Permiso de ubicación denegado',
        2: 'Ubicación no disponible',
        3: 'Tiempo de espera agotado',
      };
      useSimulatedLocation(reasons[err.code] || 'Error de ubicación');
    },
    { timeout: 10000, maximumAge: 60000, enableHighAccuracy: true }
  );
}

/**
 * Falls back to a random simulated Bogotá coordinate.
 * @param {string} reason - Human-readable error description
 */
function useSimulatedLocation(reason) {
  const BOGOTA_LOCATIONS = [
    { lat: '4.710989',  lng: '-74.072092', label: 'Chapinero, Bogotá' },
    { lat: '4.648047',  lng: '-74.058700', label: 'La Candelaria, Bogotá' },
    { lat: '4.685099',  lng: '-74.043980', label: 'Usaquén, Bogotá' },
    { lat: '4.629820',  lng: '-74.064780', label: 'Kennedy, Bogotá' },
    { lat: '4.753180',  lng: '-74.042780', label: 'Suba, Bogotá' },
  ];

  const pick = BOGOTA_LOCATIONS[Math.floor(Math.random() * BOGOTA_LOCATIONS.length)];
  gpsCoords        = { lat: pick.lat, lng: pick.lng };
  locationIn.value = pick.label;

  setBannerError(`⚠️ ${reason} — usando ubicación simulada`);
}

/* Banner state helpers */
function setBannerLoading(msg) {
  locationBanner.className = 'location-banner';
  locSpinner.style.display = 'block';
  locIcon.style.display    = 'none';
  locationMsg.textContent  = msg;
}

function setBannerSuccess(msg) {
  locationBanner.className = 'location-banner success';
  locSpinner.style.display = 'none';
  locIcon.style.display    = 'block';
  locIcon.textContent      = '✅';
  locationMsg.textContent  = msg;
}

function setBannerError(msg) {
  locationBanner.className = 'location-banner error';
  locSpinner.style.display = 'none';
  locIcon.style.display    = 'block';
  locIcon.textContent      = '⚠️';
  locationMsg.textContent  = msg;
}

/* ============================================================
   MODULE 2 — CAMERA
   ============================================================ */

/**
 * Starts the device camera using getUserMedia.
 * Falls back gracefully if permission is denied or not supported.
 */
startCameraBtn.addEventListener('click', async function () {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showFallbackUpload('Tu navegador no soporta acceso a la cámara.');
    return;
  }

  try {
    /* Prefer rear camera on mobile */
    const constraints = {
      video: {
        facingMode: { ideal: 'environment' },
        width:  { ideal: 1280 },
        height: { ideal: 720 },
      }
    };

    cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
    videoFeed.srcObject = cameraStream;

    cameraIdle.style.display   = 'none';
    cameraLive.style.display   = 'block';
    cameraPreview.style.display = 'none';

  } catch (err) {
    const messages = {
      NotAllowedError:    'Permiso de cámara denegado.',
      NotFoundError:      'No se encontró cámara en este dispositivo.',
      NotReadableError:   'La cámara está siendo usada por otra app.',
      OverconstrainedError: 'Configuración de cámara no compatible.',
    };
    const msg = messages[err.name] || 'No se pudo acceder a la cámara.';
    showFallbackUpload(msg);
  }
});

/**
 * Shows file upload option when camera is unavailable.
 * @param {string} reason - Why camera failed
 */
function showFallbackUpload(reason) {
  /* Update idle message to show error + upload option */
  document.querySelector('.camera-idle-title').textContent = reason;
  document.querySelector('.camera-idle-sub').textContent   = 'Puedes subir una imagen desde tu galería:';
  startCameraBtn.style.display = 'none';
}

/** Captures current video frame onto canvas and saves as base64. */
captureBtn.addEventListener('click', function () {
  const video = videoFeed;
  snapCanvas.width  = video.videoWidth  || 640;
  snapCanvas.height = video.videoHeight || 480;

  const ctx = snapCanvas.getContext('2d');
  ctx.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);

  capturedPhoto = snapCanvas.toDataURL('image/jpeg', 0.82);

  /* Show preview */
  photoPreview.src = capturedPhoto;
  stopCamera();

  cameraLive.style.display    = 'none';
  cameraPreview.style.display = 'block';
});

/** Stops active camera stream. */
function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
}

/** Closes camera and returns to idle state. */
closeCameraBtn.addEventListener('click', function () {
  stopCamera();
  cameraLive.style.display    = 'none';
  cameraIdle.style.display    = 'flex';
});

/** Resets photo and returns to idle state. */
retakeBtn.addEventListener('click', function () {
  capturedPhoto = null;
  photoPreview.src = '';
  cameraPreview.style.display = 'none';
  cameraIdle.style.display    = 'flex';
  startCameraBtn.style.display = 'flex';
  document.querySelector('.camera-idle-title').textContent = 'Adjuntar foto';
  document.querySelector('.camera-idle-sub').textContent   = 'Activa la cámara o sube una imagen';
});

/** Handles file upload as alternative to camera. */
fileInput.addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    capturedPhoto    = e.target.result;
    photoPreview.src = capturedPhoto;

    cameraIdle.style.display    = 'none';
    cameraLive.style.display    = 'none';
    cameraPreview.style.display = 'block';
  };
  reader.readAsDataURL(file);
});

/* ============================================================
   EMERGENCY TYPE SELECTION
   ============================================================ */

etypeBtns.forEach(btn => {
  btn.addEventListener('click', function () {
    etypeBtns.forEach(b => {
      b.classList.remove('selected');
      b.setAttribute('aria-pressed', 'false');
    });
    this.classList.add('selected');
    this.setAttribute('aria-pressed', 'true');
    selectedType = this.dataset.type;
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
   FORM SUBMIT — SEND REPORT (Module 1 + 2)
   ============================================================ */

reportForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  hideAlert();

  if (!selectedType) {
    showAlert('Por favor selecciona un tipo de emergencia.');
    return;
  }

  sendBtn.disabled = true;
  sendBtn.classList.add('loading');

  await sleep(900);

  /* Build location string */
  const locationText = locationIn.value.trim() ||
    (gpsCoords ? `Lat: ${gpsCoords.lat}, Lng: ${gpsCoords.lng}` : randomLocation());

  /* Compress photo before saving to avoid localStorage 5MB quota errors on GitHub Pages */
  const finalPhoto = capturedPhoto ? await compressPhoto(capturedPhoto) : null;

  /* Save emergency with compressed photo and GPS coords */
  addEmergency(
    {
      type:        selectedType,
      description: descIn.value.trim(),
      location:    locationText,
      photo:       finalPhoto,             // compressed base64 or null
      coords:      gpsCoords,             // { lat, lng } or null
    },
    session
  );

  /* Reset form */
  sendBtn.classList.remove('loading');
  sendBtn.disabled = true;
  etypeBtns.forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed','false'); });
  selectedType  = null;
  descIn.value  = '';

  /* Reset camera state */
  capturedPhoto = null;
  photoPreview.src = '';
  cameraPreview.style.display = 'none';
  cameraIdle.style.display    = 'flex';

  showAlert('¡Reporte enviado con éxito! Las entidades han sido notificadas.', 'success');
  renderMyReports();
});

/* ============================================================
   MY REPORTS — Render list
   ============================================================ */

function renderMyReports() {
  const all  = getEmergencies();
  const mine = all.filter(e => e.reporter === session.username);

  Array.from(myReportsList.querySelectorAll('.report-card')).forEach(c => c.remove());

  if (mine.length === 0) {
    noReports.style.display = 'block';
    return;
  }

  noReports.style.display = 'none';

  mine.forEach(report => {
    const typeInfo   = EMERGENCY_TYPES[report.type]  || EMERGENCY_TYPES.other;
    const statusInfo = STATUS_TYPES[report.status]   || STATUS_TYPES.pending;

    const card = document.createElement('div');
    card.className = 'report-card';
    card.setAttribute('role', 'article');
    card.setAttribute('aria-label', `Reporte ${typeInfo.label}`);

    /* Thumbnail if photo exists */
    const thumbHtml = report.photo
      ? `<img src="${report.photo}" class="report-thumb" alt="Foto del reporte" loading="lazy"/>`
      : '';

    /* Coords tag if available */
    const coordsHtml = report.coords
      ? `<span style="font-size:0.72rem;color:var(--text-muted);">🛰 ${report.coords.lat}, ${report.coords.lng}</span>`
      : '';

    card.innerHTML = `
      <span class="report-type-badge" aria-hidden="true">${typeInfo.icon}</span>
      <div class="report-info">
        <p class="report-title">${typeInfo.label}</p>
        <p class="report-meta">
          📍 ${report.location}
          &nbsp;·&nbsp;
          🕐 ${formatTime(report.timestamp)}
        </p>
        ${coordsHtml}
        ${report.description
          ? `<p class="report-meta" style="margin-top:3px;font-style:italic;">"${report.description}"</p>`
          : ''}
      </div>
      ${thumbHtml}
      <span class="report-status status-${report.status}" aria-label="Estado: ${statusInfo.label}">
        ${statusInfo.label}
      </span>
    `;

    myReportsList.appendChild(card);
  });
}
