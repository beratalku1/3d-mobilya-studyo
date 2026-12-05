// ==================== [FIREBASE KURULUMU & BULUT KAYIT MOTORU] ====================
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

async function saveProjectToCloud(customerInfo) {
  if (!db) throw new Error('Veritabanı bağlantısı kurulamadı.');

  const code = generateProjectCode();
  const p = CATEGORY_PRESETS[state.category];
  const actualW = getSectionWidthsCm().reduce((a, b) => a + b, 0);
  const price = calculateLivePrice();
  const thumbnail = captureSmallThumbnail();

  const docData = {
    code,
    status: 'yeni',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    customer: {
      name: customerInfo.name.trim(),
      phone: customerInfo.phone.trim(),
      city: customerInfo.city.trim(),
      note: customerInfo.note.trim()
    },
    summary: {
      category: state.category,
      categoryTitle: p.title,
      wallShape: state.wallShape,
      widthCm: actualW,
      heightCm: state.height,
      depthCm: state.depth,
      colorName: SURFACE_TEXTURES[state.textureKey]?.name || '',
      materialName: DOOR_MATERIALS[state.doorMaterial]?.name || '',
      profileName: DOOR_PROFILES[state.doorProfile]?.name || '',
      estimatedPrice: price
    },
    stateJson: getStateSnapshot(),
    thumbnail
  };

  await db.collection('projeler').doc(code).set(docData);

  const baseUrl = window.location.origin + window.location.pathname;
  const shareUrl = `${baseUrl}?proje=${code}`;
  return { code, shareUrl, summary: docData.summary };
}

async function loadProjectFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('proje');
  if (!code || !db) return false;

  try {
    const snap = await db.collection('projeler').doc(code.trim()).get();
    if (!snap.exists) {
      showSaveToast(`⚠️ #${code} projesi bulunamadı`, true);
      return false;
    }
    const data = snap.data();
    if (data.stateJson) {
      applyStateSnapshot(data.stateJson);
      updateAll(true);
      resetCameraView('angle');
      showSaveToast(`📂 #${code} projesi yüklendi`);
      return true;
    }
  } catch (err) {
    console.error('Proje yükleme hatası:', err);
  }
  return false;
}