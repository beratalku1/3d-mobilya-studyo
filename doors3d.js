// ==================== [BÖLME BAZLI AÇILAN KAPAKLAR, AYNALI KAPAK, RAYLI KAPAK & ÇEKMECELER] ====================
let animatedDoors = [];
let animatedSliders = [];
let animatedDrawers = [];

function resetDoorDrawerLists() {
  animatedDoors = [];
  animatedSliders = [];
  animatedDrawers = [];
}

// doorStyle: 'door' | 'glass' | 'mirror'
function buildDoorMeshGroup(w, h, doorStyle, isDrawer, hingeSide) {
  const g = new THREE.Group();
  const thick = 0.018;
  const prof = state.doorProfile;

  if (doorStyle === 'mirror') {
    // Aynalı Kapak: İnce çerçeve + yüksek yansımalı tam boy ayna paneli
    const f = 0.022;
    addBox(g, w, h, thick - 0.004, 0, 0, (thick - 0.004) / 2, mats.door);
    addBox(g, w - 2 * f, h - 2 * f, 0.006, 0, 0, thick - 0.001, mats.mirror);
  } else if (doorStyle === 'glass') {
    const f = 0.042;
    addBox(g, w, f, thick, 0, h / 2 - f / 2, thick / 2, mats.darkMetal);
    addBox(g, w, f, thick, 0, -h / 2 + f / 2, thick / 2, mats.darkMetal);
    addBox(g, f, h - 2 * f, thick, -w / 2 + f / 2, 0, thick / 2, mats.darkMetal);
    addBox(g, f, h - 2 * f, thick, w / 2 - f / 2, 0, thick / 2, mats.darkMetal);
    addBox(g, w - 2 * f, h - 2 * f, 0.006, 0, 0, thick / 2, mats.glass);
  } else {
    addBox(g, w, h, thick, 0, 0, thick / 2, mats.door);

    if (['shaker', 'slim_shaker', 'country', 'havuz', 'cift_cerceve'].includes(prof) && w > 0.14 && h > 0.12) {
      const f = prof === 'slim_shaker' ? 0.022 : 0.048;
      const relief = 0.005;
      addBox(g, w - 0.004, f, relief, 0, h / 2 - f / 2, thick + relief / 2, mats.door);
      addBox(g, w - 0.004, f, relief, 0, -h / 2 + f / 2, thick + relief / 2, mats.door);
      addBox(g, f, h - 2 * f, relief, -w / 2 + f / 2, 0, thick + relief / 2, mats.door);
      addBox(g, f, h - 2 * f, relief, w / 2 - f / 2, 0, thick + relief / 2, mats.door);
    } else if (prof === 'lambri') {
      const count = Math.floor(w / 0.05);
      for (let i = 1; i < count; i++) addBox(g, 0.004, h - 0.01, 0.003, -w / 2 + i * (w / count), 0, thick + 0.001, mats.plinth);
    } else if (prof === 'panjur') {
      const count = Math.floor(h / 0.045);
      for (let i = 1; i < count; i++) addBox(g, w - 0.08, 0.005, 0.004, 0, -h / 2 + i * (h / count), thick + 0.002, mats.plinth);
    }
  }

  // Kulp
  const hType = state.handleType;
  const hz = thick + 0.014;
  const hx = isDrawer ? 0 : (hingeSide === 'left' ? w / 2 - 0.04 : -w / 2 + 0.04);
  const hy = isDrawer ? Math.min(0.03, h / 2 - 0.03) : 0;

  if (hType === 'normal_bar') addBox(g, isDrawer ? Math.min(0.16, w * 0.45) : 0.012, isDrawer ? 0.012 : Math.min(0.18, h * 0.4), 0.014, hx, hy, hz, mats.darkMetal);
  else if (hType === 'knob') {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), mats.metal);
    knob.position.set(hx, hy, hz);
    g.add(knob);
  }
  else if (hType === 'wood_handle') addBox(g, isDrawer ? 0.15 : 0.018, isDrawer ? 0.018 : 0.16, 0.018, hx, hy, hz, mats.woodHandle);
  else if (hType === 'leather') addBox(g, isDrawer ? 0.11 : 0.02, isDrawer ? 0.02 : 0.11, 0.014, hx, hy, hz, mats.leather);
  else if (hType === 'alu_profile' || hType === 'edge_pull') addBox(g, hType === 'alu_profile' ? w : Math.min(w * 0.5, 0.22), 0.014, 0.024, 0, h / 2 - 0.005, thick + 0.004, mats.metal);
  else if (hType === 'recessed') addBox(g, isDrawer ? 0.13 : 0.022, isDrawer ? 0.022 : 0.13, 0.004, hx, hy, thick + 0.002, mats.darkMetal);
  else if (hType === 'bevel_45') addBox(g, w - 0.004, 0.016, 0.006, 0, h / 2 - 0.008, thick + 0.002, mats.bevel);
  else if (hType === 'gola' || hType === 'nirvana') addBox(g, w, 0.022, 0.012, 0, h / 2 + 0.011, 0.006, hType === 'nirvana' ? mats.darkMetal : mats.metal);

  return g;
}

// Ana Kapak Yönlendirici
function addCabinetDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, doorSystem = 'hinged', forceSingleSide = null, targetKey = '') {
  if (!state.showDoors) return;
  if (doorSystem === 'sliding' && !forceSingleSide) {
    addSlidingDoors(parent, w, h, cx, y0, frontZ, doorStyle, targetKey);
  } else {
    addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, forceSingleSide, targetKey);
  }
}

// Menteşeli Kapaklar
function addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, forceSingleSide = null, targetKey = '') {
  const numDoors = forceSingleSide ? 1 : (w > 0.65 ? 2 : 1);
  const dw = w / numDoors - gap, dh = h - gap;
  if (dh <= 0.05 || dw <= 0.05) return;

  const initP = isTargetOpen(targetKey) ? 1 : 0;

  for (let i = 0; i < numDoors; i++) {
    const isLeftHinge = forceSingleSide ? (forceSingleSide === 'left') : (i === 0);
    const pivot = new THREE.Group();
    const hingeX = isLeftHinge ? (cx - w / 2 + gap / 2) : (cx + w / 2 - gap / 2);

    pivot.position.set(hingeX, y0 + h / 2, frontZ);
    const doorMesh = buildDoorMeshGroup(dw, dh, doorStyle, false, isLeftHinge ? 'left' : 'right');
    doorMesh.position.x = isLeftHinge ? (dw / 2) : (-dw / 2);
    pivot.add(doorMesh);
    parent.add(pivot);

    const dir = isLeftHinge ? -1 : 1;
    pivot.rotation.y = dir * initP * (Math.PI * 0.42);
    animatedDoors.push({ pivot, dir, targetKey, progress: initP });
  }
}

// Raylı (Sürgülü) Kapak Sistemi (Geniş kapaklar ve aynalı gardırop dahil)
function addSlidingDoors(parent, w, h, cx, y0, frontZ, doorStyle, targetKey = '') {
  if (h <= 0.08 || w <= 0.24) return;
  const trackH = 0.016;
  const doorH = h - trackH * 2;
  const panelW = w / 2 + 0.015;
  const initP = isTargetOpen(targetKey) ? 1 : 0;

  addBox(parent, w, trackH, 0.044, cx, y0 + trackH / 2, frontZ + 0.02, mats.metal);
  addBox(parent, w, trackH, 0.044, cx, y0 + h - trackH / 2, frontZ + 0.02, mats.metal);

  const leftPanel = buildDoorMeshGroup(panelW, doorH, doorStyle, false, 'right');
  leftPanel.position.set(cx - w / 2 + panelW / 2, y0 + h / 2, frontZ + 0.002);
  parent.add(leftPanel);

  const rightPanel = buildDoorMeshGroup(panelW, doorH, doorStyle, false, 'left');
  const baseX = cx + w / 2 - panelW / 2;
  const slideDist = -(w - panelW - 0.015);
  rightPanel.position.set(baseX + initP * slideDist, y0 + h / 2, frontZ + 0.025);
  parent.add(rightPanel);

  animatedSliders.push({ mesh: rightPanel, baseX, slideDist, targetKey, progress: initP });
}

// Çekmece Bloğu
function addDrawerStack(parent, w, totH, D, cx, y0, backZ, count, T, gap, targetKey = '') {
  if (!count || count <= 0) return;
  const dh = totH / count;
  const boxD = Math.max(0.18, D - 0.06);
  const slideClearance = (DRAWER_SLIDE_SYSTEMS[state.drawerSlide]?.clearanceMm || 26) / 1000;
  const boxW = Math.max(0.14, w - 2 * T - slideClearance);
  const initP = isTargetOpen(targetKey) ? 1 : 0;

  for (let i = 0; i < count; i++) {
    const drGroup = new THREE.Group();
    const cy = y0 + i * dh + dh / 2;
    const baseZ = backZ + D;
    const maxSlide = boxD * 0.65;
    drGroup.position.set(cx, cy, baseZ + initP * maxSlide);

    if (state.showDoors) drGroup.add(buildDoorMeshGroup(w - gap, dh - gap, 'door', true, 'center'));

    const sideH = Math.min(dh - 0.035, 0.14);
    const sideMat = DRAWER_SLIDE_SYSTEMS[state.drawerSlide]?.metalSide ? mats.metal : mats.shelf;
    addBox(drGroup, 0.016, sideH, boxD, -boxW / 2, -dh / 2 + sideH / 2 + 0.012, -boxD / 2, sideMat);
    addBox(drGroup, 0.016, sideH, boxD, boxW / 2, -dh / 2 + sideH / 2 + 0.012, -boxD / 2, sideMat);
    addBox(drGroup, boxW, sideH, 0.016, 0, -dh / 2 + sideH / 2 + 0.012, -boxD, sideMat);
    addBox(drGroup, boxW, 0.01, boxD, 0, -dh / 2 + 0.018, -boxD / 2, mats.carcass);

    parent.add(drGroup);
    animatedDrawers.push({ group: drGroup, baseZ, maxSlide, targetKey, progress: initP });
  }
}

// Baza / Ayak Altı Gizli Çekmece
function addPlinthDrawer(parent, w, plinthH, D, cx, backZ, isLegsMode = false, targetKey = '') {
  const drGroup = new THREE.Group();
  const dh = plinthH - 0.022;
  const dw = isLegsMode ? Math.max(0.18, w - 0.11) : (w - 0.02);
  const boxD = Math.max(0.22, D - 0.12);
  const baseZ = backZ + D - 0.035;
  const maxSlide = boxD * 0.72;
  const initP = isTargetOpen(targetKey) ? 1 : 0;

  drGroup.position.set(cx, plinthH / 2 + 0.005, baseZ + initP * maxSlide);

  if (state.showDoors) {
    addBox(drGroup, dw, dh, 0.018, 0, 0, 0.009, mats.plinth);
    addBox(drGroup, Math.min(0.14, dw * 0.35), 0.008, 0.012, 0, dh / 2 - 0.018, 0.02, mats.metal);
  }

  const boxW = Math.max(0.14, dw - 0.04);
  const sideH = Math.max(0.06, dh - 0.02);
  addBox(drGroup, 0.015, sideH, boxD, -boxW / 2, 0, -boxD / 2, mats.shelf);
  addBox(drGroup, 0.015, sideH, boxD, boxW / 2, 0, -boxD / 2, mats.shelf);
  addBox(drGroup, boxW, sideH, 0.015, 0, 0, -boxD, mats.shelf);
  addBox(drGroup, boxW, 0.01, boxD, 0, -sideH / 2 + 0.005, -boxD / 2, mats.carcass);

  parent.add(drGroup);
  animatedDrawers.push({ group: drGroup, baseZ, maxSlide, targetKey, progress: initP });
}

// Her bölmenin kapağını kendi hedefine doğru bağımsız açıp kapatır
function stepDoorDrawerAnimations() {
  animatedDoors.forEach(d => {
    const tgt = isTargetOpen(d.targetKey) ? 1 : 0;
    if (Math.abs(d.progress - tgt) > 0.002) {
      d.progress += (tgt - d.progress) * 0.13;
      d.pivot.rotation.y = d.dir * d.progress * (Math.PI * 0.42);
    }
  });
  animatedSliders.forEach(s => {
    const tgt = isTargetOpen(s.targetKey) ? 1 : 0;
    if (Math.abs(s.progress - tgt) > 0.002) {
      s.progress += (tgt - s.progress) * 0.13;
      s.mesh.position.x = s.baseX + s.progress * s.slideDist;
    }
  });
  animatedDrawers.forEach(dr => {
    const tgt = isTargetOpen(dr.targetKey) ? 1 : 0;
    if (Math.abs(dr.progress - tgt) > 0.002) {
      dr.progress += (tgt - dr.progress) * 0.13;
      dr.group.position.z = dr.baseZ + dr.progress * dr.maxSlide;
    }
  });
}

// Sahnedeki tüm animasyonlu targetKey listesini döndürür (Tümünü Aç/Kapat için)
function getAllAnimatedTargetKeys() {
  const keys = new Set();
  animatedDoors.forEach(d => { if (d.targetKey) keys.add(d.targetKey); });
  animatedSliders.forEach(s => { if (s.targetKey) keys.add(s.targetKey); });
  animatedDrawers.forEach(dr => { if (dr.targetKey) keys.add(dr.targetKey); });
  return Array.from(keys);
}