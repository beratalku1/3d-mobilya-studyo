// ==================== [BÖLÜM 1: ORTAK RANZA ELEMANLARI] ====================
function buildStaircaseWithDrawers(parent, stairW, maxH, D, leftX, backZ, T, gap, baseKey) {
  const steps = 4;
  const treadT = 0.024;
  const totalStairH = maxH - 0.04;
  const stepH = totalStairH / steps;
  const stepD = D / steps;
  const cx = leftX + stairW / 2;

  // Merdiven arka kapama paneli
  addBox(parent, stairW, totalStairH, 0.014, cx, totalStairH / 2, backZ + 0.007, mats.carcass);

  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * stepH;
    const zStepBack = backZ + (steps - 1 - i) * stepD;
    const zStepFront = backZ + (steps - i) * stepD;
    const bodyH = h - treadT;

    // Basamak yan dikmeleri ve basamak tablası
    addBox(parent, T, bodyH, stepD, leftX + T / 2, bodyH / 2, zStepBack + stepD / 2, mats.carcass);
    addBox(parent, T, bodyH, stepD, leftX + stairW - T / 2, bodyH / 2, zStepBack + stepD / 2, mats.carcass);
    addBox(parent, stairW, treadT, stepD + 0.012, cx, h - treadT / 2, zStepBack + stepD / 2 + 0.006, mats.door);

    // Çekmece: Alt basamak üstünden üst basamak tablası altına tam oturur (boşluk bırakmaz)
    const drY = i * stepH;
    const drH = stepH - treadT;
    const drDepth = Math.min(0.48, (steps - i) * stepD);
    const drBackZ = zStepFront - drDepth;
    addDrawerStack(parent, stairW, drH, drDepth, cx, drY, drBackZ, 1, T, gap, baseKey, false);
  }
}

// Merdiven ile üst yatak arasındaki oval/kemerli girişli bölme paneli
function buildArchedBunkDividerPanel(parent, panelT, h, bedD, xPos, backZ, openY0, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(bedD, 0);
  shape.lineTo(bedD, h);
  shape.lineTo(0, h);
  shape.closePath();

  const z0 = 0.06;
  const openW = Math.min(0.48, bedD - 0.24);
  const z1 = z0 + openW;
  const openY1 = h - 0.06;
  const openH = openY1 - openY0;

  if (openH >= 0.28 && openW >= 0.24) {
    const cx = (z0 + z1) / 2;
    const halfW = openW / 2;
    const rt = Math.min(halfW, openH * 0.48);
    const rb = Math.min(0.08, openH * 0.18);

    const hole = new THREE.Path();
    hole.moveTo(z0, openY0 + rb);
    hole.lineTo(z0, openY1 - rt);
    hole.absellipse(cx, openY1 - rt, halfW, rt, Math.PI, 0, true, 0);
    hole.lineTo(z1, openY0 + rb);
    hole.absarc(z1 - rb, openY0 + rb, rb, 0, -Math.PI / 2, true);
    hole.lineTo(z0 + rb, openY0);
    hole.absarc(z0 + rb, openY0 + rb, rb, -Math.PI / 2, -Math.PI, true);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: panelT, bevelEnabled: false, curveSegments: 24 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = -Math.PI / 2;
  mesh.position.set(xPos + panelT, 0, backZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function buildMattressSet(parent, w, d, cx, baseY, cz, rotatePillow = false) {
  addBox(parent, w, 0.15, d, cx, baseY + 0.075, cz, mats.ceramic);
  if (rotatePillow) {
    addBox(parent, w + 0.01, 0.03, d * 0.58, cx, baseY + 0.155, cz + d * 0.18, mats.door);
    addBox(parent, w * 0.65, 0.09, 0.36, cx, baseY + 0.19, cz - d / 2 + 0.24, mats.ceramicInner);
  } else {
    addBox(parent, w * 0.58, 0.03, d + 0.01, cx + w * 0.18, baseY + 0.155, cz, mats.door);
    addBox(parent, 0.38, 0.09, d * 0.62, cx - w / 2 + 0.25, baseY + 0.19, cz, mats.ceramicInner);
  }
}

function buildSlattedGuardrail(parent, railW, railH, startX, baseY, zPos) {
  const cx = startX + railW / 2;
  addBox(parent, railW, 0.045, 0.024, cx, baseY + railH - 0.022, zPos, mats.carcass);
  addBox(parent, railW, 0.035, 0.024, cx, baseY + 0.018, zPos, mats.carcass);

  const slatCount = Math.max(4, Math.floor(railW / 0.11));
  const step = railW / slatCount;
  for (let i = 0; i <= slatCount; i++) {
    addBox(parent, 0.032, railH, 0.02, startX + i * step, baseY + railH / 2, zPos, mats.carcass);
  }
}

function buildWallBookshelfNiche(parent, w, h, d, cx, y0, backZ, T) {
  addBox(parent, w, T, d, cx, y0 + T / 2, backZ + d / 2, mats.shelf);
  addBox(parent, w, T, d, cx, y0 + h - T / 2, backZ + d / 2, mats.shelf);
  addBox(parent, T, h, d, cx - w / 2 + T / 2, y0 + h / 2, backZ + d / 2, mats.shelf);
  addBox(parent, T, h, d, cx + w / 2 - T / 2, y0 + h / 2, backZ + d / 2, mats.shelf);
  addBox(parent, T, h, d, cx - w / 6, y0 + h / 2, backZ + d / 2, mats.shelf);
  addBox(parent, T, h, d, cx + w / 6, y0 + h / 2, backZ + d / 2, mats.shelf);
}

// ==================== [BÖLÜM 2: ANA RANZA & KARYOLA YÖNLENDİRİCİ (4 MODEL)] ====================
function buildBunkBedSection(parent, sec, idx, w, h, D, cx, backZ, T, gap, baseKey) {
  const panelT = 0.026;
  const bedD = Math.max(0.92, D);
  const frontZ = backZ + bedD;
  const leftEdge = cx - w / 2;

  // --- MODEL 0: TEK KİŞİLİK KARYOLA + ALT UZUN ÇEKMECELER ---
  if (sec.baseType === 'single_bed') {
    const headH = 0.92, footH = 0.46, botDrH = 0.24, bedY = 0.27;
    addBox(parent, panelT, headH, bedD, leftEdge + panelT / 2, headH / 2, backZ + bedD / 2, mats.door);
    addBox(parent, panelT, footH, bedD, leftEdge + w - panelT / 2, footH / 2, backZ + bedD / 2, mats.door);
    addBox(parent, w - panelT, 0.48, 0.02, cx, bedY + 0.24, backZ + 0.015, mats.carcass);
    addBox(parent, w - panelT, 0.11, bedD, cx, bedY + 0.055, backZ + bedD / 2, mats.door);
    buildMattressSet(parent, w - 0.1, bedD - 0.08, cx, bedY + 0.11, backZ + bedD / 2, false);

    const drCount = Math.max(1, Math.min(2, effDrawers(sec) || 2));
    const drW = (w - 2 * panelT - 0.02) / drCount;
    for (let d = 0; d < drCount; d++) {
      const dcx = (leftEdge + panelT + 0.01) + d * drW + drW / 2;
      addDrawerStack(parent, drW - 0.01, botDrH, bedD - 0.04, dcx, 0.01, backZ + 0.02, 1, T, gap, baseKey, false);
    }

    registerHitBox(parent, w, headH, bedD, cx, headH / 2, backZ + bedD / 2, 'main', idx, 'base');
    return;
  }

  // --- MODEL 1: L-TİPİ MERDİVENLİ & MASALI RANZA ---
  if (sec.baseType === 'bunk_l_desk') {
    const stairW = Math.min(0.46, w * 0.2);
    const bodyW = w - stairW;
    const bodyLeft = leftEdge + stairW;
    const bodyCX = bodyLeft + bodyW / 2;
    const topY = Math.min(h - 0.62, 1.44);

    buildStaircaseWithDrawers(parent, stairW, topY, bedD, leftEdge, backZ, T, gap, baseKey);
    buildArchedBunkDividerPanel(parent, panelT, h, bedD, bodyLeft, backZ, topY + 0.16, mats.carcass);
    addBox(parent, panelT, h, bedD, bodyLeft + bodyW - panelT / 2, h / 2, backZ + bedD / 2, mats.carcass);
    addBox(parent, bodyW, h - topY, 0.018, bodyCX, topY + (h - topY) / 2, backZ + 0.01, mats.carcass);

    addBox(parent, bodyW - panelT, 0.16, bedD, bodyCX, topY + 0.08, backZ + bedD / 2, mats.door);
    buildMattressSet(parent, bodyW - 0.1, bedD - 0.08, bodyCX, topY + 0.16, backZ + bedD / 2, false);
    buildSlattedGuardrail(parent, bodyW - 2 * panelT, 0.34, bodyLeft + panelT, topY + 0.16, frontZ - 0.02);
    addBox(parent, bodyW - 0.06, 0.022, 0.22, bodyCX, topY - 0.08, backZ + 0.12, mats.shelf);

    const deskW = bodyW * 0.48;
    const deskCX = bodyLeft + panelT + deskW / 2;
    addBox(parent, deskW, 0.028, bedD * 0.68, deskCX, 0.74, backZ + bedD * 0.34 + 0.02, mats.carcass);
    addBox(parent, panelT, 0.74, bedD * 0.65, bodyLeft + panelT + deskW - panelT / 2, 0.37, backZ + bedD * 0.325 + 0.02, mats.door);
    addBox(parent, deskW - 0.04, 0.18, 0.018, deskCX, 0.83, backZ + 0.02, mats.carcass);

    const lowBedW = Math.min(0.95, bodyW * 0.49);
    const lowBedL = 1.78;
    const lowBedCX = bodyLeft + bodyW - panelT - lowBedW / 2 - 0.02;
    const lowBedCZ = backZ + lowBedL / 2 + 0.02;
    addBox(parent, lowBedW, 0.26, lowBedL, lowBedCX, 0.13, lowBedCZ, mats.carcass);
    addBox(parent, lowBedW, 0.68, 0.03, lowBedCX, 0.34, backZ + 0.035, mats.door);
    addBox(parent, lowBedW, 0.42, 0.03, lowBedCX, 0.21, backZ + lowBedL + 0.02, mats.door);
    buildMattressSet(parent, lowBedW - 0.06, lowBedL - 0.08, lowBedCX, 0.26, lowBedCZ, true);

    registerHitBox(parent, w, h, lowBedL, cx, h / 2, backZ + lowBedL / 2, 'main', idx, 'base');
    return;
  }

  // --- MODEL 2: MERDİVENLİ 2 YATAKLI RANZA + YATAK ARASI KİTAPLIK + UZUN ALT ÇEKMECE ---
  if (sec.baseType === 'bunk_double') {
    const stairW = Math.min(0.46, w * 0.2);
    const bodyW = w - stairW;
    const bodyLeft = leftEdge + stairW;
    const bodyCX = bodyLeft + bodyW / 2;
    const topY = Math.min(h - 0.62, 1.38);

    buildStaircaseWithDrawers(parent, stairW, topY, bedD, leftEdge, backZ, T, gap, baseKey);
    buildArchedBunkDividerPanel(parent, panelT, h, bedD, bodyLeft, backZ, topY + 0.15, mats.door);
    addBox(parent, panelT, h, bedD, bodyLeft + bodyW - panelT / 2, h / 2, backZ + bedD / 2, mats.door);
    addBox(parent, bodyW - panelT, h - 0.04, 0.018, bodyCX, h / 2, backZ + 0.01, mats.carcass);

    addDrawerStack(parent, bodyW - 2 * panelT, 0.24, bedD - 0.04, bodyCX, 0.01, backZ + 0.02, 1, T, gap, baseKey, false);

    const botY = 0.27;
    addBox(parent, bodyW - panelT, 0.11, bedD, bodyCX, botY + 0.055, backZ + bedD / 2, mats.door);
    buildMattressSet(parent, bodyW - 0.1, bedD - 0.08, bodyCX, botY + 0.11, backZ + bedD / 2, false);

    buildWallBookshelfNiche(parent, bodyW - 0.16, 0.30, 0.22, bodyCX, topY - 0.34, backZ + 0.02, T);

    addBox(parent, bodyW - panelT, 0.15, bedD, bodyCX, topY + 0.075, backZ + bedD / 2, mats.door);
    buildMattressSet(parent, bodyW - 0.1, bedD - 0.08, bodyCX, topY + 0.15, backZ + bedD / 2, false);
    buildSlattedGuardrail(parent, bodyW - 2 * panelT, 0.34, bodyLeft + panelT, topY + 0.15, frontZ - 0.02);

    registerHitBox(parent, w, h, bedD, cx, h / 2, backZ + bedD / 2, 'main', idx, 'base');
    return;
  }

  // --- MODEL 3: ÖNDEN MERDİVENLİ MASALI RANZA ---
  const topY = Math.min(h - 0.56, 1.44);
  addBox(parent, panelT, h, bedD, leftEdge + panelT / 2, h / 2, backZ + bedD / 2, mats.carcass);
  addBox(parent, panelT, h, bedD, leftEdge + w - panelT / 2, h / 2, backZ + bedD / 2, mats.carcass);
  addBox(parent, w - panelT, h - 0.04, 0.018, cx, h / 2, backZ + 0.01, mats.carcass);

  addBox(parent, w - panelT, 0.15, bedD, cx, topY + 0.075, backZ + bedD / 2, mats.door);
  buildMattressSet(parent, w - 0.1, bedD - 0.08, cx, topY + 0.15, backZ + bedD / 2, false);
  buildSlattedGuardrail(parent, w - 0.52, 0.34, leftEdge + 0.04, topY + 0.15, frontZ - 0.02);

  const ladX = leftEdge + w - 0.28;
  addBox(parent, 0.036, topY + 0.15, 0.04, ladX - 0.18, (topY + 0.15) / 2, frontZ + 0.02, mats.carcass);
  addBox(parent, 0.036, topY + 0.15, 0.04, ladX + 0.18, (topY + 0.15) / 2, frontZ + 0.02, mats.carcass);
  for (let s = 1; s <= 5; s++) {
    addBox(parent, 0.36, 0.028, 0.045, ladX, s * (topY / 5.4), frontZ + 0.02, mats.shelf);
  }

  addBox(parent, w - 2 * panelT, 0.03, bedD * 0.65, cx, 0.74, backZ + bedD * 0.325 + 0.02, mats.countertop);
  buildWallBookshelfNiche(parent, w - 0.2, 0.28, 0.22, cx, 1.06, backZ + 0.02, T);
  addDrawerStack(parent, Math.min(0.55, w * 0.3), 0.14, bedD * 0.6, leftEdge + 0.34, 0.585, backZ + 0.02, 1, T, gap, baseKey, false);

  registerHitBox(parent, w, h, bedD, cx, h / 2, backZ + bedD / 2, 'main', idx, 'base');
}
