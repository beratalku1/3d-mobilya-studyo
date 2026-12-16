let mobileSheetCollapsed = false;
let isFullscreen3D = false;

// ==================== [GERİ AL / İLERİ AL & OTOMATİK KAYIT MOTORU] ====================
const STORAGE_KEY = 'panda_mobilya_3d_v1';
const PERSIST_KEYS = [
  'category', 'wallShape', 'returnWidthLeft', 'returnWidthRight', 'showLeftWall', 'showRightWall',
  'globalSlidingDoors', 'globalSlidingMirror', 'width', 'height', 'depth', 'upperDepth',
  'mountType', 'plinthDrawers', 'slopeType', 'slopeLowCm', 'columns',
  'doorMaterial', 'doorProfile', 'handleType', 'drawerSlide', 'textureKey',
  'sectionsData', 'cornerDataLeft', 'cornerDataRight', 'returnSectionsLeft', 'returnSectionsRight'
];
let historyStack = [];
let historyIndex = -1;
let saveToastTimer = null;

function showSaveToast(msg = '💾 Otomatik Kaydedildi', isError = false) {
  const toast = document.getElementById('saveToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `absolute bottom-2.5 right-2.5 ${isError ? 'bg-rose-600/95' : 'bg-emerald-600/90'} text-white px-2.5 py-1 rounded-lg text-[10px] font-bold transition-opacity duration-300 pointer-events-none`;
  toast.style.opacity = '1';
  clearTimeout(saveToastTimer);
  saveToastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 2800);
}

function getStateSnapshot() {
  const snap = {};
  PERSIST_KEYS.forEach(k => { snap[k] = state[k]; });
  return JSON.stringify(snap);
}

function applyStateSnapshot(jsonStr) {
  try {
    const snap = JSON.parse(jsonStr);
    PERSIST_KEYS.forEach(k => { if (snap[k] !== undefined) state[k] = snap[k]; });
    state.selectedTarget = null;
    syncSlidersFromState();
  } catch (e) {}
}

function syncSlidersFromState() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal('widthInput', state.width);
  setVal('heightInput', state.height);
  setVal('depthInput', state.depth);
  setVal('returnWLeftInput', state.returnWidthLeft);
  setVal('returnWRightInput', state.returnWidthRight);
  setVal('slopeLowInput', state.slopeLowCm);
}

function pushHistoryAndSave() {
  const snap = getStateSnapshot();
  if (historyIndex >= 0 && historyStack[historyIndex] === snap) return;
  historyStack = historyStack.slice(0, historyIndex + 1);
  historyStack.push(snap);
  if (historyStack.length > 35) historyStack.shift();
  historyIndex = historyStack.length - 1;

  if (window.activeProjectCode) {
    if (!window.activeProjectLocked) {
      window.hasUnsavedCloudChanges = true;
      syncQuoteButtonsLabel();
      showSaveToast('✏️ Değişiklik var — Atölyeye iletmek için "Güncelle"ye basın');
    }
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, snap);
      showSaveToast('💾 Otomatik Kaydedildi');
    } catch (e) {}
  }
  updateHistoryButtons();
}

function updateHistoryButtons() {
  const u = document.getElementById('btnUndo'), r = document.getElementById('btnRedo');
  if (u) u.disabled = historyIndex <= 0;
  if (r) r.disabled = historyIndex >= historyStack.length - 1;
}

function undoAction() {
  if (historyIndex <= 0) return;
  historyIndex--;
  applyStateSnapshot(historyStack[historyIndex]);
  if (window.activeProjectCode && !window.activeProjectLocked) window.hasUnsavedCloudChanges = true;
  else try { localStorage.setItem(STORAGE_KEY, historyStack[historyIndex]); } catch (e) {}
  updateAll(true);
  updateHistoryButtons();
}

function redoAction() {
  if (historyIndex >= historyStack.length - 1) return;
  historyIndex++;
  applyStateSnapshot(historyStack[historyIndex]);
  if (window.activeProjectCode && !window.activeProjectLocked) window.hasUnsavedCloudChanges = true;
  else try { localStorage.setItem(STORAGE_KEY, historyStack[historyIndex]); } catch (e) {}
  updateAll(true);
  updateHistoryButtons();
}

function takeScreenshot() {
  if (!renderer || !scene || !camera) return;
  const prevTarget = state.selectedTarget;
  if (prevTarget) { state.selectedTarget = null; rebuild3DCabinet(); }
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = `panda-mobilya-${state.category}.png`;
  link.href = renderer.domElement.toDataURL('image/png');
  link.click();
  if (prevTarget) { state.selectedTarget = prevTarget; rebuild3DCabinet(); }
}

function toggleFullscreen3D() {
  isFullscreen3D = !isFullscreen3D;
  const panel = document.getElementById('controlPanel');
  const btn = document.getElementById('btnFullscreen');
  if (panel) panel.classList.toggle('hidden', isFullscreen3D);
  if (btn) {
    btn.textContent = isFullscreen3D ? '⚙️ Ayarları Göster' : '⛶ Tam Ekran';
    btn.classList.toggle('bg-amber-400', isFullscreen3D);
    btn.classList.toggle('text-slate-950', isFullscreen3D);
  }
  setTimeout(onWindowResize, 50);
}

// ==================== [TEKLİF AL, KODLU LİNK GÜNCELLEME ŞERİDİ & KİLİT AKIŞI] ====================
function syncQuoteButtonsLabel() {
  const code = window.activeProjectCode;
  const locked = !!window.activeProjectLocked;
  const dirty = !!window.hasUnsavedCloudChanges;

  const dBtn = document.getElementById('btnQuoteDesktop');
  const mBtn = document.getElementById('btnQuoteMobile');
  const bar = document.getElementById('projectUpdateBar');
  const pubCode = document.getElementById('pubCodeLabel');
  const pubStatus = document.getElementById('pubStatusText');
  const pubBtn = document.getElementById('pubUpdateBtn');

  if (bar) {
    bar.classList.toggle('hidden', !code);
    if (code) {
      if (pubCode) pubCode.textContent = `#${code}`;
      if (locked) {
        bar.className = 'bg-rose-500/15 border-b border-rose-500/40 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0';
        if (pubStatus) pubStatus.textContent = 'Bu proje atölye tarafından onaylandı/kilitlendi. Değişiklik kaydedilemez.';
        if (pubBtn) { pubBtn.textContent = '🔒 Düzenleme Kilitli'; pubBtn.className = 'shrink-0 bg-slate-700 text-amber-300 px-3 py-1.5 rounded-lg text-xs font-bold'; }
      } else if (dirty) {
        bar.className = 'bg-orange-500/20 border-b border-orange-500/50 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0';
        if (pubStatus) pubStatus.textContent = 'Kaydedilmemiş değişiklikler var — Atölyeye yansıması için Güncelle’ye basın.';
        if (pubBtn) { pubBtn.textContent = '💾 Değişiklikleri Güncelle'; pubBtn.className = 'shrink-0 bg-amber-400 hover:bg-amber-300 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-black shadow animate-pulse'; }
      } else {
        bar.className = 'bg-emerald-500/10 border-b border-emerald-500/30 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0';
        if (pubStatus) pubStatus.textContent = 'Proje güncel. Değişiklik yaparsanız Güncelle butonuyla atölyeye iletebilirsiniz.';
        if (pubBtn) { pubBtn.textContent = '💾 Güncelle'; pubBtn.className = 'shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold'; }
      }
    }
  }

  if (code && locked) {
    if (dBtn) { dBtn.textContent = `🔒 Kilitli (#${code})`; dBtn.className = 'bg-slate-700 hover:bg-slate-600 text-amber-300 border border-amber-400/40 px-3 py-1.5 rounded-lg text-xs font-bold'; }
    if (mBtn) { mBtn.textContent = `🔒 Kilitli`; mBtn.className = 'bg-slate-700 text-amber-300 px-2.5 py-1 rounded-lg text-[11px] font-bold'; }
  } else if (code) {
    if (dBtn) { dBtn.textContent = `💾 Güncelle (#${code})`; dBtn.className = 'bg-amber-400 hover:bg-amber-300 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-black'; }
    if (mBtn) { mBtn.textContent = `💾 Güncelle`; mBtn.className = 'bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg text-[11px] font-black'; }
  } else {
    if (dBtn) { dBtn.textContent = '📲 Teklif Al'; dBtn.className = 'bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold'; }
    if (mBtn) { mBtn.textContent = '📲 Teklif Al'; mBtn.className = 'bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold'; }
  }
}

function showLockedNoticeModal() {
  const code = window.activeProjectCode;
  const baseUrl = window.location.origin + window.location.pathname;
  const shareUrl = `${baseUrl}?proje=${code}`;
  document.getElementById('savedStatusMsg').textContent = '🔒 Bu proje atölye tarafından kilitlendi (Onaylı/Üretimde). Değişiklik için WhatsApp’tan bize ulaşabilirsiniz.';
  document.getElementById('savedProjectCode').textContent = `#${code}`;
  document.getElementById('savedProjectUrl').value = shareUrl;
  const waText = `Merhaba Panda Mobilya, kilitli durumdaki #${code} numaralı siparişimle ilgili görüşmek istiyorum.`;
  document.getElementById('savedWhatsAppBtn').href = `https://wa.me/905454254212?text=${encodeURIComponent(waText)}`;
  document.getElementById('quoteForm').classList.add('hidden');
  document.getElementById('quoteSuccess').classList.remove('hidden');
  document.getElementById('quoteModal').classList.remove('hidden');
}

async function handleQuoteOrUpdateClick() {
  if (window.activeProjectCode && window.activeProjectLocked) {
    showLockedNoticeModal();
    return;
  }

  if (window.activeProjectCode && typeof updateActiveProjectQuick === 'function') {
    const pubBtn = document.getElementById('pubUpdateBtn');
    if (pubBtn) { pubBtn.disabled = true; pubBtn.textContent = '⏳ Güncelleniyor...'; }

    try {
      const res = await updateActiveProjectQuick();
      syncQuoteButtonsLabel();
      showSaveToast(`✅ #${res.code} atölye panelinde güncellendi!`);

      const baseUrl = window.location.origin + window.location.pathname;
      const shareUrl = `${baseUrl}?proje=${res.code}`;

      document.getElementById('savedStatusMsg').textContent = '✅ Tasarımınız Güncellendi ve Atölye Paneline Anında Yansıdı!';
      document.getElementById('savedProjectCode').textContent = `#${res.code}`;
      document.getElementById('savedProjectUrl').value = shareUrl;
      const waText = `Merhaba Panda Mobilya, #${res.code} numaralı tasarımımı güncelledim.\n• Yeni Ölçü: ${res.summary.widthCm}x${res.summary.heightCm}x${res.summary.depthCm} cm\n• Yeni Tahmini Fiyat: ${res.summary.estimatedPrice.toLocaleString('tr-TR')} ₺\n• Link: ${shareUrl}`;
      document.getElementById('savedWhatsAppBtn').href = `https://wa.me/905454254212?text=${encodeURIComponent(waText)}`;

      document.getElementById('quoteForm').classList.add('hidden');
      document.getElementById('quoteSuccess').classList.remove('hidden');
      document.getElementById('quoteModal').classList.remove('hidden');
    } catch (err) {
      if (err.code === 'PROJECT_LOCKED') {
        window.activeProjectLocked = true;
        syncQuoteButtonsLabel();
        showLockedNoticeModal();
      } else {
        showSaveToast('⚠️ Güncelleme başarısız: ' + err.message, true);
      }
    } finally {
      if (pubBtn) pubBtn.disabled = false;
      syncQuoteButtonsLabel();
    }
  } else {
    openQuoteModal();
  }
}

function openQuoteModal() {
  const p = CATEGORY_PRESETS[state.category] || { title: 'Özel Mobilya' };
  const actualW = getSectionWidthsCm().reduce((a, b) => a + b, 0);
  const price = (typeof calculateLivePrice === 'function' ? calculateLivePrice() : 0).toLocaleString('tr-TR') + ' ₺';
  const sumEl = document.getElementById('quoteSummaryLine');
  if (sumEl) sumEl.textContent = `${p.title} • ${actualW}x${state.height}x${state.depth} cm • Tahmini: ${price}`;
  document.getElementById('quoteForm')?.classList.remove('hidden');
  document.getElementById('quoteSuccess')?.classList.add('hidden');
  document.getElementById('quoteError')?.classList.add('hidden');
  document.getElementById('quoteModal')?.classList.remove('hidden');
}

function closeQuoteModal() {
  document.getElementById('quoteModal')?.classList.add('hidden');
}

async function submitQuoteForm(e) {
  e.preventDefault();
  const btn = document.getElementById('qSubmitBtn');
  const errEl = document.getElementById('quoteError');
  errEl.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = '⏳ Buluta Kaydediliyor...';

  try {
    const info = {
      name: document.getElementById('qName').value,
      phone: document.getElementById('qPhone').value,
      city: document.getElementById('qCity').value,
      note: document.getElementById('qNote').value
    };
    const res = await saveProjectToCloud(info);
    syncQuoteButtonsLabel();

    const statusMsgEl = document.getElementById('savedStatusMsg');
    if (statusMsgEl) statusMsgEl.textContent = res.isUpdate ? 'Mevcut Projeniz Güncellendi!' : 'Tasarımınız Buluta Kaydedildi!';
    document.getElementById('savedProjectCode').textContent = `#${res.code}`;
    document.getElementById('savedProjectUrl').value = res.shareUrl;

    const waText = [
      `Merhaba Panda Mobilya, 3D tasarımımı oluşturdum:`,
      `• Proje Kodu: #${res.code}`,
      `• Ad Soyad: ${info.name} (${info.city})`,
      `• Kategori: ${res.summary.categoryTitle}`,
      `• Ölçü: ${res.summary.widthCm}x${res.summary.heightCm}x${res.summary.depthCm} cm`,
      `• Tahmini Fiyat: ${res.summary.estimatedPrice.toLocaleString('tr-TR')} ₺`,
      `• Tasarım Linki: ${res.shareUrl}`
    ].join('\n');

    document.getElementById('savedWhatsAppBtn').href = `https://wa.me/905454254212?text=${encodeURIComponent(waText)}`;
    document.getElementById('quoteForm').classList.add('hidden');
    document.getElementById('quoteSuccess').classList.remove('hidden');
  } catch (err) {
    errEl.textContent = 'Kayıt sırasında hata oluştu: ' + err.message;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = '☁️ Tasarımı Kaydet & Proje Kodu Oluştur';
  }
}

function copyProjectLink() {
  const input = document.getElementById('savedProjectUrl');
  input.select();
  navigator.clipboard?.writeText(input.value);
  showSaveToast('📋 Proje linki kopyalandı');
}

// ==================== [MOBİL & SEÇİM YARDIMCILARI] ====================
function toggleMobileSheet(forceOpen = false) {
  if (window.innerWidth >= 1024) return;
  mobileSheetCollapsed = forceOpen ? false : !mobileSheetCollapsed;
  const panel = document.getElementById('controlPanel'), tabs = document.getElementById('panelTabsBar');
  const body = document.getElementById('panelScrollBody'), icon = document.getElementById('mobileSheetIcon');
  panel.classList.toggle('h-[52vh]', !mobileSheetCollapsed);
  panel.classList.toggle('h-auto', mobileSheetCollapsed);
  tabs.classList.toggle('hidden', mobileSheetCollapsed);
  body.classList.toggle('hidden', mobileSheetCollapsed);
  icon.textContent = mobileSheetCollapsed ? '▲ Ayarları Aç' : '▼ Küçült';
}

function getSelectedSecObj() {
  const st = state.selectedTarget;
  if (!st) return null;
  if (st.wall === 'main') return state.sectionsData[st.idx] || null;
  if (st.wall === 'return-left') return state.returnSectionsLeft[st.idx] || null;
  if (st.wall === 'return-right') return state.returnSectionsRight[st.idx] || null;
  return null;
}

function getSelectedCornerObj() {
  const st = state.selectedTarget;
  if (!st) return null;
  if (st.wall === 'corner-left') return state.cornerDataLeft;
  if (st.wall === 'corner-right') return state.cornerDataRight;
  return null;
}

function updateOpenButtonsUI() {
  const st = state.selectedTarget, topBtn = document.getElementById('btnDoorsAnim'), singleBtn = document.getElementById('btnOpenSingle');
  const onTop = 'pointer-events-auto bg-amber-400 text-slate-950 hover:bg-amber-300 backdrop-blur border border-amber-300 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-lg';
  const offTop = 'pointer-events-auto bg-[#1b202c]/90 hover:bg-slate-700 backdrop-blur border border-slate-700 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-lg';

  if (st) {
    const open = isTargetOpen(makeTargetKey(st.wall, st.idx, st.zone));
    topBtn.textContent = open ? '🔒 Seçiliyi Kapat' : '🔓 Seçiliyi Aç';
    topBtn.className = open ? onTop : offTop;
    if (singleBtn) {
      singleBtn.textContent = open ? '🔒 Bu Bölümü Kapat' : '🔓 Sadece Bu Bölümü Aç';
      singleBtn.className = open ? 'w-full py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold' : 'w-full py-2 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 text-xs font-bold';
    }
  } else {
    const anyOpen = Object.values(state.openTargets).some(Boolean);
    topBtn.textContent = anyOpen ? '🔒 Tümünü Kapat' : '🔓 Tümünü Aç';
    topBtn.className = anyOpen ? onTop : offTop;
  }
}

function renderInspector() {
  const cat = state.category, st = state.selectedTarget;
  const activeCls = 'bg-amber-400 text-slate-950', idleCls = 'bg-slate-800 text-slate-300 hover:bg-slate-700';

  document.getElementById('allCabinetNotice').classList.toggle('hidden', !!st);
  document.getElementById('singleModuleEditor').classList.toggle('hidden', !st);

  if (!st) {
    document.getElementById('mobileSheetLabel').textContent = '⚙️ Tüm Dolap Ayarları';
    const widths = getSectionWidthsCm();
    let btns = state.sectionsData.map((s, i) => `<button onclick="selectTarget('main', ${i}, 'base')" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 text-xs font-bold">#${i + 1} (${widths[i]}cm)</button>`).join('');
    if (hasLeftWing()) btns += `<button onclick="selectTarget('corner-left', 0, 'base')" class="px-2.5 py-1.5 rounded-lg bg-indigo-900/60 text-indigo-200 text-xs font-bold">📐 Sol Köşe</button>`;
    if (hasRightWing()) btns += `<button onclick="selectTarget('corner-right', 0, 'base')" class="px-2.5 py-1.5 rounded-lg bg-indigo-900/60 text-indigo-200 text-xs font-bold">📐 Sağ Köşe</button>`;
    document.getElementById('quickSecButtons').innerHTML = btns;
  } else {
    const isMain = st.wall === 'main', isCorner = (st.wall === 'corner-left' || st.wall === 'corner-right'), isBase = st.zone === 'base';
    const sec = getSelectedSecObj(), cObj = getSelectedCornerObj();
    const isKitchen = ['kitchen', 'coffee', 'bathroom'].includes(cat);

    document.getElementById('mainOrderRow').style.display = isCorner ? 'none' : 'flex';
    document.getElementById('secDimsBox').style.display = isCorner ? 'none' : 'block';
    document.getElementById('moduleCardsWrap').style.display = 'block';

    const hasUpper = isCorner ? isKitchen : (CATEGORY_PRESETS[cat].hasUpperZone && !(BASE_LAYOUT_TYPES[sec?.baseType]?.isTall) && state.slopeType === 'none');
    document.getElementById('zoneBtn-upper').classList.toggle('hidden', !hasUpper);
    if (!hasUpper && st.zone === 'upper') st.zone = 'base';
    document.getElementById('zoneBtn-base').className = `py-1.5 rounded-lg text-xs font-bold ${st.zone === 'base' ? activeCls : idleCls}`;
    document.getElementById('zoneBtn-upper').className = `py-1.5 rounded-lg text-xs font-bold ${st.zone === 'upper' ? activeCls : idleCls}`;

    if (isCorner && cObj) {
      const ttl = `${st.wall === 'corner-left' ? 'Sol' : 'Sağ'} Köşe ${isBase ? 'Alt' : 'Üst'}`;
      document.getElementById('activeSectionTitle').textContent = `📐 ${ttl}`;
      document.getElementById('mobileSheetLabel').textContent = `📐 ${ttl}`;
      ['doorSysCtl', 'drawerCtl', 'vDivCtl', 'hiddenDrawerRow', 'customStackBox'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      document.getElementById('doorModeCtl').style.display = 'block';
      document.getElementById('secShelvesVal').textContent = isBase ? cObj.baseShelves : cObj.upperShelves;
      const cm = isBase ? cObj.baseDoorMode : cObj.upperDoorMode;
      ['door', 'mirror', 'glass', 'open'].forEach(m => document.getElementById('dm-' + m).className = `py-1.5 rounded-lg text-[11px] font-bold ${cm === m ? activeCls : idleCls}`);

      document.getElementById('moduleCardsGrid').innerHTML = `
        <button onclick="setCornerProp('upperStyle','45deg')" class="p-2.5 rounded-xl border text-xs font-bold ${cObj.upperStyle !== '90deg' ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">◿ 45° Çapraz Üst</button>
        <button onclick="setCornerProp('upperStyle','90deg')" class="p-2.5 rounded-xl border text-xs font-bold ${cObj.upperStyle === '90deg' ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">∟ 90° Düz L Üst</button>
        <button onclick="toggleCornerHinge()" class="col-span-2 p-2.5 rounded-xl border border-indigo-500/50 bg-indigo-500/15 text-indigo-200 text-xs font-bold">🔄 Köşe Kapak Açılış Yönünü Çevir</button>
      `;
    } else if (sec) {
      const bInfo = BASE_LAYOUT_TYPES[sec.baseType] || {};
      const curW = isMain ? getSectionWidthsCm()[st.idx] : (getReturnWidthsCm(st.wall === 'return-left' ? 'left' : 'right')[st.idx] || 60);
      const curH = isMain ? getSectionHeightCm(sec, st.idx) : state.height;

      document.getElementById('secCustomWInput').value = curW; document.getElementById('secCustomWVal').textContent = curW + ' cm';
      document.getElementById('secCustomHInput').value = curH; document.getElementById('secCustomHVal').textContent = curH + ' cm';

      if (isMain) {
        document.getElementById('activeSectionTitle').textContent = `#${st.idx + 1}. Sütun (${curW}x${curH} cm)`;
        document.getElementById('mobileSheetLabel').textContent = `⚙️ #${st.idx + 1} (${curW}x${curH})`;
      } else {
        const ttl = `${st.wall === 'return-left' ? 'Sol' : 'Sağ'} Kanat #${st.idx + 1} (${curW}cm)`;
        document.getElementById('activeSectionTitle').textContent = ttl;
        document.getElementById('mobileSheetLabel').textContent = `⚙️ ${ttl}`;
      }

      let curSys = isBase ? (sec.doorSystem || 'hinged') : (sec.upperDoorSystem || 'hinged');
      if (curSys === 'hinged') curSys = curW > 65 ? 'hinged-double' : 'hinged-left';
      const hideDoorSys = isBase && ['base_dishwasher', 'base_washer', 'base_oven', 'low_desk', 'bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'low_nightstand', 'low_dresser'].includes(sec.baseType);
      document.getElementById('doorSysCtl').style.display = hideDoorSys ? 'none' : 'block';
      ['hinged-left', 'hinged-right', 'hinged-double', 'lift-single', 'lift-bifold', 'sliding'].forEach(sys => {
        document.getElementById('ds-' + sys).className = `py-2 rounded-lg text-[11px] font-bold ${curSys === sys ? activeCls : idleCls}`;
      });
      document.getElementById('ds-lift-single').classList.toggle('hidden', isBase);
      document.getElementById('ds-lift-bifold').classList.toggle('hidden', isBase);
      document.getElementById('ds-sliding').classList.toggle('hidden', isBase && sec.baseType === 'tall_desk_unit');

      const noDoorModeTypes = ['base_dishwasher', 'base_washer', 'base_oven', 'tall_oven_tower', 'tall_laundry_tower', 'low_desk', 'bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'low_nightstand', 'low_dresser'];
      document.getElementById('doorModeCtl').style.display = (!isBase || noDoorModeTypes.includes(sec.baseType) || (sec.customStack?.length > 0)) ? 'none' : 'block';
      ['door', 'mirror', 'glass', 'open'].forEach(m => document.getElementById('dm-' + m).className = `py-1.5 rounded-lg text-[11px] font-bold ${(sec.doorMode || 'door') === m ? activeCls : idleCls}`);

      document.getElementById('secShelvesVal').textContent = isBase ? sec.baseShelves : sec.upperShelves;
      const nDr = effDrawers(sec);
      document.getElementById('secDrawersVal').textContent = nDr;
      const showDrawer = isBase && !bInfo.noDrawers && !(sec.customStack?.length > 0);
      document.getElementById('drawerCtl').style.display = showDrawer ? 'flex' : 'none';

      const hdRow = document.getElementById('hiddenDrawerRow');
      const allowHiddenDr = showDrawer && nDr > 0 && !['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'low_nightstand', 'low_dresser'].includes(sec.baseType);
      if (hdRow) {
        hdRow.style.display = allowHiddenDr ? 'flex' : 'none';
        const chk = document.getElementById('hiddenDrawerChk');
        if (chk) chk.checked = !!sec.hiddenDrawers;
      }

      const vDivEl = document.getElementById('vDivCtl');
      const showVDiv = isBase && !['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'base_dishwasher', 'base_washer', 'low_desk'].includes(sec.baseType);
      vDivEl.style.display = showVDiv ? 'flex' : 'none';
      if (showVDiv) {
        const sc = sec.baseType === 'tall_double_hang' ? 1 : (sec.baseShelves || 0);
        const rawZ = sec.vDivZone;
        const isAll = rawZ === 'all';
        const activeBays = isAll ? [] : (
          Array.isArray(rawZ) ? rawZ :
          rawZ === 'top' ? [sc] :
          [rawZ === 'bottom' || rawZ === undefined ? 0 : (parseInt(rawZ, 10) || 0)]
        );

        let bayBtns = '';
        for (let b = 0; b <= sc; b++) {
          const on = activeBays.includes(b);
          bayBtns += `<button onclick="toggleVDivBay(${b})" title="${b + 1}. Göz" class="w-5 h-5 rounded text-[10px] font-bold transition ${on ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${b + 1}</button>`;
        }
        bayBtns += `<button onclick="toggleVDivBay('all')" class="px-1.5 h-5 rounded text-[9px] font-bold transition ${isAll ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">Tümü</button>`;

        vDivEl.innerHTML = `
          <span class="text-[10px] text-slate-400">Dikey Dikme</span>
          <div class="flex items-center gap-1.5">
            <button onclick="updateActiveSection('vdiv', -1)" class="w-6 h-6 rounded bg-slate-800 font-bold">-</button>
            <span id="secVDivVal" class="text-xs font-bold text-amber-400">${sec.verticalDividers || 0}</span>
            <button onclick="updateActiveSection('vdiv', 1)"  class="w-6 h-6 rounded bg-slate-800 font-bold">+</button>
          </div>
          ${(sec.verticalDividers || 0) > 0 ? `<div class="flex flex-wrap justify-center gap-1 mt-1">${bayBtns}</div>` : ''}`;
      }

      const showStack = isBase && bInfo.isTall && !['tall_fridge', 'tall_oven_tower', 'tall_laundry_tower', 'tall_desk_unit', 'bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed'].includes(sec.baseType);
      document.getElementById('customStackBox').style.display = showStack ? 'block' : 'none';
      if (showStack) {
        const list = document.getElementById('customStackList'), stack = sec.customStack || [];
        if (stack.length === 0) {
          list.innerHTML = `<p class="text-[10px] text-slate-400">Standart düzen aktif. Katman ekleyip her kapağın tipini ayrı seçebilirsin.</p>`;
        } else {
          list.innerHTML = stack.map((l, li) => `
            <div class="bg-slate-800/80 p-2 rounded-lg space-y-1.5 text-[11px] border border-slate-700/70">
              <div class="flex items-center justify-between gap-1">
                <select onchange="updateStackLayer(${li}, 'kind', this.value)" class="bg-slate-900 text-amber-300 font-bold rounded px-1.5 py-0.5 text-[11px] border border-slate-700">
                  <option value="door"   ${l.kind==='door'?'selected':''}>🚪 Kapak</option>
                  <option value="mirror" ${l.kind==='mirror'?'selected':''}>🪞 Ayna</option>
                  <option value="glass"  ${l.kind==='glass'?'selected':''}>🪟 Cam</option>
                  <option value="drawer" ${l.kind==='drawer'?'selected':''}>🗄️ Çekmece</option>
                  <option value="open"   ${l.kind==='open'?'selected':''}>📖 Açık</option>
                </select>
                <span class="text-slate-300 font-mono">${l.hCm}cm</span>
                <div class="flex items-center gap-1">
                  ${l.kind !== 'drawer' ? `<button onclick="cycleLayerVDiv(${li})" class="px-1.5 rounded bg-indigo-900/70 text-indigo-200 text-[10px]">║${l.vDiv||0}</button>` : ''}
                  <button onclick="resizeStackLayer(${li}, -10)" class="px-1.5 rounded bg-slate-700">-</button>
                  <button onclick="resizeStackLayer(${li}, 10)"  class="px-1.5 rounded bg-slate-700">+</button>
                  <button onclick="moveStackLayer(${li}, 1)"     class="px-1.5 rounded bg-slate-700">▲</button>
                  <button onclick="moveStackLayer(${li}, -1)"    class="px-1.5 rounded bg-slate-700">▼</button>
                  <button onclick="removeStackLayer(${li})"      class="px-1.5 rounded bg-rose-700/60">✕</button>
                </div>
              </div>
              ${(l.kind !== 'drawer' && l.kind !== 'open') ? `
                <select onchange="updateStackLayer(${li}, 'doorSystem', this.value)" class="w-full bg-slate-900 text-slate-200 rounded px-2 py-1 text-[10px] border border-slate-700">
                  <option value="hinged-left"   ${(l.doorSystem||'hinged-left')==='hinged-left'?'selected':''}>◧ Tek Kapak (Sola Açılır)</option>
                  <option value="hinged-right"  ${l.doorSystem==='hinged-right'?'selected':''}>◨ Tek Kapak (Sağa Açılır)</option>
                  <option value="hinged-double" ${l.doorSystem==='hinged-double'?'selected':''}>◫ Çift Kapak</option>
                  <option value="lift-single"   ${l.doorSystem==='lift-single'?'selected':''}>⬆️ Üste Açılan</option>
                  <option value="lift-bifold"   ${l.doorSystem==='lift-bifold'?'selected':''}>⏫ Katlanır Üst</option>
                  <option value="sliding"       ${l.doorSystem==='sliding'?'selected':''}>↔️ Raylı (Sürgülü)</option>
                </select>` : ''}
            </div>`).reverse().join('');
        }
      }

      const modGrid = document.getElementById('moduleCardsGrid');
      modGrid.innerHTML = isBase
        ? Object.entries(BASE_LAYOUT_TYPES).filter(([k, v]) => v.allowedCats.includes(cat)).map(([k, v]) => `<button onclick="selectModuleCard('baseType','${k}')" class="p-2.5 rounded-xl border text-left text-xs font-bold ${sec.baseType === k ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">${moduleShort(k, cat, v)}</button>`).join('')
        : Object.entries(UPPER_LAYOUT_TYPES).filter(([k, v]) => v.allowedCats.includes(cat)).map(([k, v]) => `<button onclick="selectModuleCard('upperType','${k}')" class="p-2.5 rounded-xl border text-left text-xs font-bold ${sec.upperType === k ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">${v.short}</button>`).join('');
    }
  }

  document.getElementById('colorGrid').innerHTML = Object.entries(SURFACE_TEXTURES).map(([k, v]) => `<button onclick="setColor('${k}')" class="p-2 rounded-xl border text-center ${state.textureKey === k ? 'border-amber-400 bg-amber-400/10' : 'border-slate-800 bg-[#1b202c]'}"><span class="w-6 h-6 rounded-full mx-auto block mb-1 border border-slate-500" style="background:${v.type==='wood'?v.base:v.hex}"></span><span class="text-[10px] font-semibold block truncate">${v.name}</span></button>`).join('');
  document.getElementById('profileGrid').innerHTML = Object.entries(DOOR_PROFILES).map(([k, v]) => `<button onclick="selectProfileCard('${k}')" class="p-2 rounded-lg border text-xs font-bold text-left ${state.doorProfile === k ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">${v.name}</button>`).join('');
  document.getElementById('materialGrid').innerHTML = Object.entries(DOOR_MATERIALS).map(([k, v]) => `<button onclick="selectMaterialCard('${k}')" class="p-2 rounded-lg border text-xs font-bold text-left ${state.doorMaterial === k ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">${v.name}</button>`).join('');
  document.getElementById('handleGrid').innerHTML = Object.entries(HANDLE_SYSTEMS).map(([k, v]) => `<button onclick="state.handleType='${k}'; updateAll()" class="p-2 rounded-lg border text-xs font-bold text-left ${state.handleType === k ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">${v.name}<span class="block text-[9px] text-slate-400 font-normal">${v.group}</span></button>`).join('');
  document.getElementById('slideGrid').innerHTML = Object.entries(DRAWER_SLIDE_SYSTEMS).map(([k, v]) => `<button onclick="state.drawerSlide='${k}'; updateAll()" class="p-2 rounded-lg border text-xs font-bold text-left ${state.drawerSlide === k ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-800 bg-[#1b202c] text-slate-300'}">${v.name}<span class="block text-[10px] text-emerald-400">${v.price} ₺</span></button>`).join('');

  [0, 2, 3].forEach(n => { const el = document.getElementById('gs-' + n); if (el) el.className = `py-1.5 rounded-lg text-xs font-bold ${state.globalSlidingDoors === n ? activeCls : idleCls}`; });
  document.getElementById('gsMirrorBox').classList.toggle('hidden', state.globalSlidingDoors < 2);
  ['none', 'center', 'all'].forEach(m => { const el = document.getElementById('gsm-' + m); if (el) el.className = `py-1 rounded-lg text-[11px] font-bold ${state.globalSlidingMirror === m ? activeCls : idleCls}`; });

  ['plinth', 'legs', 'floating'].forEach(m => document.getElementById('mnt-' + m).className = `py-1.5 rounded-lg text-xs font-bold ${state.mountType === m ? activeCls : idleCls}`);
  document.getElementById('plinthDrawerRow').classList.toggle('hidden', state.mountType === 'floating');
  document.getElementById('plinthDrawerChk').checked = state.plinthDrawers;

  ['straight', 'l-left', 'l-right', 'u-shape'].forEach(s => document.getElementById('shp-' + s).className = `py-2 rounded-lg text-[11px] font-bold ${state.wallShape === s ? activeCls : idleCls}`);
  document.getElementById('lReturnLeftBox').classList.toggle('hidden', !hasLeftWing());
  document.getElementById('lReturnRightBox').classList.toggle('hidden', !hasRightWing());

  document.getElementById('sw-left').className  = `py-2 rounded-lg text-xs font-bold ${(state.showLeftWall || hasLeftWing()) ? activeCls : idleCls}`;
  document.getElementById('sw-right').className = `py-2 rounded-lg text-xs font-bold ${(state.showRightWall || hasRightWing()) ? activeCls : idleCls}`;

  ['none', 'left', 'right'].forEach(s => document.getElementById('slp-' + s).className = `py-1.5 rounded-lg text-xs font-bold ${state.slopeType === s ? activeCls : idleCls}`);
  document.getElementById('slopeLowBox').classList.toggle('hidden', state.slopeType === 'none');

  const colList = document.getElementById('columnsList');
  colList.innerHTML = state.columns.length === 0 ? `<p class="text-xs text-slate-400">Henüz kolon veya üst kiriş yok.</p>` : state.columns.map((c, ci) => c.type === 'beam'
    ? `<div class="bg-slate-800/70 p-2.5 rounded-lg space-y-2 border border-sky-700/60"><div class="flex justify-between text-xs font-bold"><span class="text-sky-300">▬ Kiriş #${ci + 1}</span><button onclick="removeColumn(${ci})" class="text-rose-400">Sil</button></div><div class="grid grid-cols-2 gap-2"><div><div class="flex justify-between text-[10px] text-slate-400"><span>Yükseklik</span><span id="col-y-${ci}">${c.yCm}</span></div><input type="range" min="140" max="240" step="5" value="${c.yCm}" oninput="updateColumn(${ci},'yCm',+this.value)" class="w-full accent-sky-400"></div><div><div class="flex justify-between text-[10px] text-slate-400"><span>Kalınlık</span><span id="col-h-${ci}">${c.hCm}</span></div><input type="range" min="15" max="60" step="5" value="${c.hCm}" oninput="updateColumn(${ci},'hCm',+this.value)" class="w-full accent-sky-400"></div></div><div class="grid grid-cols-2 gap-2"><div><div class="flex justify-between text-[10px] text-slate-400"><span>Uzunluk</span><span id="col-w-${ci}">${c.wCm}</span></div><input type="range" min="60" max="450" step="10" value="${c.wCm}" oninput="updateColumn(${ci},'wCm',+this.value)" class="w-full accent-sky-400"></div><div><div class="flex justify-between text-[10px] text-slate-400"><span>Konum</span><span id="col-x-${ci}">${c.xCm}</span></div><input type="range" min="-200" max="200" step="5" value="${c.xCm}" oninput="updateColumn(${ci},'xCm',+this.value)" class="w-full accent-sky-400"></div></div></div>`
    : `<div class="bg-slate-800/70 p-2.5 rounded-lg space-y-2 border border-slate-700"><div class="flex justify-between text-xs font-bold"><span class="text-emerald-300">▮ Kolon #${ci + 1}</span><button onclick="removeColumn(${ci})" class="text-rose-400">Sil</button></div><div><div class="flex justify-between text-[10px] text-slate-400"><span>Konum</span><span id="col-x-${ci}">${c.xCm}</span></div><input type="range" min="-220" max="220" step="5" value="${c.xCm}" oninput="updateColumn(${ci},'xCm',+this.value)" class="w-full accent-amber-400"></div><div class="grid grid-cols-2 gap-2"><div><div class="flex justify-between text-[10px] text-slate-400"><span>Genişlik</span><span id="col-w-${ci}">${c.wCm}</span></div><input type="range" min="15" max="80" step="5" value="${c.wCm}" oninput="updateColumn(${ci},'wCm',+this.value)" class="w-full accent-amber-400"></div><div><div class="flex justify-between text-[10px] text-slate-400"><span>Çıkıntı</span><span id="col-d-${ci}">${c.dCm}</span></div><input type="range" min="15" max="75" step="5" value="${c.dCm}" oninput="updateColumn(${ci},'dCm',+this.value)" class="w-full accent-amber-400"></div></div></div>`
  ).join('');

  updateOpenButtonsUI();
  syncQuoteButtonsLabel();
}

function setPanelTab(tab) {
  state.activePanelTab = tab;
  ['module', 'style', 'hardware', 'room'].forEach(t => {
    document.getElementById('ppanel-' + t).classList.toggle('hidden', t !== tab);
    document.getElementById('ptab-' + t).className = (t === tab) ? 'py-2.5 sm:py-3 border-b-2 border-amber-400 text-amber-400' : 'py-2.5 sm:py-3 text-slate-400 hover:text-white';
  });
}

function selectCategory(cat) {
  if (!CATEGORY_PRESETS[cat]) return;
  state.category = cat;
  const p = CATEGORY_PRESETS[cat];
  state.width = p.w; state.height = p.h; state.depth = p.d; state.upperDepth = p.upperD;
  state.mountType = p.mount; state.globalSlidingDoors = p.globalSliding || 0;
  state.sectionsData = JSON.parse(JSON.stringify(p.sections));
  state.returnSectionsLeft = []; state.returnSectionsRight = [];
  state.openTargets = {}; state.selectedTarget = null;
  syncSlidersFromState();
  updateAll(); resetCameraView('angle');
}

function selectTarget(wall, idx, zone) { state.selectedTarget = { wall, idx, zone }; setPanelTab('module'); toggleMobileSheet(true); updateAll(true); }
function deselectSection() { if (!state.selectedTarget) return; state.selectedTarget = null; updateAll(true); }
function setZone(zone) { if (state.selectedTarget) { state.selectedTarget.zone = zone; updateAll(true); } }
function setCornerProp(prop, val) { const c = getSelectedCornerObj(); if (c) { c[prop] = val; updateAll(); } }
function toggleCornerHinge() { const c = getSelectedCornerObj(); if (c) { c.hingeFlip = !c.hingeFlip; updateAll(); } }
function setGlobalSliding(count) { state.globalSlidingDoors = count; updateAll(); }
function setGlobalSlidingMirror(mode) { state.globalSlidingMirror = mode; updateAll(); }
function setMount(m) { state.mountType = m; updateAll(); }
function setColor(k) { state.textureKey = k; updateAll(); }
function togglePlinthDrawers(val) { state.plinthDrawers = val; updateAll(); }
function setWallShape(shape) { state.wallShape = shape; state.selectedTarget = null; updateAll(); resetCameraView('angle'); }
function setSlope(type) { state.slopeType = type; updateAll(); }
function toggleSideWall(side) { if (side === 'left') state.showLeftWall = !state.showLeftWall; else state.showRightWall = !state.showRightWall; updateAll(); }

function toggleVDivBay(val) {
  const sec = getSelectedSecObj();
  if (!sec) return;
  const sc = sec.baseType === 'tall_double_hang' ? 1 : (sec.baseShelves || 0);

  if (val === 'all') {
    sec.vDivZone = sec.vDivZone === 'all' ? [0] : 'all';
  } else {
    let arr = Array.isArray(sec.vDivZone) ? [...sec.vDivZone] :
      (sec.vDivZone === 'all' ? [] :
      (sec.vDivZone === 'top' ? [sc] : [sec.vDivZone === 'bottom' || sec.vDivZone === undefined ? 0 : (parseInt(sec.vDivZone, 10) || 0)]));

    const idx = arr.indexOf(val);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(val);

    arr.sort((a, b) => a - b);
    sec.vDivZone = arr;
    if (arr.length === 0) sec.verticalDividers = 0;
  }
  updateAll();
}

function toggleHiddenDrawers(val) {
  const sec = getSelectedSecObj(); if (!sec) return;
  sec.hiddenDrawers = !!val;
  updateAll();
}

function cycleLayerVDiv(i) {
  const sec = getSelectedSecObj();
  if (sec?.customStack?.[i]) { sec.customStack[i].vDiv = ((sec.customStack[i].vDiv || 0) + 1) % 3; updateAll(); }
}

function setDoorMode(m) {
  const st = state.selectedTarget; if (!st) return;
  const cObj = getSelectedCornerObj();
  if (cObj) { if (st.zone === 'base') cObj.baseDoorMode = m; else cObj.upperDoorMode = m; }
  else { const sec = getSelectedSecObj(); if (sec) sec.doorMode = m; }
  updateAll();
}

function setDoorSystem(sys) {
  const st = state.selectedTarget, sec = getSelectedSecObj(); if (!st || !sec) return;
  if (st.zone === 'upper') sec.upperDoorSystem = sys; else sec.doorSystem = sys;
  updateAll();
}

function applyAlternatePreset() {
  const sec = getSelectedSecObj(); if (!sec) return;
  sec.customStack = [
    { kind: 'door', hCm: 65, shelves: 1, doorSystem: 'hinged-left', vDiv: 1 },
    { kind: 'drawer', hCm: 22, shelves: 0 },
    { kind: 'door', hCm: 65, shelves: 1, doorSystem: 'hinged-right', vDiv: 0 },
    { kind: 'drawer', hCm: 22, shelves: 0 },
    { kind: 'door', hCm: 40, shelves: 0, doorSystem: 'lift-single', vDiv: 0 }
  ];
  updateAll();
}
function addStackLayer(kind) {
  const sec = getSelectedSecObj(); if (!sec) return;
  if (!sec.customStack) sec.customStack = [];
  sec.customStack.push({ kind, hCm: kind === 'drawer' ? 22 : 55, shelves: kind === 'drawer' ? 0 : 1, doorSystem: 'hinged-left', vDiv: 0 });
  updateAll();
}
function updateStackLayer(i, field, val) { const sec = getSelectedSecObj(); if (sec?.customStack?.[i]) { sec.customStack[i][field] = val; updateAll(); } }
function removeStackLayer(i) { const sec = getSelectedSecObj(); if (sec?.customStack) { sec.customStack.splice(i, 1); updateAll(); } }
function resizeStackLayer(i, d) { const sec = getSelectedSecObj(); if (sec?.customStack?.[i]) { sec.customStack[i].hCm = Math.max(15, Math.min(120, sec.customStack[i].hCm + d)); updateAll(); } }
function moveStackLayer(i, dir) {
  const sec = getSelectedSecObj(); if (!sec?.customStack) return;
  const t = i + dir; if (t < 0 || t >= sec.customStack.length) return;
  [sec.customStack[i], sec.customStack[t]] = [sec.customStack[t], sec.customStack[i]]; updateAll();
}
function clearCustomStack() { const sec = getSelectedSecObj(); if (sec) { delete sec.customStack; updateAll(); } }

function addColumn(type) {
  state.columns.push(type === 'beam' ? { type: 'beam', xCm: 0, wCm: Math.max(180, state.width), yCm: 195, hCm: 35, dCm: 35 } : { type: 'vertical', xCm: 0, wCm: 35, dCm: 35 });
  updateAll();
}
function removeColumn(i) { state.columns.splice(i, 1); updateAll(); }
function updateColumn(i, field, val) {
  state.columns[i][field] = val;
  const el = document.getElementById(`col-${{ xCm:'x', wCm:'w', dCm:'d', yCm:'y', hCm:'h' }[field]}-${i}`);
  if (el) el.textContent = val;
  rebuild3DCabinet(); syncPriceBadges(); pushHistoryAndSave();
}

function selectModuleCard(field, key) {
  const sec = getSelectedSecObj(); if (!sec) return;
  sec[field] = key;
  if (field === 'baseType') {
    sec.doorMode = BASE_LAYOUT_TYPES[key].defaultMode || 'door';
    if (BASE_LAYOUT_TYPES[key].noDrawers) sec.drawers = 0;
    else if (['base_drawers', 'tall_tier_drawer', 'low_nightstand', 'low_dresser', 'single_bed'].includes(key)) sec.drawers = Math.max(2, sec.drawers || 2);
    delete sec.customH; delete sec.customStack;
  }
  updateAll();
}

function selectProfileCard(profKey) {
  state.doorProfile = profKey;
  if (DOOR_PROFILES[profKey].requiresCnc && !DOOR_MATERIALS[state.doorMaterial].allowCncProfile) {
    state.doorMaterial = 'lake';
    document.getElementById('cncLockNotice').textContent = 'ℹ️ İşlemeli kapak için malzeme otomatik İpek Mat Lake seçildi.';
  } else document.getElementById('cncLockNotice').textContent = '';
  updateAll();
}

function selectMaterialCard(matKey) {
  state.doorMaterial = matKey;
  if (!DOOR_MATERIALS[matKey].allowCncProfile && DOOR_PROFILES[state.doorProfile].requiresCnc) {
    state.doorProfile = 'duz';
    document.getElementById('cncLockNotice').textContent = 'ℹ️ Düz plaka malzemesi için kapak modeli Düz yapıldı.';
  } else document.getElementById('cncLockNotice').textContent = '';
  updateAll();
}

function getWallArray(wall) {
  if (wall === 'main') return state.sectionsData;
  if (wall === 'return-left') return state.returnSectionsLeft;
  if (wall === 'return-right') return state.returnSectionsRight;
  return null;
}

function transferAcrossCorner(fromWall, fromIdx, toWall, toPos) {
  const fromArr = getWallArray(fromWall), toArr = getWallArray(toWall);
  if (!fromArr || !toArr) return;
  if (fromArr.length > 1) {
    const [item] = fromArr.splice(fromIdx, 1);
    const insertIdx = toPos === 'start' ? 0 : toArr.length;
    toArr.splice(insertIdx, 0, item);
    state.selectedTarget = { wall: toWall, idx: insertIdx, zone: state.selectedTarget.zone };
  } else if (toArr.length > 0) {
    const swapIdx = toPos === 'start' ? 0 : toArr.length - 1;
    const temp = fromArr[fromIdx];
    fromArr[fromIdx] = toArr[swapIdx];
    toArr[swapIdx] = temp;
    state.selectedTarget = { wall: toWall, idx: swapIdx, zone: state.selectedTarget.zone };
  }
  updateAll();
}

function moveSection(dir) {
  const st = state.selectedTarget;
  if (!st) return;

  if (st.wall === 'main') {
    const arr = state.sectionsData, target = st.idx + dir;
    if (target >= 0 && target < arr.length) {
      [arr[st.idx], arr[target]] = [arr[target], arr[st.idx]];
      st.idx = target; updateAll();
    } else if (target < 0 && hasLeftWing()) transferAcrossCorner('main', 0, 'return-left', 'start');
    else if (target >= arr.length && hasRightWing()) transferAcrossCorner('main', arr.length - 1, 'return-right', 'start');
    return;
  }
  if (st.wall === 'return-left') {
    const arr = state.returnSectionsLeft, target = st.idx - dir;
    if (target >= 0 && target < arr.length) {
      [arr[st.idx], arr[target]] = [arr[target], arr[st.idx]];
      st.idx = target; updateAll();
    } else if (target < 0) transferAcrossCorner('return-left', 0, 'main', 'start');
    return;
  }
  if (st.wall === 'return-right') {
    const arr = state.returnSectionsRight, target = st.idx + dir;
    if (target >= 0 && target < arr.length) {
      [arr[st.idx], arr[target]] = [arr[target], arr[st.idx]];
      st.idx = target; updateAll();
    } else if (target < 0) transferAcrossCorner('return-right', 0, 'main', 'end');
  }
}

function changeTotalSections(delta) {
  const st = state.selectedTarget;
  const wall = (st && (st.wall === 'return-left' || st.wall === 'return-right')) ? st.wall : 'main';
  const arr = wall === 'main' ? state.sectionsData : (wall === 'return-left' ? state.returnSectionsLeft : state.returnSectionsRight);
  const len = arr.length, idx = (st && st.wall === wall) ? st.idx : len - 1;

  if (delta < 0) {
    if (len <= 1) return;
    arr.splice(idx, 1);
    state.selectedTarget = { wall, idx: Math.min(idx, arr.length - 1), zone: 'base' };
  } else {
    if (len >= (wall === 'main' ? 8 : 6)) return;
    const hasUp = CATEGORY_PRESETS[state.category].hasUpperZone;
    const defBase = state.category === 'kitchen' ? 'base_doors' : (state.category === 'bedroom' ? 'low_nightstand' : 'tall_pantry');
    arr.splice(idx + 1, 0, { baseType: defBase, baseShelves: 3, drawers: 0, verticalDividers: 0, vDivZone: [0], doorMode: 'door', doorSystem: 'hinged', upperType: hasUp ? 'upper_doors' : 'upper_none', upperShelves: hasUp ? 2 : 0, upperDoorSystem: 'hinged' });
    state.selectedTarget = { wall, idx: idx + 1, zone: 'base' };
  }
  updateAll();
}

function updateActiveSection(field, delta) {
  const st = state.selectedTarget; if (!st) return;
  const cObj = getSelectedCornerObj();
  if (cObj) {
    if (field === 'shelves') { if (st.zone === 'upper') cObj.upperShelves = Math.min(5, Math.max(0, cObj.upperShelves + delta)); else cObj.baseShelves = Math.min(5, Math.max(0, cObj.baseShelves + delta)); }
    updateAll(); return;
  }
  const sec = getSelectedSecObj(); if (!sec) return;
  if (field === 'shelves') { if (st.zone === 'upper') sec.upperShelves = Math.min(5, Math.max(0, sec.upperShelves + delta)); else sec.baseShelves = Math.min(7, Math.max(0, sec.baseShelves + delta)); }
  if (field === 'drawers') sec.drawers = Math.min(5, Math.max(0, (sec.drawers || 0) + delta));
  if (field === 'vdiv') {
    sec.verticalDividers = Math.min(2, Math.max(0, (sec.verticalDividers || 0) + delta));
    if (sec.verticalDividers > 0 && Array.isArray(sec.vDivZone) && sec.vDivZone.length === 0) sec.vDivZone = [0];
  }
  updateAll();
}

function resetSectionDimensions() { const sec = getSelectedSecObj(); if (sec) { delete sec.customW; delete sec.customH; updateAll(); } }
function toggleSelectedDoor() { const st = state.selectedTarget; if (!st) return; const key = makeTargetKey(st.wall, st.idx, st.zone); state.openTargets[key] = !state.openTargets[key]; updateOpenButtonsUI(); }
function toggleDoorsAnim() {
  if (state.selectedTarget) { toggleSelectedDoor(); return; }
  const anyOpen = Object.values(state.openTargets).some(Boolean);
  state.openTargets = {};
  if (!anyOpen) getAllAnimatedTargetKeys().forEach(k => { state.openTargets[k] = true; });
  updateOpenButtonsUI();
}
function toggleShowDoors() {
  state.showDoors = !state.showDoors;
  const btn = document.getElementById('btnShowDoors');
  btn.textContent = state.showDoors ? '👁️ Kapak: Var' : '👁️ Kapak: Yok';
  btn.className = state.showDoors
    ? 'pointer-events-auto bg-[#1b202c]/90 hover:bg-slate-700 backdrop-blur border border-slate-700 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-lg'
    : 'pointer-events-auto bg-rose-500 text-white hover:bg-rose-400 backdrop-blur border border-rose-400 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-lg';
  rebuild3DCabinet();
}
function toggleXray() { state.xrayMode = !state.xrayMode; document.getElementById('btnXray').classList.toggle('bg-indigo-600', state.xrayMode); updateSharedMaterials(); }
function toggleHuman() { state.showHuman = !state.showHuman; document.getElementById('btnHuman').classList.toggle('bg-amber-400', state.showHuman); document.getElementById('btnHuman').classList.toggle('text-slate-950', state.showHuman); if (humanGroup) humanGroup.visible = state.showHuman; }
function syncPriceBadges() { const p = calculateLivePrice(); const m = document.getElementById('livePriceBadgeMobile'); if (m) m.textContent = p.toLocaleString('tr-TR') + ' ₺'; }

function updateAll(skipHistory = false) {
  const actualW = getSectionWidthsCm().reduce((a, b) => a + b, 0);
  document.querySelectorAll('.cat-btn').forEach(b => b.className = 'cat-btn px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap bg-slate-800/70 text-slate-300 hover:bg-slate-700');
  const activeCatBtn = document.getElementById('tab-' + state.category);
  if (activeCatBtn) activeCatBtn.className = 'cat-btn px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap bg-amber-400 text-slate-950';

  document.getElementById('widthVal').textContent = actualW + ' cm';
  document.getElementById('heightVal').textContent = state.height + ' cm';
  document.getElementById('depthVal').textContent = state.depth + ' cm';
  document.getElementById('returnWLeftVal').textContent = state.returnWidthLeft + ' cm';
  document.getElementById('returnWRightVal').textContent = state.returnWidthRight + ' cm';
  document.getElementById('slopeLowVal').textContent = state.slopeLowCm + ' cm';

  const warn = document.getElementById('widthOverflowWarn');
  if (Math.abs(actualW - state.width) > 3) { warn.textContent = `⚠️ Sabit/özel modüller nedeniyle net toplam ${actualW} cm oldu.`; warn.classList.remove('hidden'); }
  else warn.classList.add('hidden');

  renderInspector(); rebuild3DCabinet(); syncPriceBadges();
  if (!skipHistory) pushHistoryAndSave();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeQuoteModal(); deselectSection(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoAction(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redoAction(); }
});

document.getElementById('secCustomWInput').addEventListener('input', e => { const s = getSelectedSecObj(); if (s) { s.customW = +e.target.value; updateAll(); } });
document.getElementById('secCustomHInput').addEventListener('input', e => { const s = getSelectedSecObj(); if (s) { s.customH = +e.target.value; updateAll(); } });
document.getElementById('widthInput').addEventListener('input', e => { state.width = +e.target.value; updateAll(); });
document.getElementById('heightInput').addEventListener('input', e => { state.height = +e.target.value; updateAll(); });
document.getElementById('depthInput').addEventListener('input', e => { state.depth = +e.target.value; updateAll(); });
document.getElementById('returnWLeftInput').addEventListener('input', e => { state.returnWidthLeft = +e.target.value; updateAll(); });
document.getElementById('returnWRightInput').addEventListener('input', e => { state.returnWidthRight = +e.target.value; updateAll(); });
document.getElementById('slopeLowInput').addEventListener('input', e => { state.slopeLowCm = +e.target.value; updateAll(); });

init3DScene();
(async function bootApp() {
  const loadedFromCloud = await loadProjectFromUrl();
  if (!loadedFromCloud) {
    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('kat');
    if (urlCat && CATEGORY_PRESETS[urlCat]) {
      selectCategory(urlCat);
      return;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) applyStateSnapshot(saved);
    } catch (e) {}
    updateAll();
    resetCameraView('angle');
  }
})();
