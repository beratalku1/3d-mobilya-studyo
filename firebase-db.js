// ==================== [FIREBASE KURULUMU & BULUT KAYIT / GÜNCELLEME / KİLİT MOTORU] ====================
const firebaseConfig = {
  apiKey: "AIzaSyDE2qYZ5jC--vmK5hijIJ1sQfxWYWaf-jc",
  authDomain: "panda-mobilya.firebaseapp.com",
  projectId: "panda-mobilya",
  storageBucket: "panda-mobilya.firebasestorage.app",
  messagingSenderId: "684318526817",
  appId: "1:684318526817:web:9c0777b3490889d2eb0920",
  measurementId: "G-TXELTYR2CP"
};

let db = null;
window.activeProjectCode = null;
window.activeProjectLocked = false;
window.hasUnsavedCloudChanges = false;

try {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
  }
} catch (err) {
  console.error('Firebase başlatma hatası:', err);
}

function generateProjectCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const ch = letters[Math.floor(Math.random() * letters.length)];
  return `PM-${num}${ch}`;
}

function isProjectLockedData(data) {
  if (!data) return false;
  return !!data.customerLocked || ['onaylandi', 'uretimde', 'teslim'].includes(data.status);
}

function captureSmallThumbnail() {
  try {
    if (!renderer || !scene || !camera) return '';
    const prevTarget = state.selectedTarget;
    if (prevTarget) { state.selectedTarget = null; rebuild3DCabinet(); }
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.42);
    if (prevTarget) { state.selectedTarget = prevTarget; rebuild3DCabinet(); }
    return dataUrl.length < 450000 ? dataUrl : '';
  } catch (e) {
    return '';
  }
}

function buildCurrentSummary() {
  const p = CATEGORY_PRESETS[state.category];
  const actualW = getSectionWidthsCm().reduce((a, b) => a + b, 0);
  return {
    category: state.category,
    categoryTitle: p.title,
    wallShape: state.wallShape,
    widthCm: actualW,
    heightCm: state.height,
    depthCm: state.depth,
    colorName: SURFACE_TEXTURES[state.textureKey]?.name || '',
    materialName: DOOR_MATERIALS[state.doorMaterial]?.name || '',
    profileName: DOOR_PROFILES[state.doorProfile]?.name || '',
    estimatedPrice: calculateLivePrice()
  };
}

async function saveProjectToCloud(customerInfo) {
  if (!db) throw new Error('Veritabanı bağlantısı kurulamadı.');

  const isUpdate = !!window.activeProjectCode && !window.activeProjectLocked;
  const code = isUpdate ? window.activeProjectCode : generateProjectCode();
  const summary = buildCurrentSummary();
  const thumbnail = captureSmallThumbnail();

  if (isUpdate) {
    await db.collection('projeler').doc(code).update({
      status: 'guncellendi',
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      revCount: firebase.firestore.FieldValue.increment(1),
      summary,
      stateJson: getStateSnapshot(),
      thumbnail
    });
  } else {
    await db.collection('projeler').doc(code).set({
      code,
      status: 'yeni',
      customerLocked: false,
      revCount: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      customer: {
        name: customerInfo.name.trim(),
        phone: customerInfo.phone.trim(),
        city: customerInfo.city.trim(),
        note: customerInfo.note.trim()
      },
      summary,
      stateJson: getStateSnapshot(),
      thumbnail
    });
    window.activeProjectCode = code;
    window.activeProjectLocked = false;
  }

  window.hasUnsavedCloudChanges = false;
  const baseUrl = window.location.origin + window.location.pathname;
  const shareUrl = `${baseUrl}?proje=${code}`;
  return { code, shareUrl, summary, isUpdate };
}

async function updateActiveProjectQuick() {
  if (!db || !window.activeProjectCode) throw new Error('Aktif proje kodu bulunamadı.');

  const ref = db.collection('projeler').doc(window.activeProjectCode);
  const currentSnap = await ref.get();
  if (!currentSnap.exists) throw new Error('Proje veritabanında bulunamadı.');

  if (isProjectLockedData(currentSnap.data())) {
    window.activeProjectLocked = true;
    const err = new Error('Bu sipariş atölye tarafından kilitlendiği için link üzerinden değiştirilemez.');
    err.code = 'PROJECT_LOCKED';
    throw err;
  }

  const summary = buildCurrentSummary();
  const thumbnail = captureSmallThumbnail();

  await ref.update({
    status: 'guncellendi',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    revCount: firebase.firestore.FieldValue.increment(1),
    summary,
    stateJson: getStateSnapshot(),
    thumbnail
  });

  window.hasUnsavedCloudChanges = false;
  return { code: window.activeProjectCode, summary };
}

async function loadProjectFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('proje');
  if (!code || !db) return false;

  try {
    const cleanCode = code.trim().replace(/^#/, '');
    const snap = await db.collection('projeler').doc(cleanCode).get();
    if (!snap.exists) {
      showSaveToast(`⚠️ #${cleanCode} projesi bulunamadı`, true);
      return false;
    }
    const data = snap.data();
    if (data.stateJson) {
      window.activeProjectCode = cleanCode;
      window.activeProjectLocked = isProjectLockedData(data);
      window.hasUnsavedCloudChanges = false;
      applyStateSnapshot(data.stateJson);
      updateAll(true);
      resetCameraView('angle');
      showSaveToast(window.activeProjectLocked
        ? `🔒 #${cleanCode} onaylı proje (Düzenleme kilitli)`
        : `📂 #${cleanCode} yüklendi — Değişiklik sonrası "Güncelle"ye basın`);
      return true;
    }
  } catch (err) {
    console.error('Proje yükleme hatası:', err);
    showSaveToast('⚠️ Proje yüklenemedi: ' + err.message, true);
  }
  return false;
}
