const I18N = {
  ko: {
    title: '소음 측정기',
    tabMeter: '측정',
    tabRecords: '기록',
    start: '측정 시작',
    stop: '측정 중지',
    save: '기록 저장',
    noRecords: '저장된 기록이 없습니다.',
    permissionDenied: '마이크 권한이 필요합니다.\n브라우저 설정에서 마이크 접근을 허용해 주세요.',
    permissionError: '마이크에 접근할 수 없습니다.\nHTTPS 환경에서 실행해 주세요.',
    memoTitle: '메모 추가',
    memoPlaceholder: '장소 또는 메모 (선택)',
    confirm: '저장',
    cancel: '취소',
    delete: '삭제',
    levelQuiet: '조용함',
    levelModerate: '보통',
    levelLoud: '시끄러움',
    levelVeryLoud: '매우 시끄러움',
    closeAd: '닫기',
    langBtn: 'EN',
  },
  en: {
    title: 'Sound Meter',
    tabMeter: 'Meter',
    tabRecords: 'Records',
    start: 'Start',
    stop: 'Stop',
    save: 'Save',
    noRecords: 'No records saved.',
    permissionDenied: 'Microphone permission is required.\nPlease allow microphone access in browser settings.',
    permissionError: 'Cannot access microphone.\nPlease run in HTTPS environment.',
    memoTitle: 'Add Memo',
    memoPlaceholder: 'Location or memo (optional)',
    confirm: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    levelQuiet: 'Quiet',
    levelModerate: 'Moderate',
    levelLoud: 'Loud',
    levelVeryLoud: 'Very Loud',
    closeAd: 'Close',
    langBtn: '한',
  }
};

let currentLang = localStorage.getItem('sm-lang') || 'ko';

function t(key) {
  return I18N[currentLang][key] || key;
}

function toggleLang() {
  currentLang = currentLang === 'ko' ? 'en' : 'ko';
  localStorage.setItem('sm-lang', currentLang);
  updateUI();
}

function updateUI() {
  document.getElementById('title').textContent = t('title');
  document.getElementById('tab-meter').textContent = t('tabMeter');
  document.getElementById('tab-records').textContent = t('tabRecords');
  document.getElementById('lang-btn').textContent = t('langBtn');

  const btnStart = document.getElementById('btn-start');
  btnStart.textContent = btnStart.classList.contains('recording') ? t('stop') : t('start');

  document.getElementById('btn-save').textContent = t('save');

  const noRecords = document.getElementById('no-records');
  if (noRecords) noRecords.textContent = t('noRecords');

  renderRecords();
}
