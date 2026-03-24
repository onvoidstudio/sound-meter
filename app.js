// DOM Elements
const btnStart = document.getElementById('btn-start');
const btnSave = document.getElementById('btn-save');
const dbValue = document.getElementById('db-value');
const gaugeFill = document.getElementById('gauge-fill');
const levelLabel = document.getElementById('level-label');
const permissionMsg = document.getElementById('permission-msg');
const recordsList = document.getElementById('records-list');
const noRecords = document.getElementById('no-records');
const adBanner = document.getElementById('ad-banner');

// State
let audioContext = null;
let analyser = null;
let microphone = null;
let isRecording = false;
let currentDb = 0;
let animationId = null;
let measureCount = 0;
const INTERSTITIAL_INTERVAL = 3; // 3회 측정 중지마다 전면 광고

// Constants
const GAUGE_CIRCUMFERENCE = 534; // 2 * PI * 85
const DB_MAX = 120;

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`screen-${tab.dataset.tab}`).classList.add('active');
  });
});

// Language toggle
document.getElementById('lang-btn').addEventListener('click', toggleLang);

// Start / Stop
btnStart.addEventListener('click', () => {
  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
});

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;
    microphone = audioContext.createMediaStreamSource(stream);
    microphone.connect(analyser);

    isRecording = true;
    btnStart.classList.add('recording');
    btnStart.textContent = t('stop');
    btnSave.disabled = false;
    permissionMsg.classList.add('hidden');

    measureLoop();
  } catch (err) {
    permissionMsg.classList.remove('hidden');
    if (err.name === 'NotAllowedError') {
      permissionMsg.textContent = t('permissionDenied');
    } else {
      permissionMsg.textContent = t('permissionError');
    }
  }
}

function stopRecording() {
  isRecording = false;
  btnStart.classList.remove('recording');
  btnStart.textContent = t('start');

  if (animationId) cancelAnimationFrame(animationId);
  if (microphone) microphone.disconnect();
  if (audioContext) audioContext.close();
  audioContext = null;
  analyser = null;
  microphone = null;

  // 전면 광고 표시 (N회 측정마다)
  measureCount++;
  if (measureCount % INTERSTITIAL_INTERVAL === 0) {
    showAdMobInterstitial();
  }
}

function measureLoop() {
  if (!isRecording) return;

  const dataArray = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(dataArray);

  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    sum += dataArray[i] * dataArray[i];
  }
  const rms = Math.sqrt(sum / dataArray.length);
  const db = Math.max(0, Math.min(DB_MAX, 20 * Math.log10(rms) + 90));

  currentDb = Math.round(db);
  updateGauge(currentDb);

  animationId = requestAnimationFrame(measureLoop);
}

function updateGauge(db) {
  dbValue.textContent = db;

  // Gauge fill
  const ratio = Math.min(db / DB_MAX, 1);
  const offset = GAUGE_CIRCUMFERENCE * (1 - ratio);
  gaugeFill.style.strokeDashoffset = offset;

  // Color & label
  let color, label;
  if (db < 40) {
    color = getComputedStyle(document.documentElement).getPropertyValue('--green').trim();
    label = t('levelQuiet');
  } else if (db < 60) {
    color = getComputedStyle(document.documentElement).getPropertyValue('--yellow').trim();
    label = t('levelModerate');
  } else if (db < 80) {
    color = getComputedStyle(document.documentElement).getPropertyValue('--orange').trim();
    label = t('levelLoud');
  } else {
    color = getComputedStyle(document.documentElement).getPropertyValue('--red').trim();
    label = t('levelVeryLoud');
  }

  gaugeFill.style.stroke = color;
  dbValue.style.color = color;
  levelLabel.textContent = label;
  levelLabel.style.color = color;
}

// Save record
btnSave.addEventListener('click', () => {
  showMemoDialog();
});

function showMemoDialog() {
  const overlay = document.createElement('div');
  overlay.className = 'memo-prompt';
  overlay.innerHTML = `
    <div class="memo-dialog">
      <h3>${t('memoTitle')}</h3>
      <input type="text" id="memo-input" placeholder="${t('memoPlaceholder')}" maxlength="50">
      <div class="dialog-btns">
        <button class="btn-cancel" id="memo-cancel">${t('cancel')}</button>
        <button class="btn-confirm" id="memo-confirm">${t('confirm')}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const input = document.getElementById('memo-input');
  input.focus();

  document.getElementById('memo-cancel').addEventListener('click', () => {
    overlay.remove();
  });

  document.getElementById('memo-confirm').addEventListener('click', () => {
    saveRecord(input.value.trim());
    overlay.remove();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      saveRecord(input.value.trim());
      overlay.remove();
    }
  });
}

function saveRecord(memo) {
  const records = getRecords();
  const now = new Date();
  records.unshift({
    id: Date.now(),
    db: currentDb,
    date: now.toLocaleDateString(),
    time: now.toLocaleTimeString(),
    memo: memo || '',
  });
  localStorage.setItem('sm-records', JSON.stringify(records));
  renderRecords();
}

function getRecords() {
  try {
    return JSON.parse(localStorage.getItem('sm-records')) || [];
  } catch {
    return [];
  }
}

function deleteRecord(id) {
  const records = getRecords().filter(r => r.id !== id);
  localStorage.setItem('sm-records', JSON.stringify(records));
  renderRecords();
}

function getDbColor(db) {
  if (db < 40) return 'var(--green)';
  if (db < 60) return 'var(--yellow)';
  if (db < 80) return 'var(--orange)';
  return 'var(--red)';
}

function renderRecords() {
  const records = getRecords();
  if (records.length === 0) {
    recordsList.innerHTML = '';
    noRecords.style.display = 'block';
    return;
  }

  noRecords.style.display = 'none';
  recordsList.innerHTML = records.map((r, i) => {
    let html = `
      <div class="record-item">
        <div class="record-info">
          <div class="record-db" style="color:${getDbColor(r.db)}">${r.db}<span class="unit"> dB</span></div>
          <div class="record-meta">${r.date} ${r.time}</div>
          ${r.memo ? `<div class="record-memo">${escapeHtml(r.memo)}</div>` : ''}
        </div>
        <button class="record-delete" onclick="deleteRecord(${r.id})">×</button>
      </div>
    `;
    // Insert ad placeholder every 5 records
    if ((i + 1) % 5 === 0 && i < records.length - 1) {
      html += `<div class="record-item" style="justify-content:center;color:var(--text-muted);font-size:12px;">AD NATIVE (list)</div>`;
    }
    return html;
  }).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// AdMob Integration
const AD_BANNER_ID = 'ca-app-pub-7003269282026055/9127054399';
const AD_INTERSTITIAL_ID = 'ca-app-pub-7003269282026055/7762001837';

async function initAdMob() {
  if (!window.Capacitor || !window.Capacitor.Plugins.AdMob) return;
  const { AdMob } = window.Capacitor.Plugins;

  await AdMob.initialize({
    initializeForTesting: false,
  });

  // 하단 배너 광고 표시
  await AdMob.showBanner({
    adId: AD_BANNER_ID,
    adSize: 'BANNER',
    position: 'BOTTOM_CENTER',
    margin: 0,
  });

  // 전면 광고 미리 로드
  if (AD_INTERSTITIAL_ID) {
    await AdMob.prepareInterstitial({
      adId: AD_INTERSTITIAL_ID,
    });
  }
}

async function showAdMobInterstitial() {
  if (!window.Capacitor || !window.Capacitor.Plugins.AdMob || !AD_INTERSTITIAL_ID) return;
  const { AdMob } = window.Capacitor.Plugins;
  try {
    await AdMob.showInterstitial();
    // 다음 전면 광고 미리 로드
    await AdMob.prepareInterstitial({ adId: AD_INTERSTITIAL_ID });
  } catch (e) {
    console.log('Interstitial not ready');
  }
}

// Init
updateUI();
renderRecords();
initAdMob();
