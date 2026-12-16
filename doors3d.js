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
function buildDoorMeshGroup(w, h, doorStyle, isDrawer, handlePos, isUpper = false) {
  const g = new THREE.Group();
  const thick = 0.018;
  const prof = state.doorProfile;
  const hType = state.handleType;

  const isHoriz = isDrawer || handlePos === 'bottom';
  const isTallDoor = !isDrawer && !isUpper && handlePos !== 'bottom' && h > 1.15;
  const bottomEdge = (handlePos === 'bottom') || (isUpper && !isDrawer);
  const isChannelHandle = handlePos !== 'none' && (hType === 'gola' || hType === 'nirvana');

  // Gola & Nirvana kanal kulplar dolap/çekmece ölçüsünün İÇİNDEN pay alır, kapağı dışarı taşırmaz
  let pw = w, ph = h, panelOffX = 0, panelOffY = 0;
  let channelSize = 0;

  if (isChannelHandle) {
    if (isTallDoor) {
      channelSize = Math.min(0.028, w * 0.14);
      pw = Math.max(0.05, w - channelSize);
      panelOffX = handlePos === 'left' ? (-channelSize / 2) : (channelSize / 2);
    } else {
      channelSize = Math.min(0.026, h * 0.22);
      ph = Math.max(0.05, h - channelSize);
      panelOffY = bottomEdge ? (channelSize / 2) : (-channelSize / 2);
    }
  }

  const panelG = new THREE.Group();
  panelG.position.set(panelOffX, panelOffY, 0);
  g.add(panelG);

  if (doorStyle === 'mirror') {
    const f = 0.022;
    addBox(panelG, pw, ph, thick - 0.004, 0, 0, (thick - 0.004) / 2, mats.door);
    addBox(panelG, pw - 2 * f, ph - 2 * f, 0.006, 0, 0, thick - 0.001, mats.mirror);
  } else if (doorStyle === 'glass') {
    const f = 0.042;
    addBox(panelG, pw, f, thick, 0, ph / 2 - f / 2, thick / 2, mats.darkMetal);
    addBox(panelG, pw, f, thick, 0, -ph / 2 + f / 2, thick / 2, mats.darkMetal);
    addBox(panelG, f, ph - 2 * f, thick, -pw / 2 + f / 2, 0, thick / 2, mats.darkMetal);
    addBox(panelG, f, ph - 2 * f, thick, pw / 2 - f / 2, 0, thick / 2, mats.darkMetal);
    addBox(panelG, pw - 2 * f, ph - 2 * f, 0.006, 0, 0, thick / 2, mats.glass);
  } else {
    addBox(panelG, pw, ph, thick, 0, 0, thick / 2, mats.door);

    if (pw > 0.14 && ph > 0.12) {
      const relief = 0.005;

      if (['shaker', 'slim_shaker', 'country', 'havuz'].includes(prof)) {
        const f = prof === 'slim_shaker' ? 0.022 : 0.048;
        addBox(panelG, pw - 0.004, f, relief, 0, ph / 2 - f / 2, thick + relief / 2, mats.door);
        addBox(panelG, pw - 0.004, f, relief, 0, -ph / 2 + f / 2, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, -pw / 2 + f / 2, 0, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, pw / 2 - f / 2, 0, thick + relief / 2, mats.door);
      }
      else if (prof === 'bolmeli_shaker') {
        const f = 0.042;
        addBox(panelG, pw - 0.004, f, relief, 0, ph / 2 - f / 2, thick + relief / 2, mats.door);
        addBox(panelG, pw - 0.004, f, relief, 0, -ph / 2 + f / 2, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, -pw / 2 + f / 2, 0, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, pw / 2 - f / 2, 0, thick + relief / 2, mats.door);
        const rails = ph > 1.3 ? 3 : (ph > 0.7 ? 1 : 0);
        for (let r = 1; r <= rails; r++) {
          addBox(panelG, pw - 2 * f, 0.032, relief, 0, -ph / 2 + (ph / (rails + 1)) * r, thick + relief / 2, mats.door);
        }
      }
      else if (prof === 'cift_cerceve' || prof === 'kademeli_klasik') {
        const f = 0.046;
        addBox(panelG, pw - 0.004, f, relief, 0, ph / 2 - f / 2, thick + relief / 2, mats.door);
        addBox(panelG, pw - 0.004, f, relief, 0, -ph / 2 + f / 2, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, -pw / 2 + f / 2, 0, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, pw / 2 - f / 2, 0, thick + relief / 2, mats.door);
        const f2 = 0.014, ins = f + 0.018;
        if (pw > ins * 2 + 0.05 && ph > ins * 2 + 0.05) {
          addBox(panelG, pw - ins * 2, f2, relief * 0.7, 0, ph / 2 - ins, thick + relief * 0.35, mats.door);
          addBox(panelG, pw - ins * 2, f2, relief * 0.7, 0, -ph / 2 + ins, thick + relief * 0.35, mats.door);
          addBox(panelG, f2, ph - ins * 2, relief * 0.7, -pw / 2 + ins, 0, thick + relief * 0.35, mats.door);
          addBox(panelG, f2, ph - ins * 2, relief * 0.7, pw / 2 - ins, 0, thick + relief * 0.35, mats.door);
        }
        if (prof === 'kademeli_klasik' && ph > 1.2) {
          addBox(panelG, pw - 2 * f, 0.044, relief, 0, -ph * 0.12, thick + relief / 2, mats.door);
        }
      }
      else if (prof === 'oluklu') {
        const count = Math.max(4, Math.floor(pw / 0.022));
        for (let i = 1; i < count; i++) {
          addBox(panelG, 0.004, ph - 0.012, 0.003, -pw / 2 + i * (pw / count), 0, thick + 0.0015, mats.plinth);
        }
      }
      else if (prof === 'yari_oluklu' || prof === 'kemerli_oluklu') {
        const splitY = -ph * 0.14;
        const botH = (splitY - (-ph / 2));
        const f = 0.024;
        addBox(panelG, pw - 0.006, 0.022, relief, 0, splitY, thick + relief / 2, mats.door);
        const count = Math.max(4, Math.floor(pw / 0.024));
        for (let i = 1; i < count; i++) {
          addBox(panelG, 0.004, Math.max(0.04, botH - 0.02), 0.003, -pw / 2 + i * (pw / count), -ph / 2 + botH / 2, thick + 0.0015, mats.plinth);
        }
        const topH = ph / 2 - splitY;
        addBox(panelG, f, topH, relief, -pw / 2 + f / 2, splitY + topH / 2, thick + relief / 2, mats.door);
        addBox(panelG, f, topH, relief, pw / 2 - f / 2, splitY + topH / 2, thick + relief / 2, mats.door);
        addBox(panelG, pw - 0.004, f, relief, 0, ph / 2 - f / 2, thick + relief / 2, mats.door);
        if (prof === 'kemerli_oluklu' && pw > 0.24 && topH > 0.24) {
          const r = Math.min((pw - 2 * f) / 2, topH * 0.35);
          const arch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 8, 20, Math.PI), mats.door);
          arch.position.set(0, ph / 2 - f - r, thick + 0.003);
          panelG.add(arch);
        }
      }
      else if (prof === 'lambri') {
        const count = Math.floor(pw / 0.05);
        for (let i = 1; i < count; i++) addBox(panelG, 0.004, ph - 0.01, 0.003, -pw / 2 + i * (pw / count), 0, thick + 0.001, mats.plinth);
      }
      else if (prof === 'panjur') {
        const f = 0.036;
        addBox(panelG, pw - 0.004, f, relief, 0, ph / 2 - f / 2, thick + relief / 2, mats.door);
        addBox(panelG, pw - 0.004, f, relief, 0, -ph / 2 + f / 2, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, -pw / 2 + f / 2, 0, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, pw / 2 - f / 2, 0, thick + relief / 2, mats.door);
        const count = Math.floor((ph - 2 * f) / 0.034);
        for (let i = 1; i < count; i++) addBox(panelG, pw - 2 * f - 0.01, 0.005, 0.004, 0, -ph / 2 + f + i * ((ph - 2 * f) / count), thick + 0.002, mats.plinth);
      }
      else if (prof === 'geometrik') {
        const f = 0.03;
        addBox(panelG, pw - 0.004, f, relief, 0, ph / 2 - f / 2, thick + relief / 2, mats.door);
        addBox(panelG, pw - 0.004, f, relief, 0, -ph / 2 + f / 2, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, -pw / 2 + f / 2, 0, thick + relief / 2, mats.door);
        addBox(panelG, f, ph - 2 * f, relief, pw / 2 - f / 2, 0, thick + relief / 2, mats.door);
        const rows = Math.max(2, Math.round(ph / 0.45));
        const cellH = (ph - 2 * f) / rows;
        for (let r = 0; r < rows; r++) {
          const cy = -ph / 2 + f + (r + 0.5) * cellH;
          if (r > 0) addBox(panelG, pw - 2 * f, 0.016, relief, 0, -ph / 2 + f + r * cellH, thick + relief / 2, mats.door);
          const diagLen = Math.hypot(pw - 2 * f - 0.02, cellH - 0.02) * 0.78;
          const b1 = new THREE.Mesh(unitBoxGeo, mats.door);
          b1.scale.set(diagLen, 0.016, relief); b1.position.set(0, cy, thick + relief / 2); b1.rotation.z = Math.atan2(cellH, pw - 2 * f);
          const b2 = new THREE.Mesh(unitBoxGeo, mats.door);
          b2.scale.set(diagLen, 0.016, relief); b2.position.set(0, cy, thick + relief / 2); b2.rotation.z = -Math.atan2(cellH, pw - 2 * f);
          panelG.add(b1, b2);
        }
      }
    }
  }

  if (handlePos === 'none') return g;

  const hz = thick + 0.014;
  const openSideX = handlePos === 'left' ? (w / 2 - 0.007) : (-w / 2 + 0.007);
  const hx = isHoriz ? 0 : (handlePos === 'left' ? w / 2 - 0.04 : -w / 2 + 0.04);
  const hy = isDrawer ? Math.min(0.03, h / 2 - 0.03) : (handlePos === 'bottom' ? (-h / 2 + 0.04) : 0);

  if (hType === 'normal_bar') {
    addBox(g, isHoriz ? Math.min(0.16, w * 0.45) : 0.012, isHoriz ? 0.012 : Math.min(0.18, h * 0.4), 0.014, hx, hy, hz, mats.darkMetal);
  }
  else if (hType === 'long_bar') {
    const len = isHoriz ? Math.min(0.42, w * 0.65) : Math.min(0.85, h * 0.48);
    addBox(g, isHoriz ? len : 0.014, isHoriz ? 0.014 : len, 0.016, hx, hy, hz, mats.darkMetal);
  }
  else if (hType === 'knob') {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), mats.metal);
    knob.position.set(hx, hy, hz);
    g.add(knob);
  }
  else if (hType === 'wood_handle') {
    addBox(g, isHoriz ? 0.15 : 0.018, isHoriz ? 0.018 : (isTallDoor ? 0.45 : 0.16), 0.018, hx, hy, hz, mats.woodHandle);
  }
  else if (hType === 'leather') {
    addBox(g, isHoriz ? 0.11 : 0.02, isHoriz ? 0.02 : 0.11, 0.014, hx, hy, hz, mats.leather);
  }
  else if (hType === 'center_recessed') {
    if (isTallDoor) {
      const slotH = Math.min(0.45, h * 0.28);
      addBox(g, 0.024, slotH, 0.005, openSideX - (handlePos === 'left' ? 0.01 : -0.01), 0, thick + 0.002, mats.darkMetal);
    } else {
      const edgeY = bottomEdge ? (-h / 2 + 0.016) : (h / 2 - 0.016);
      addBox(g, Math.min(0.18, w * 0.4), 0.022, 0.005, 0, edgeY, thick + 0.002, mats.darkMetal);
    }
  }
  else if (hType === 'alu_profile' || hType === 'edge_pull') {
    if (isTallDoor) {
      const len = hType === 'alu_profile' ? h : Math.min(h * 0.28, 0.34);
      addBox(g, 0.014, len, 0.024, openSideX, 0, thick + 0.004, mats.metal);
    } else {
      const edgeY = bottomEdge ? (-h / 2 + 0.007) : (h / 2 - 0.007);
      addBox(g, hType === 'alu_profile' ? w : Math.min(w * 0.5, 0.22), 0.014, 0.024, 0, edgeY, thick + 0.004, mats.metal);
    }
  }
  else if (hType === 'recessed') {
    addBox(g, isHoriz ? 0.13 : 0.022, isHoriz ? 0.022 : 0.16, 0.004, hx, hy, thick + 0.002, mats.darkMetal);
  }
  else if (hType === 'bevel_45') {
    if (isTallDoor) {
      addBox(g, 0.016, h - 0.004, 0.006, openSideX, 0, thick + 0.002, mats.bevel);
    } else {
      const bevelY = bottomEdge ? (-h / 2 + 0.008) : (h / 2 - 0.008);
      addBox(g, w - 0.004, 0.016, 0.006, 0, bevelY, thick + 0.002, mats.bevel);
    }
  }
  else if (isChannelHandle) {
    const chanMat = hType === 'nirvana' ? mats.darkMetal : mats.metal;
    if (isTallDoor) {
      const gx = handlePos === 'left' ? (w / 2 - channelSize / 2) : (-w / 2 + channelSize / 2);
      const lipX = handlePos === 'left' ? (w / 2 - channelSize + 0.002) : (-w / 2 + channelSize - 0.002);
      addBox(g, channelSize, h, 0.010, gx, 0, 0.005, chanMat);
      addBox(g, 0.004, h, thick - 0.002, lipX, 0, (thick - 0.002) / 2, chanMat);
    } else {
      const gy = bottomEdge ? (-h / 2 + channelSize / 2) : (h / 2 - channelSize / 2);
      const lipY = bottomEdge ? (-h / 2 + channelSize - 0.002) : (h / 2 - channelSize + 0.002);
      addBox(g, w, channelSize, 0.010, 0, gy, 0.005, chanMat);
      addBox(g, w, 0.004, thick - 0.002, 0, lipY, (thick - 0.002) / 2, chanMat);
    }
  }

  return g;
}

// ==================== [BÖLÜM 3: ANA KAPAK YÖNLENDİRİCİ & TÜM DOLAP RAYLI] ====================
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
