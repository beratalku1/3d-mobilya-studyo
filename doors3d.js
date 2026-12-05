// ==================== [BÖLÜM 1: ANİMASYON LİSTELERİ] ====================
let animatedDoors = [];
let animatedLiftSingle = [];
let animatedLiftBifold = [];
let animatedSliders = [];
let animatedDrawers = [];

function resetDoorDrawerLists() {
  animatedDoors = [];
  animatedLiftSingle = [];
  animatedLiftBifold = [];
  animatedSliders = [];
  animatedDrawers = [];
}

// ==================== [BÖLÜM 2: 3D KAPAK & KULP OLUŞTURUCU] ====================
// doorStyle: 'door' | 'glass' | 'mirror'
// handlePos: 'left' | 'right' | 'center' | 'bottom' | 'none'
function buildDoorMeshGroup(w, h, doorStyle, isDrawer, handlePos, isUpper = false) {
  const g = new THREE.Group();
  const thick = 0.018;
  const prof = state.doorProfile;

  if (doorStyle === 'mirror') {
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

  if (handlePos === 'none') return g;

  const hType = state.handleType;
  const hz = thick + 0.014;
  const isHoriz = isDrawer || handlePos === 'bottom';
  const bottomEdge = (handlePos === 'bottom') || (isUpper && !isDrawer);
  const hx = isHoriz ? 0 : (handlePos === 'left' ? w / 2 - 0.04 : -w / 2 + 0.04);
  const hy = isDrawer ? Math.min(0.03, h / 2 - 0.03) : (handlePos === 'bottom' ? (-h / 2 + 0.04) : 0);

  if (hType === 'normal_bar') addBox(g, isHoriz ? Math.min(0.16, w * 0.45) : 0.012, isHoriz ? 0.012 : Math.min(0.18, h * 0.4), 0.014, hx, hy, hz, mats.darkMetal);
  else if (hType === 'knob') {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), mats.metal);
    knob.position.set(hx, hy, hz);
    g.add(knob);
  }
  else if (hType === 'wood_handle') addBox(g, isHoriz ? 0.15 : 0.018, isHoriz ? 0.018 : 0.16, 0.018, hx, hy, hz, mats.woodHandle);
  else if (hType === 'leather') addBox(g, isHoriz ? 0.11 : 0.02, isHoriz ? 0.02 : 0.11, 0.014, hx, hy, hz, mats.leather);
  else if (hType === 'alu_profile' || hType === 'edge_pull') {
    const edgeY = bottomEdge ? (-h / 2 + 0.005) : (h / 2 - 0.005);
    addBox(g, hType === 'alu_profile' ? w : Math.min(w * 0.5, 0.22), 0.014, 0.024, 0, edgeY, thick + 0.004, mats.metal);
  }
  else if (hType === 'recessed') addBox(g, isHoriz ? 0.13 : 0.022, isHoriz ? 0.022 : 0.13, 0.004, hx, hy, thick + 0.002, mats.darkMetal);
  else if (hType === 'bevel_45') {
    const bevelY = bottomEdge ? (-h / 2 + 0.008) : (h / 2 - 0.008);
    addBox(g, w - 0.004, 0.016, 0.006, 0, bevelY, thick + 0.002, mats.bevel);
  }
  else if (hType === 'gola' || hType === 'nirvana') {
    const golaY = bottomEdge ? (-h / 2 - 0.011) : (h / 2 + 0.011);
    addBox(g, w, 0.022, 0.012, 0, golaY, 0.006, hType === 'nirvana' ? mats.darkMetal : mats.metal);
  }

  return g;
}

// ==================== [BÖLÜM 3: ANA KAPAK YÖNLENDİRİCİ (6 SİSTEM) & TÜM DOLAP RAYLI] ====================
function addCabinetDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, doorSystem = 'hinged', forceSingleSide = null, targetKey = '') {
  if (!state.showDoors) return;

  if (forceSingleSide) {
    addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, forceSingleSide, targetKey, 1);
    return;
  }

  if (doorSystem === 'sliding') addSlidingDoors(parent, w, h, cx, y0, frontZ, doorStyle, targetKey);
  else if (doorSystem === 'lift-single') addLiftSingleDoor(parent, w, h, cx, y0, frontZ, doorStyle, gap, targetKey);
  else if (doorSystem === 'lift-bifold') addLiftBifoldDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, targetKey);
  else if (doorSystem === 'hinged-left') addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, 'left', targetKey, 1);
  else if (doorSystem === 'hinged-right') addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, 'right', targetKey, 1);
  else if (doorSystem === 'hinged-double') addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, null, targetKey, 2);
  else addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, null, targetKey, w > 0.65 ? 2 : 1);
}

// Tüm Dolap Boyunca 2 veya 3 Geniş Kayar Kapı
function addGlobalSlidingDoors(parent, totalW, h, y0, frontZ, doorCount, mirrorMode) {
  if (!state.showDoors || doorCount < 2 || totalW < 0.8) return;

  const trackH = 0.022, doorH = h - trackH * 2, overlap = 0.024;
  const panelW = (totalW + overlap * (doorCount - 1)) / doorCount;
  const stepX = panelW - overlap;
  const startX = -totalW / 2 + panelW / 2;

  addBox(parent, totalW, trackH, 0.058, 0, y0 + trackH / 2, frontZ + 0.029, mats.metal);
  addBox(parent, totalW, trackH, 0.058, 0, y0 + h - trackH / 2, frontZ + 0.029, mats.metal);

  for (let i = 0; i < doorCount; i++) {
    const isFrontTrack = (i % 2 === 0);
    const zPos = frontZ + (isFrontTrack ? 0.034 : 0.008);
    const baseX = startX + i * stepX;

    let style = 'door';
    if (mirrorMode === 'all') style = 'mirror';
    else if (mirrorMode === 'center' && i === Math.floor(doorCount / 2)) style = 'mirror';

    const targetKey = `global-slide-${i}`;
    const initP = isTargetOpen(targetKey) ? 1 : 0;

    let slideDist = 0;
    if (i === 0) slideDist = stepX * 0.94;
    else if (doorCount === 3 && i === 2) slideDist = -stepX * 0.94;

    const handleSide = (i === doorCount - 1) ? 'left' : 'right';
    const panel = buildDoorMeshGroup(panelW, doorH, style, false, handleSide, false);
    panel.position.set(baseX + initP * slideDist, y0 + h / 2, zPos);
    parent.add(panel);

    if (Math.abs(slideDist) > 0.01) {
      animatedSliders.push({ mesh: panel, baseX, slideDist, targetKey, progress: initP });
    }
  }
}

function addHingedDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, singleSide = null, targetKey = '', numDoors = 1) {
  const dw = w / numDoors - gap, dh = h - gap;
  if (dh <= 0.05 || dw <= 0.04) return;
  const initP = isTargetOpen(targetKey) ? 1 : 0;
  const isUpper = targetKey.endsWith('-upper') || y0 > 1.25;

  for (let i = 0; i < numDoors; i++) {
    const isLeftHinge = numDoors === 1 ? (singleSide !== 'right') : (i === 0);
    const pivot = new THREE.Group();
    const hingeX = isLeftHinge ? (cx - w / 2 + gap / 2) : (cx + w / 2 - gap / 2);

    pivot.position.set(hingeX, y0 + h / 2, frontZ);
    const doorMesh = buildDoorMeshGroup(dw, dh, doorStyle, false, isLeftHinge ? 'left' : 'right', isUpper);
    doorMesh.position.x = isLeftHinge ? (dw / 2) : (-dw / 2);
    pivot.add(doorMesh);
    parent.add(pivot);

    const dir = isLeftHinge ? -1 : 1;
    pivot.rotation.y = dir * initP * (Math.PI * 0.42);
    animatedDoors.push({ pivot, dir, targetKey, progress: initP });
  }
}

function addLiftSingleDoor(parent, w, h, cx, y0, frontZ, doorStyle, gap, targetKey = '') {
  const dw = w - gap, dh = h - gap;
  if (dh <= 0.06 || dw <= 0.06) return;
  const initP = isTargetOpen(targetKey) ? 1 : 0;

  const pivot = new THREE.Group();
  pivot.position.set(cx, y0 + h - gap / 2, frontZ);
  const doorMesh = buildDoorMeshGroup(dw, dh, doorStyle, false, 'bottom', true);
  doorMesh.position.y = -dh / 2;
  pivot.add(doorMesh);
  parent.add(pivot);

  pivot.rotation.x = -initP * (Math.PI * 0.46);
  animatedLiftSingle.push({ pivot, targetKey, progress: initP });
}

function addLiftBifoldDoors(parent, w, h, cx, y0, frontZ, doorStyle, gap, targetKey = '') {
  const dw = w - gap, ph = (h - gap * 2) / 2;
  if (ph <= 0.06 || dw <= 0.06) return;
  const initP = isTargetOpen(targetKey) ? 1 : 0;

  const topPivot = new THREE.Group();
  topPivot.position.set(cx, y0 + h - gap / 2, frontZ);
  const topDoor = buildDoorMeshGroup(dw, ph, doorStyle, false, 'none', true);
  topDoor.position.y = -ph / 2;
  topPivot.add(topDoor);

  const midPivot = new THREE.Group();
  midPivot.position.set(0, -ph - gap, 0);
  const botDoor = buildDoorMeshGroup(dw, ph, doorStyle, false, 'bottom', true);
  botDoor.position.y = -ph / 2;
  midPivot.add(botDoor);

  topPivot.add(midPivot);
  parent.add(topPivot);

  topPivot.rotation.x = -initP * (Math.PI * 0.36);
  midPivot.rotation.x = initP * (Math.PI * 0.58);
  animatedLiftBifold.push({ topPivot, midPivot, targetKey, progress: initP });
}

function addSlidingDoors(parent, w, h, cx, y0, frontZ, doorStyle, targetKey = '') {
  if (h <= 0.08 || w <= 0.24) return;
  const trackH = 0.016, doorH = h - trackH * 2, panelW = w / 2 + 0.015;
  const initP = isTargetOpen(targetKey) ? 1 : 0;
  const isUpper = targetKey.endsWith('-upper') || y0 > 1.25;

  addBox(parent, w, trackH, 0.044, cx, y0 + trackH / 2, frontZ + 0.02, mats.metal);
  addBox(parent, w, trackH, 0.044, cx, y0 + h - trackH / 2, frontZ + 0.02, mats.metal);

  const leftPanel = buildDoorMeshGroup(panelW, doorH, doorStyle, false, 'right', isUpper);
  leftPanel.position.set(cx - w / 2 + panelW / 2, y0 + h / 2, frontZ + 0.002);
  parent.add(leftPanel);

  const rightPanel = buildDoorMeshGroup(panelW, doorH, doorStyle, false, 'left', isUpper);
  const baseX = cx + w / 2 - panelW / 2;
  const slideDist = -(w - panelW - 0.015);
  rightPanel.position.set(baseX + initP * slideDist, y0 + h / 2, frontZ + 0.025);
  parent.add(rightPanel);

  animatedSliders.push({ mesh: rightPanel, baseX, slideDist, targetKey, progress: initP });
}

// ==================== [BÖLÜM 4: ÇEKMECELER & ANİMASYON DÖNGÜSÜ] ====================
function addDrawerStack(parent, w, totH, D, cx, y0, backZ, count, T, gap, targetKey = '', recessed = false) {
  if (!count || count <= 0) return;
  const dh = totH / count;
  const recessOffset = recessed ? 0.068 : 0;
  const frontW = recessed ? (w - 2 * T - 0.018) : (w - gap);
  const boxD = Math.max(0.16, D - 0.06 - recessOffset);
  const slideClearance = (DRAWER_SLIDE_SYSTEMS[state.drawerSlide]?.clearanceMm || 26) / 1000;
  const boxW = Math.max(0.14, w - 2 * T - slideClearance);
  const initP = isTargetOpen(targetKey) ? 1 : 0;

  for (let i = 0; i < count; i++) {
    const drGroup = new THREE.Group();
    const cy = y0 + i * dh + dh / 2;
    const baseZ = backZ + D - recessOffset;
    const maxSlide = boxD * (recessed ? 0.55 : 0.65);
    drGroup.position.set(cx, cy, baseZ + initP * maxSlide);

    if (state.showDoors || recessed) {
      drGroup.add(buildDoorMeshGroup(frontW, dh - gap, 'door', true, recessed ? 'none' : 'center', false));
    }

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

function stepDoorDrawerAnimations() {
  animatedDoors.forEach(d => {
    const tgt = isTargetOpen(d.targetKey) ? 1 : 0;
    if (Math.abs(d.progress - tgt) > 0.002) {
      d.progress += (tgt - d.progress) * 0.13;
      d.pivot.rotation.y = d.dir * d.progress * (Math.PI * 0.42);
    }
  });
  animatedLiftSingle.forEach(l => {
    const tgt = isTargetOpen(l.targetKey) ? 1 : 0;
    if (Math.abs(l.progress - tgt) > 0.002) {
      l.progress += (tgt - l.progress) * 0.13;
      l.pivot.rotation.x = -l.progress * (Math.PI * 0.46);
    }
  });
  animatedLiftBifold.forEach(b => {
    const tgt = isTargetOpen(b.targetKey) ? 1 : 0;
    if (Math.abs(b.progress - tgt) > 0.002) {
      b.progress += (tgt - b.progress) * 0.13;
      b.topPivot.rotation.x = -b.progress * (Math.PI * 0.36);
      b.midPivot.rotation.x = b.progress * (Math.PI * 0.58);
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

function getAllAnimatedTargetKeys() {
  const keys = new Set();
  animatedDoors.forEach(d => { if (d.targetKey) keys.add(d.targetKey); });
  animatedLiftSingle.forEach(l => { if (l.targetKey) keys.add(l.targetKey); });
  animatedLiftBifold.forEach(b => { if (b.targetKey) keys.add(b.targetKey); });
  animatedSliders.forEach(s => { if (s.targetKey) keys.add(s.targetKey); });
  animatedDrawers.forEach(dr => { if (dr.targetKey) keys.add(dr.targetKey); });
  return Array.from(keys);
}
