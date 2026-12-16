// ==================== [3D MODEL -> MİLİMETRİK KESİM LİSTESİ & HIRDAVAT MOTORU] ====================
function generateCutListFromState(st, customOpts = {}) {
  const opts = {
    backType: '3mm_cakma',       // '3mm_cakma' | '8mm_kanal'
    doorThickMm: 18,             // Kapak kalınlığı (mm)
    doorBumperMm: 2,             // Kapak - gövde tampon/menteşe boşluğu (mm)
    doorGapMm: 4,                // Kapak toplam boşluk (üst 2 + alt 2, yan toplam 4 mm)
    shelfWidthGapMm: 2,          // Hareketli raf en boşluğu (mm)
    shelfDepthGapMm: 17,         // Hareketli raf derinlik çekme payı (mm)
    deductBandMm: 0,             // Ön frezesiz bantlama için kapak bant payı (0 | 1 | 2 mm)
    ...customOpts
  };

  const parts = [];
  const T = WORKSHOP_RULES.mdfThickness || 18;
  const gap = opts.doorGapMm;
  const is3mmBack = opts.backType === '3mm_cakma';
  const backDepthDed = is3mmBack ? 3 : 0;
  const doorFrontDed = opts.doorThickMm + opts.doorBumperMm; // Varsayılan 20 mm (18 + 2)

  const slideInfo = DRAWER_SLIDE_SYSTEMS[st.drawerSlide] || DRAWER_SLIDE_SYSTEMS.teleskopik_tam;
  const slideClearance = slideInfo.clearanceMm || 26;
  const isMetalDrawerSide = !!slideInfo.metalSide;

  const doorMatName = DOOR_MATERIALS[st.doorMaterial]?.name || 'Kapak';
  const colorName = SURFACE_TEXTURES[st.textureKey]?.name || '';
  const doorLabel = `${doorMatName} (${colorName})`;
  const carcassLabel = '18mm Gövde (MDFlam)';
  const backLabel = is3mmBack ? '3mm Arkalık (HDF/MDF)' : '8mm Arkalık (Kanallı)';
  const isPaintedDoor = ['lake', 'membran', 'masif_kaplama'].includes(st.doorMaterial);
  const doorBandDedTotal = (!isPaintedDoor && opts.deductBandMm > 0) ? (opts.deductBandMm * 2) : 0;

  let totalHinges = 0, totalSlides = 0, totalHandles = 0, totalRods = 0;

  function addPart(name, material, lenMm, widMm, qty, bandLen, bandWid, note = '') {
    const L = Math.round(lenMm), W = Math.round(widMm);
    if (L < 30 || W < 30 || qty <= 0) return;
    parts.push({ name, material, lenMm: L, widMm: W, qty, bandLen, bandWid, note });
  }

  function addBackPanel(prefix, outerW, outerH) {
    if (is3mmBack) {
      // 3mm çakma arkalık: her kenardan 2mm içeride (toplam -4mm)
      addPart(`${prefix} Arkalık`, backLabel, outerH - 4, outerW - 4, 1, 0, 0, '3mm çakma (-4mm)');
    } else {
      // 8mm kanallı arkalık: iç ölçü + her iki kenarda 7mm kanal payı (+14mm)
      addPart(`${prefix} Arkalık`, backLabel, (outerH - 2 * T) + 14, (outerW - 2 * T) + 14, 1, 0, 0, '8mm kanallı (+7mm)');
    }
  }

  function calcCarcassDepth(nominalDMm, hasFrontDoorOrDrawer, isSliding = false) {
    let frontDed = 0;
    if (isSliding) frontDed = 60;
    else if (hasFrontDoorOrDrawer) frontDed = doorFrontDed;
    return Math.max(150, nominalDMm - frontDed - backDepthDed);
  }

  function getPlinthMm() {
    if (st.mountType === 'plinth') return st.plinthDrawers ? 140 : 90;
    if (st.mountType === 'legs') return st.plinthDrawers ? 150 : 120;
    return 220;
  }

  function calcMainWidthsCm() {
    let fixedTotal = 0, flexCount = 0;
    (st.sectionsData || []).forEach(s => {
      const w = s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm;
      if (w) fixedTotal += w; else flexCount++;
    });
    const remaining = Math.max(flexCount * 35, (st.width || 240) - fixedTotal);
    const flexW = flexCount > 0 ? Math.round(remaining / flexCount) : 50;
    return (st.sectionsData || []).map(s => s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm || flexW);
  }

  function calcReturnWidthsCm(side) {
    const arr = side === 'left' ? (st.returnSectionsLeft || []) : (st.returnSectionsRight || []);
    if (!arr.length) return [];
    const baseD = st.category === 'bunk' ? Math.max(92, st.depth || 60) : (st.depth || 60);
    const span = baseD + 30;
    const targetNet = Math.max(45, (side === 'left' ? (st.returnWidthLeft || 160) : (st.returnWidthRight || 160)) - span);
    let fixedTotal = 0, flexCount = 0;
    arr.forEach(s => {
      const w = s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm;
      if (w) fixedTotal += w; else flexCount++;
    });
    const remaining = Math.max(flexCount * 45, targetNet - fixedTotal);
    const flexW = flexCount > 0 ? Math.round(remaining / flexCount) : 55;
    return arr.map(s => s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm || flexW);
  }

  function addDrawerParts(prefix, modW, totH, carcassD, count, isRecessed) {
    if (!count || count <= 0) return;
    const dh = totH / count;
    const recess = isRecessed ? 68 : 0;
    const frontW = isRecessed ? (modW - 2 * T - 18) : (modW - gap - doorBandDedTotal);
    const frontH = dh - gap - (isRecessed ? 0 : doorBandDedTotal);
    const boxD = Math.max(180, carcassD - 45 - recess);
    const boxW = Math.max(140, modW - 2 * T - slideClearance);
    const sideH = Math.min(dh - 35, 140);
    const bandNote = doorBandDedTotal > 0 && !isRecessed ? `-${doorBandDedTotal}mm bant` : '';

    addPart(`${prefix} Çekmece Klapası`, doorLabel, frontH, frontW, count, isPaintedDoor ? 0 : 2, isPaintedDoor ? 0 : 2, isRecessed ? 'Kapak içi gizli' : bandNote);

    if (isMetalDrawerSide) {
      addPart(`${prefix} Tandembox Arka`, carcassLabel, boxW, sideH, count, 1, 0, 'Metal yanaklı');
      addPart(`${prefix} Tandembox Taban`, carcassLabel, boxD - 10, boxW, count, 0, 0, '18mm taban');
    } else {
      addPart(`${prefix} Çekmece Yanı`, carcassLabel, boxD, sideH, count * 2, 1, 0);
      addPart(`${prefix} Çekmece Ön/Arka`, carcassLabel, boxW - 2 * T, sideH, count * 2, 1, 0);
      addPart(`${prefix} Çekmece Tabanı`, '8mm Çekmece Tabanı', boxD - 10, boxW - 10, count, 0, 0);
    }

    totalSlides += count;
    if (!isRecessed) totalHandles += count;
  }

  function addPlinthDrawerParts(prefix, modW, plinthMm, carcassD) {
    const dh = plinthMm - 22;
    const dw = st.mountType === 'legs' ? Math.max(180, modW - 110) : (modW - 20);
    const boxD = Math.max(220, carcassD - 100);
    const boxW = Math.max(140, dw - 40);
    const sideH = Math.max(60, dh - 20);

    addPart(`${prefix} Baza Çekmece Önü`, carcassLabel, dh, dw, 1, 2, 2, 'Gizli baza çekmecesi');
    addPart(`${prefix} Baza Çekmece Yanı`, carcassLabel, boxD, sideH, 2, 1, 0);
    addPart(`${prefix} Baza Çekmece Arka`, carcassLabel, boxW, sideH, 1, 1, 0);
    addPart(`${prefix} Baza Çekmece Tabanı`, backLabel, boxD, boxW, 1, 0, 0);
    totalSlides += 1; totalHandles += 1;
  }

  function addDoorParts(prefix, w, h, doorMode, doorSystem) {
    if (doorMode === 'open') return;
    const matName = doorMode === 'mirror' ? `Aynalı Kapak (${doorLabel})` : (doorMode === 'glass' ? 'Alüminyum Cam Kapak' : doorLabel);
    const sys = doorSystem || 'hinged';
    const bLen = isPaintedDoor || doorMode === 'glass' ? 0 : 2;
    const bWid = isPaintedDoor || doorMode === 'glass' ? 0 : 2;
    const bandNote = doorBandDedTotal > 0 && doorMode !== 'glass' ? ` • -${doorBandDedTotal}mm bant` : '';

    if (sys === 'sliding') {
      addPart(`${prefix} Sürgülü Kapak`, matName, h - 32 - doorBandDedTotal, w / 2 + 15 - doorBandDedTotal, 2, bLen, bWid, `Modül içi raylı${bandNote}`);
      totalHandles += 2; return;
    }
    if (sys === 'lift-single') {
      addPart(`${prefix} Üste Açılan Kapak`, matName, h - gap - doorBandDedTotal, w - gap - doorBandDedTotal, 1, bLen, bWid, `Gazlı pistonlu${bandNote}`);
      totalHinges += 2; totalHandles += 1; return;
    }
    if (sys === 'lift-bifold') {
      addPart(`${prefix} Katlanır Üst Kapak`, matName, (h - gap * 2) / 2 - doorBandDedTotal, w - gap - doorBandDedTotal, 2, bLen, bWid, `Aventos katlanır${bandNote}`);
      totalHinges += 4; totalHandles += 1; return;
    }

    const isDouble = (sys === 'hinged-double') || (sys === 'hinged' && w > 650);
    const count = isDouble ? 2 : 1;
    const dw = w / count - gap - (doorMode === 'glass' ? 0 : doorBandDedTotal);
    const dh = h - gap - (doorMode === 'glass' ? 0 : doorBandDedTotal);
    const hingesPerDoor = dh > 1800 ? 4 : (dh > 1100 ? 3 : 2);
    const dirNote = isDouble ? 'Çift kanat' : (sys === 'hinged-right' ? 'Sağ menteşe' : 'Sol menteşe');

    addPart(`${prefix} Kapak`, matName, dh, dw, count, bLen, bWid, `${dirNote}${bandNote}`);
    totalHinges += count * hingesPerDoor; totalHandles += count;
  }

  function addShelvesAndDividers(prefix, innerW, zoneH, carcassD, shelvesCount, vDivCount, vDivZone) {
    // 8mm kanallı arkalıkta kanal içeriden geldiği için raf ek 12mm daha geri çekilir
    const grooveInset = is3mmBack ? 0 : 12;
    const shelfD = Math.max(120, carcassD - opts.shelfDepthGapMm - grooveInset);
    const wGap = opts.shelfWidthGapMm;

    if (vDivCount > 0 && (vDivZone === 'all' || shelvesCount <= 0)) {
      addPart(`${prefix} İç Dikey Dikme`, carcassLabel, zoneH - 2 * T, shelfD, vDivCount, 1, 0, 'Tüm boy');
      if (shelvesCount > 0) {
        const subShelfW = (innerW - vDivCount * T) / (vDivCount + 1) - wGap;
        addPart(`${prefix} Bölünmüş Raf`, carcassLabel, subShelfW, shelfD, shelvesCount * (vDivCount + 1), 1, 0, 'Dikme arası');
      }
    } else {
      if (shelvesCount > 0) addPart(`${prefix} Hareketli Raf`, carcassLabel, innerW - wGap, shelfD, shelvesCount, 1, 0);
      if (vDivCount > 0) {
        let bays = [];
        if (Array.isArray(vDivZone)) bays = vDivZone.filter(b => b >= 0 && b <= shelvesCount);
        else if (vDivZone === 'top') bays = [shelvesCount];
        else if (vDivZone === 'bottom' || vDivZone === undefined) bays = [0];
        else bays = [Math.min(shelvesCount, Math.max(0, parseInt(vDivZone, 10) || 0))];

        if (bays.length > 0) {
          const divH = zoneH / (shelvesCount + 1) - T;
          const bayNote = bays.map(b => `${b + 1}.`).join(', ') + ' Göz';
          addPart(`${prefix} İç Dikey Dikme`, carcassLabel, divH, shelfD, vDivCount * bays.length, 1, 0, bayNote);
        }
      }
    }
  }

  function processModule(sec, wCm, labelPrefix, isMain) {
    const bInfo = BASE_LAYOUT_TYPES[sec.baseType] || {};
    const wMm = wCm * 10;
    const nominalD = (!isMain && st.category === 'bunk') ? Math.min(st.depth || 60, 60) * 10 : (st.depth || 60) * 10;
    const uDMm = (st.upperDepth || 35) * 10;
    const fullHMm = (sec.customH || (bInfo.isLow ? (bInfo.lowH || 75) : (st.height || 225))) * 10;
    const plinthMm = getPlinthMm();
    const hasBunkOrDesk = (st.sectionsData || []).some(s => ['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'tall_desk_unit'].includes(s.baseType));
    const useGlobalSlide = (st.globalSlidingDoors >= 2) && st.slopeType === 'none' && isMain && !hasBunkOrDesk && st.category !== 'bunk';
    const dSys = sec.doorSystem || 'hinged', dMode = sec.doorMode || 'door';
    const innerW = wMm - 2 * T;
    const vZone = sec.vDivZone !== undefined ? sec.vDivZone : 0;

    if (['base_dishwasher', 'base_washer'].includes(sec.baseType)) return;

    // Ranza & Karyola
    if (['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed'].includes(sec.baseType)) {
      const bedD = Math.max(920, nominalD);
      addPart(`${labelPrefix} Ranza/Yatak Yan Panel`, doorLabel, fullHMm, bedD, 2, 2, 0, '26mm önerilir');
      addPart(`${labelPrefix} Yatak Kasası Alınlık`, doorLabel, wMm - 60, 150, sec.baseType === 'single_bed' ? 2 : 4, 2, 0);
      addDrawerParts(labelPrefix, wMm - 60, 240, bedD - 40, sec.baseType === 'single_bed' ? 2 : 1, false);
      if (['bunk_double', 'bunk_l_desk'].includes(sec.baseType)) {
        const stairW = Math.min(460, Math.round(wMm * 0.2));
        addPart(`${labelPrefix} Merdiven Basamak Tablası`, doorLabel, stairW, Math.round(bedD / 4) + 12, 4, 1, 0, '24mm basamak');
        addDrawerParts(`${labelPrefix} Merdiven`, stairW, 1320, 460, 4, false);
      }
      return;
    }

    // Buzdolabı: Sadece üstündeki bağımsız üst dolabı kesim listesine ekle
    if (sec.baseType === 'tall_fridge') {
      const fridgeH = Math.min(fullHMm, 1820);
      const topCabH = Math.max(0, fullHMm - fridgeH - 20);
      if (topCabH > 180) {
        const topCarcassD = calcCarcassDepth(nominalD, true, false);
        addPart(`${labelPrefix} Buzdolabı Üst Yan Dikme`, carcassLabel, topCabH, topCarcassD, 2, 1, 0, 'Buzdolabı üst dolabı');
        addPart(`${labelPrefix} Buzdolabı Üst Alt/Üst Tabla`, carcassLabel, innerW, topCarcassD, 2, 1, 0);
        addBackPanel(`${labelPrefix} Buzdolabı Üst`, wMm, topCabH);
        if (!useGlobalSlide) addDoorParts(`${labelPrefix} Buzdolabı Üst`, wMm, topCabH, 'door', dSys);
      }
      return;
    }

    const isTall = !!bInfo.isTall, isLow = !!bInfo.isLow, isKitchenBase = !isTall && !isLow;
    const isDeskUnit = sec.baseType === 'tall_desk_unit';
    const bodyH = isDeskUnit ? fullHMm : (isKitchenBase ? 740 : Math.max(350, fullHMm - plinthMm));
    const isRecessed = useGlobalSlide || (dSys === 'sliding') || (!!sec.hiddenDrawers && dMode !== 'open');

    const nDr = bInfo.noDrawers ? 0 : (['base_drawers', 'low_nightstand', 'low_dresser'].includes(sec.baseType) ? Math.max(1, sec.drawers || 2) : (sec.drawers || 0));
    const hasFront = useGlobalSlide || (dMode !== 'open') || (nDr > 0) || ['base_oven', 'tall_oven_tower', 'tall_tier_door', 'tall_tier_drawer'].includes(sec.baseType);
    const carcassD = calcCarcassDepth(nominalD, hasFront && !isDeskUnit, useGlobalSlide || dSys === 'sliding');
    const depthNote = useGlobalSlide || dSys === 'sliding' ? 'Ray payı düşüldü' : '';

    // Kitaplıklı Çalışma Masası
    if (isDeskUnit) {
      const hutchD = Math.min(260, Math.max(200, Math.round(nominalD * 0.5)));
      const hutchCarcassD = calcCarcassDepth(hutchD, dMode !== 'open', false);
      const hutchH = Math.max(250, fullHMm - 1330);
      addPart(`${labelPrefix} Masa Yan Dikme`, carcassLabel, fullHMm, nominalD, 2, 1, 0);
      addPart(`${labelPrefix} Masa Üst Tabla`, carcassLabel, innerW, nominalD, 1, 1, 0);
      addPart(`${labelPrefix} Çalışma Tablası`, carcassLabel, innerW, nominalD + 40, 1, 1, 0, '28mm önerilir');
      addBackPanel(labelPrefix, wMm, fullHMm);
      addDrawerParts(`${labelPrefix} Masa`, wMm, 140, nominalD, 1, false);
      addPart(`${labelPrefix} Kitaplık Alt Tabla`, carcassLabel, innerW, hutchCarcassD, 1, 1, 0, 'Kitaplık 26cm');
      addShelvesAndDividers(`${labelPrefix} Kitaplık`, innerW, hutchH, hutchCarcassD, Math.max(1, sec.baseShelves || 2), 0, 'all');
      if (dMode !== 'open') addDoorParts(`${labelPrefix} Kitaplık`, wMm, hutchH, dMode, dSys === 'sliding' ? 'hinged' : dSys);
      return;
    }

    addPart(`${labelPrefix} Yan Dikme`, carcassLabel, bodyH, carcassD, 2, 1, 0, depthNote);

    if (sec.baseType === 'base_sink' || sec.baseType === 'base_oven') {
      addPart(`${labelPrefix} Alt Tabla`, carcassLabel, innerW, carcassD, 1, 1, 0);
      addPart(`${labelPrefix} Üst Kayıt (Ön/Arka)`, carcassLabel, innerW, 100, 2, 1, 0, 'Eviye/Ocak boşluğu');
    } else {
      addPart(`${labelPrefix} Alt/Üst Tabla`, carcassLabel, innerW, carcassD, 2, 1, 0);
    }

    if (sec.baseType !== 'base_sink') addBackPanel(labelPrefix, wMm, bodyH);

    if (st.mountType === 'plinth' || (st.mountType === 'legs' && st.plinthDrawers)) {
      if (st.plinthDrawers && sec.baseType !== 'tall_laundry_tower') addPlinthDrawerParts(labelPrefix, wMm, plinthMm, carcassD);
      else if (st.mountType === 'plinth') addPart(`${labelPrefix} Baza`, carcassLabel, wMm, plinthMm, 1, 1, 0);
    }

    if (sec.customStack && sec.customStack.length > 0 && isTall) {
      const sumCm = sec.customStack.reduce((a, b) => a + (b.hCm || 30), 0);
      sec.customStack.forEach((l, li) => {
        const lh = ((l.hCm || 30) / Math.max(1, sumCm)) * bodyH;
        if (li > 0) addPart(`${labelPrefix} Katman Ara Tabla`, carcassLabel, innerW, carcassD - 10, 1, 1, 0);
        if (l.kind === 'drawer') addDrawerParts(`${labelPrefix} K${li + 1}`, wMm, lh, carcassD, 1, useGlobalSlide);
        else {
          addShelvesAndDividers(`${labelPrefix} K${li + 1}`, innerW, lh, carcassD, l.shelves || 0, l.vDiv || 0, 'all');
          if (!useGlobalSlide) addDoorParts(`${labelPrefix} K${li + 1}`, wMm, lh, l.kind, l.doorSystem || dSys);
        }
      });
    } else if (sec.baseType === 'tall_oven_tower') {
      const lowH = 720, ovenH = 590, microH = 380, topH = Math.max(0, bodyH - lowH - ovenH - microH);
      addDrawerParts(labelPrefix, wMm, lowH, carcassD, 2, false);
      addPart(`${labelPrefix} Fırın/Mikro Ara Tabla`, carcassLabel, innerW, carcassD - 10, 3, 1, 0);
      if (!useGlobalSlide && topH > 180) addDoorParts(`${labelPrefix} Üst`, wMm, topH, 'door', dSys);
    } else if (sec.baseType === 'tall_tier_door' || sec.baseType === 'tall_tier_drawer') {
      const lowH = bodyH * 0.38, topH = bodyH - lowH;
      addPart(`${labelPrefix} Orta Bölme Tabla`, carcassLabel, innerW, carcassD - 10, 1, 1, 0);
      addShelvesAndDividers(`${labelPrefix} Üst Açık`, innerW, topH, carcassD, sec.baseShelves || 0, sec.verticalDividers || 0, vZone);
      if (sec.baseType === 'tall_tier_drawer') {
        addDrawerParts(labelPrefix, wMm, lowH, carcassD, Math.max(1, sec.drawers || 2), isRecessed);
        if (!useGlobalSlide && sec.hiddenDrawers && dMode !== 'open') addDoorParts(`${labelPrefix} Alt`, wMm, lowH, dMode, dSys);
      } else if (!useGlobalSlide && dMode !== 'open') {
        addDoorParts(`${labelPrefix} Alt`, wMm, lowH, dMode, dSys);
      }
    } else {
      const totDrH = (isKitchenBase || isLow) ? (nDr > 0 ? bodyH : 0) : Math.min(bodyH * 0.65, nDr * 190);
      const remH = bodyH - totDrH;

      if (nDr > 0) {
        addDrawerParts(labelPrefix, wMm, totDrH, carcassD, nDr, isRecessed);
        if (remH > 100) addPart(`${labelPrefix} Çekmece Üstü Ara Tabla`, carcassLabel, innerW, carcassD - 10, 1, 1, 0, 'Sabit tabla');
      }

      const shelfD = Math.max(120, carcassD - opts.shelfDepthGapMm - (is3mmBack ? 0 : 12));
      if (['tall_hang_draw', 'tall_long_dress'].includes(sec.baseType)) {
        addPart(`${labelPrefix} Yüklük Rafı`, carcassLabel, innerW - opts.shelfWidthGapMm, shelfD, 1, 1, 0);
        if ((sec.verticalDividers || 0) > 0) addPart(`${labelPrefix} İç Dikey Dikme`, carcassLabel, remH - 340, shelfD, sec.verticalDividers, 1, 0);
        totalRods += 1;
      } else if (sec.baseType === 'tall_double_hang') {
        addPart(`${labelPrefix} Orta Askı Rafı`, carcassLabel, innerW - opts.shelfWidthGapMm, shelfD, 1, 1, 0);
        if ((sec.verticalDividers || 0) > 0) addPart(`${labelPrefix} İç Dikey Dikme`, carcassLabel, remH / 2 - T, shelfD, sec.verticalDividers, 1, 0);
        totalRods += 2;
      } else if (remH > 150) {
        addShelvesAndDividers(labelPrefix, innerW, remH, carcassD, sec.baseShelves || 0, sec.verticalDividers || 0, vZone);
      }

      if (!useGlobalSlide && !['base_oven', 'tall_laundry_tower', 'low_desk'].includes(sec.baseType)) {
        const coverFull = (dSys === 'sliding') || (!!sec.hiddenDrawers);
        if (coverFull || (sec.baseType !== 'base_drawers' && remH > 120)) {
          addDoorParts(labelPrefix, wMm, coverFull ? bodyH : remH, dMode, dSys);
        }
      }
    }

    // Üst Dolaplar
    if (!isTall && sec.upperType && sec.upperType !== 'upper_none' && st.slopeType === 'none') {
      const upH = Math.max(350, (st.height || 225) * 10 - plinthMm - 740 - 580);
      const uHasDoor = sec.upperType !== 'upper_open';
      const uCarcassD = calcCarcassDepth(uDMm, uHasDoor, (sec.upperDoorSystem || 'hinged') === 'sliding');
      const uShelfD = Math.max(120, uCarcassD - opts.shelfDepthGapMm - (is3mmBack ? 0 : 12));

      addPart(`${labelPrefix} Üst Yan Dikme`, carcassLabel, upH, uCarcassD, 2, 1, 0);
      addPart(`${labelPrefix} Üst Alt/Üst Tabla`, carcassLabel, innerW, uCarcassD, 2, 1, 0);
      addBackPanel(`${labelPrefix} Üst`, wMm, upH);
      if ((sec.upperShelves || 0) > 0) addPart(`${labelPrefix} Üst Raf`, carcassLabel, innerW - opts.shelfWidthGapMm, uShelfD, sec.upperShelves, 1, 0);
      const uMode = sec.upperType === 'upper_open' ? 'open' : (sec.upperType === 'upper_glass' ? 'glass' : (sec.upperType === 'upper_mirror' ? 'mirror' : 'door'));
      addDoorParts(`${labelPrefix} Üst`, wMm, upH, uMode, sec.upperDoorSystem || 'hinged');
    }
  }

  function processCorner(side) {
    const cd = side === 'left' ? st.cornerDataLeft : st.cornerDataRight;
    if (!cd) return;
    const lbl = side === 'left' ? 'Sol Köşe' : 'Sağ Köşe';
    const dMm = (st.depth || 60) * 10, uDMm = (st.upperDepth || 35) * 10;
    const spanMm = dMm + 300, upSpanMm = uDMm + 300;
    const plinthMm = getPlinthMm(), fullHMm = (st.height || 225) * 10;
    const isKitchen = ['kitchen', 'coffee', 'bathroom'].includes(st.category);
    const cH = isKitchen ? 740 : Math.max(400, fullHMm - plinthMm);
    const leafW = Math.max(180, spanMm - dMm - 40);

    addPart(`${lbl} Alt Köşe Arka Dikme`, carcassLabel, cH, spanMm - backDepthDed, 2, 1, 0, 'L Köşe');
    addPart(`${lbl} Alt Köşe Alt/Üst Tabla`, carcassLabel, spanMm - doorFrontDed, spanMm - doorFrontDed, 2, 1, 1, 'L kesim');
    if ((cd.baseShelves || 0) > 0) addPart(`${lbl} Alt Köşe Raf`, carcassLabel, spanMm - 40, spanMm - 40, cd.baseShelves, 1, 1, 'L kesim');
    addPart(`${lbl} Köşe Kör Çıta`, doorLabel, cH, 60, 2, 2, 0, 'Menteşe paylı');
    if (cd.baseDoorMode !== 'open') addDoorParts(`${lbl} Alt`, leafW * 2, cH, cd.baseDoorMode, 'hinged-double');

    if (isKitchen) {
      const upH = Math.max(350, fullHMm - plinthMm - 740 - 580);
      addPart(`${lbl} Üst Köşe Arka Dikme`, carcassLabel, upH, upSpanMm - backDepthDed, 2, 1, 0);
      addPart(`${lbl} Üst Köşe Alt/Üst Tabla`, carcassLabel, upSpanMm - doorFrontDed, upSpanMm - doorFrontDed, 2, 1, 0, cd.upperStyle === '90deg' ? '90° L kesim' : '45° çapraz kesim');
      if ((cd.upperShelves || 0) > 0) addPart(`${lbl} Üst Köşe Raf`, carcassLabel, upSpanMm - 35, upSpanMm - 35, cd.upperShelves, 1, 0);
      if (cd.upperDoorMode !== 'open') {
        if (cd.upperStyle === '90deg') addDoorParts(`${lbl} Üst 90°`, Math.max(160, upSpanMm - uDMm - 40) * 2, upH, cd.upperDoorMode, 'hinged-double');
        else addDoorParts(`${lbl} Üst 45°`, Math.round(Math.hypot(upSpanMm - uDMm, upSpanMm - uDMm)), upH, cd.upperDoorMode, 'hinged-left');
      }
    }
  }

  const mainWidths = calcMainWidthsCm();
  (st.sectionsData || []).forEach((sec, i) => processModule(sec, mainWidths[i], `Ana #${i + 1}`, true));

  const hasBunkOrDesk = (st.sectionsData || []).some(s => ['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'tall_desk_unit'].includes(s.baseType));
  if ((st.globalSlidingDoors >= 2) && st.slopeType === 'none' && !hasBunkOrDesk && st.category !== 'bunk') {
    const totalWMm = mainWidths.reduce((a, b) => a + b, 0) * 10;
    const doorH = Math.max(400, (st.height || 225) * 10 - getPlinthMm() - 44);
    const cnt = st.globalSlidingDoors;
    const panelW = (totalWMm + 24 * (cnt - 1)) / cnt;
    const mirrorNote = st.globalSlidingMirror === 'all' ? 'Tümü aynalı' : (st.globalSlidingMirror === 'center' ? 'Orta kapak aynalı' : 'Düz kapak');
    addPart('Tüm Dolap Raylı Kapak', doorLabel, doorH, panelW, cnt, isPaintedDoor ? 0 : 2, isPaintedDoor ? 0 : 2, `${cnt} kapaklı sistem • ${mirrorNote}`);
    totalHandles += cnt;
  }

  if (st.wallShape === 'l-left' || st.wallShape === 'u-shape') {
    processCorner('left');
    const lw = calcReturnWidthsCm('left');
    (st.returnSectionsLeft || []).forEach((sec, i) => processModule(sec, lw[i], `Sol Kanat #${i + 1}`, false));
  }
  if (st.wallShape === 'l-right' || st.wallShape === 'u-shape') {
    processCorner('right');
    const rw = calcReturnWidthsCm('right');
    (st.returnSectionsRight || []).forEach((sec, i) => processModule(sec, rw[i], `Sağ Kanat #${i + 1}`, false));
  }

  return computeCutListTotals(parts, { hinges: totalHinges, slides: totalSlides, handles: totalHandles, rods: totalRods });
}

function computeCutListTotals(parts, hw) {
  let carcassAreaM2 = 0, doorAreaM2 = 0, backAreaM2 = 0, totalPvcMm = 0;

  parts.forEach(p => {
    const area = (p.lenMm * p.widMm * p.qty) / 1e6;
    if (p.material.includes('Arkalık') || p.material.includes('Tabanı')) backAreaM2 += area;
    else if (p.material.includes('Gövde')) carcassAreaM2 += area;
    else doorAreaM2 += area;

    totalPvcMm += ((p.lenMm * (p.bandLen || 0)) + (p.widMm * (p.bandWid || 0))) * p.qty;
  });

  const sheetNetM2 = (WORKSHOP_RULES.sheetNetW * WORKSHOP_RULES.sheetNetH) / 1e6;
  return {
    parts,
    totals: {
      totalPieces: parts.reduce((a, b) => a + b.qty, 0),
      carcassAreaM2: +carcassAreaM2.toFixed(2),
      doorAreaM2: +doorAreaM2.toFixed(2),
      backAreaM2: +backAreaM2.toFixed(2),
      carcassSheets: Math.ceil((carcassAreaM2 * 1.18) / sheetNetM2),
      doorSheets: Math.ceil((doorAreaM2 * 1.15) / sheetNetM2),
      backSheets: Math.ceil((backAreaM2 * 1.15) / sheetNetM2),
      pvcMeters: Math.ceil(totalPvcMm / 1000),
      hinges: hw.hinges,
      slides: hw.slides,
      handles: hw.handles,
      rods: hw.rods
    }
  };
}
