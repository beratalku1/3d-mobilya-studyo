// ==================== [BÖLÜM 1: THREE.JS SAHNE & PAYLAŞIMLI MATERYALLER] ====================
let scene, camera, renderer, controls, cabinetRoot, humanGroup;
let raycaster, pointerDownPos = { x: 0, y: 0 };
let clickableMeshes = [];
let mats = null;
const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
const woodTextureCache = {};

function init3DScene() {
  const container = document.getElementById('viewport3d');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161920);

  camera = new THREE.PerspectiveCamera(38, container.clientWidth / container.clientHeight, 0.1, 50);
  camera.position.set(2.0, 1.85, 4.4);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = 0.9;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = 1.2;
  controls.maxDistance = 14;
  controls.target.set(0, 1.05, 0);

  scene.add(new THREE.HemisphereLight(0xfffaf0, 0x2d3340, 0.78));

  const dirLight = new THREE.DirectionalLight(0xfff5e6, 0.95);
  dirLight.position.set(3.5, 5.5, 4.5);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 20;
  dirLight.shadow.camera.left = -5.5;
  dirLight.shadow.camera.right = 5.5;
  dirLight.shadow.camera.top = 5;
  dirLight.shadow.camera.bottom = -1;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.35);
  fillLight.position.set(-4, 2.5, 3);
  scene.add(fillLight);

  initSharedMaterials();
  buildStudioRoom(scene);

  cabinetRoot = new THREE.Group();
  scene.add(cabinetRoot);

  humanGroup = buildHumanScaleFigure();
  scene.add(humanGroup);

  raycaster = new THREE.Raycaster();
  renderer.domElement.addEventListener('pointerdown', (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', onCanvasClick);

  new ResizeObserver(() => onWindowResize()).observe(container);
  animate3D();
}

function initSharedMaterials() {
  mats = {
    door: new THREE.MeshStandardMaterial({ color: 0x7c9bb8, roughness: 0.42, metalness: 0.05 }),
    carcass: new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: 0.72 }),
    shelf: new THREE.MeshStandardMaterial({ color: 0xdad5ca, roughness: 0.75 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.8 }),
    countertop: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.32, metalness: 0.1 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb0bac5, roughness: 0.22, metalness: 0.88 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.35, metalness: 0.7 }),
    woodHandle: new THREE.MeshStandardMaterial({ color: 0x8f5523, roughness: 0.6 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x7c3f18, roughness: 0.85 }),
    bevel: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x88c0d0, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.12, metalness: 0.04 }),
    ceramicInner: new THREE.MeshStandardMaterial({ color: 0xdce3ec, roughness: 0.18, metalness: 0.05 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xdcecf8, roughness: 0.05, metalness: 0.9 }),
    ledGlow: new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
    applianceWhite: new THREE.MeshStandardMaterial({ color: 0xeff2f6, roughness: 0.35, metalness: 0.12 }),
    applianceSteel: new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.32, metalness: 0.75 }),
    ovenGlass: new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.1, metalness: 0.35 }),
    outline: new THREE.LineBasicMaterial({ color: 0xf59e0b })
  };
}

function updateSharedMaterials() {
  const texInfo = SURFACE_TEXTURES[state.textureKey] || SURFACE_TEXTURES.matte_white;
  const matInfo = DOOR_MATERIALS[state.doorMaterial] || DOOR_MATERIALS.lake;
  const xray = state.xrayMode;

  mats.door.roughness = matInfo.roughness ?? 0.5;
  if (texInfo.type === 'wood') {
    mats.door.map = getWoodCanvasTexture(texInfo.base, texInfo.grain);
    mats.door.color.setHex(0xffffff);
  } else {
    mats.door.map = null;
    mats.door.color.set(texInfo.hex);
  }
  mats.door.transparent = xray;
  mats.door.opacity = xray ? 0.16 : 1.0;
  mats.door.depthWrite = !xray;
  mats.door.needsUpdate = true;

  [mats.carcass, mats.shelf, mats.plinth].forEach(m => {
    m.transparent = xray;
    m.opacity = xray ? 0.26 : 1.0;
    m.depthWrite = !xray;
    m.needsUpdate = true;
  });
}

function getWoodCanvasTexture(baseHex, grainHex) {
  const key = baseHex + grainHex;
  if (woodTextureCache[key]) return woodTextureCache[key];
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 95; i++) {
    ctx.globalAlpha = 0.07 + Math.random() * 0.15;
    ctx.lineWidth = 1 + Math.random() * 3.2;
    ctx.beginPath();
    const x = Math.random() * 512;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (Math.random() - 0.5) * 28, 170, x + (Math.random() - 0.5) * 28, 340, x + (Math.random() - 0.5) * 14, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  woodTextureCache[key] = tex;
  return tex;
}

function isTargetSelected(wall, idx, zone) {
  const st = state.selectedTarget;
  return st && st.wall === wall && st.idx === idx && st.zone === zone;
}

// ==================== [BÖLÜM 2: ANA DOLAP OLUŞTURUCU] ====================
function clearCabinetRoot() {
  cabinetRoot.traverse((obj) => {
    if ((obj.isMesh || obj.isLineSegments) && obj.geometry && obj.geometry !== unitBoxGeo) obj.geometry.dispose();
  });
  while (cabinetRoot.children.length > 0) cabinetRoot.remove(cabinetRoot.children[0]);
  clickableMeshes = [];
  resetDoorDrawerLists();
}

function rebuild3DCabinet() {
  if (!cabinetRoot) return;
  clearCabinetRoot();
  updateSharedMaterials();
  syncReturnSections();

  const secWidthsCm = getSectionWidthsCm();
  const totalW = secWidthsCm.reduce((a, b) => a + b, 0) / 100;
  const D = state.depth / 100, UD = state.upperDepth / 100;
  const T = WORKSHOP_RULES.mdfThickness / 1000, gap = WORKSHOP_RULES.doorGap / 1000;
  const plinthH = getPlinthCm() / 100, fullH = state.height / 100, backZ = -0.34;
  const hasBunkOrDesk = state.sectionsData.some(s => ['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed', 'tall_desk_unit'].includes(s.baseType));
  const useGlobalSlide = state.globalSlidingDoors >= 2 && state.slopeType === 'none' && !hasBunkOrDesk && state.category !== 'bunk';

  updateRoomArchitecture(totalW, D, backZ);

  const baseFits = computeMainWallFits(state.depth, 28, 22);
  const upFits   = computeMainWallFits(state.upperDepth, 26, 16);

  state.sectionsData.forEach((sec, idx) => {
    const fit = baseFits[idx], upFit = upFits[idx];
    const w = fit.widthCm / 100, centerX = fit.centerXCm / 100;
    const fD = fit.depthCm / 100, fBackZ = backZ + fit.backOffsetCm / 100;
    const dSys = sec.doorSystem || 'hinged', dStyle = sec.doorMode || 'door';
    const baseKey = makeTargetKey('main', idx, 'base');
    const vZone = sec.vDivZone !== undefined ? sec.vDivZone : 0;

    const secTotalH = getSectionHeightCm(sec, idx) / 100;
    const bInfo = BASE_LAYOUT_TYPES[sec.baseType] || {};
    const isTall = !!bInfo.isTall, isLow = !!bInfo.isLow;
    const isSelBase = isTargetSelected('main', idx, 'base'), isSelUpper = isTargetSelected('main', idx, 'upper');

    const baseH = sec.customH ? Math.max(0.35, secTotalH - plinthH) : 0.74;
    const splashH = 0.58, kitchenUpperY = plinthH + 0.74 + splashH;
    const beamLimM = getBeamLimitCm(fit.nomLeft, fit.nomRight) / 100;
    const upperH = Math.min(secTotalH, beamLimM) - kitchenUpperY;

    if (!fit.skip) {
      const isDesk = (sec.baseType === 'low_desk' || sec.baseType === 'tall_desk_unit');
      const isBunk = ['bunk_double', 'bunk_desk', 'bunk_l_desk', 'single_bed'].includes(sec.baseType);
      const isFloorStanding = ['base_dishwasher', 'base_washer', 'tall_fridge'].includes(sec.baseType);

      if (!isDesk && !isBunk && !isFloorStanding) {
        buildPlinthOrLegs(cabinetRoot, w, plinthH, fD, centerX, fBackZ, sec.baseType !== 'tall_laundry_tower', baseKey);
      }

      if (sec.customStack && sec.customStack.length > 0 && isTall && !isBunk) {
        const y0 = plinthH, h = Math.max(0.4, secTotalH - plinthH);
        buildCarcassBox(cabinetRoot, w, h, fD, centerX, y0, fBackZ, T, 'main', idx, 'base');
        renderCustomStackLayers(cabinetRoot, sec.customStack, w, h, fD, centerX, y0, fBackZ, T, gap, dSys, baseKey, useGlobalSlide);
        if (isSelBase) addSelectionOutline(cabinetRoot, w, h, fD, centerX, y0 + h / 2, fBackZ + fD / 2);
      }
      else if (isTall) {
        const isDeskUnit = (sec.baseType === 'tall_desk_unit');
        const y0 = isDeskUnit ? 0 : plinthH;
        const h = isDeskUnit ? secTotalH : Math.max(0.4, secTotalH - plinthH);
        const isRecessed = useGlobalSlide || (dSys === 'sliding') || (!!sec.hiddenDrawers && dStyle !== 'open');

        if (isBunk) {
          buildBunkBedSection(cabinetRoot, sec, idx, w, secTotalH, fD, centerX, fBackZ, T, gap, baseKey);
          if (isSelBase) addSelectionOutline(cabinetRoot, w, secTotalH, Math.max(0.85, fD), centerX, secTotalH / 2, fBackZ + Math.max(0.85, fD) / 2);
        }
        else if (sec.baseType === 'tall_fridge') {
          const fridgeH = Math.min(secTotalH, 1.82);
          const topCabH = Math.max(0, secTotalH - fridgeH - 0.02);
          const fW = w - 0.03;

          addBox(cabinetRoot, fW, fridgeH, fD - 0.02, centerX, fridgeH / 2, fBackZ + (fD - 0.02) / 2, mats.applianceSteel);
          addBox(cabinetRoot, fW + 0.004, 0.008, 0.01, centerX, fridgeH * 0.36, fBackZ + fD - 0.015, mats.darkMetal);
          addBox(cabinetRoot, 0.012, 0.24, 0.025, centerX - fW / 2 + 0.04, fridgeH * 0.56, fBackZ + fD - 0.005, mats.metal);
          addBox(cabinetRoot, 0.012, 0.20, 0.025, centerX - fW / 2 + 0.04, fridgeH * 0.22, fBackZ + fD - 0.005, mats.metal);
          registerHitBox(cabinetRoot, w, fridgeH, fD, centerX, fridgeH / 2, fBackZ + fD / 2, 'main', idx, 'base');

          if (topCabH > 0.18) {
            const topY = fridgeH + 0.02;
            buildCarcassBox(cabinetRoot, w, topCabH, fD, centerX, topY, fBackZ, T, 'main', idx, 'base');
            if (!useGlobalSlide) addCabinetDoors(cabinetRoot, w, topCabH, centerX, topY, fBackZ + fD, 'door', gap, dSys, null, baseKey);
          }
          if (isSelBase) addSelectionOutline(cabinetRoot, w, secTotalH, fD, centerX, secTotalH / 2, fBackZ + fD / 2);
        }
        else if (isDeskUnit) {
          addBox(cabinetRoot, T, h, fD, centerX - w / 2 + T / 2, h / 2, fBackZ + fD / 2, mats.carcass);
          addBox(cabinetRoot, T, h, fD, centerX + w / 2 - T / 2, h / 2, fBackZ + fD / 2, mats.carcass);
          addBox(cabinetRoot, w - 2 * T, T, fD, centerX, h - T / 2, fBackZ + fD / 2, mats.carcass);
          addBox(cabinetRoot, w - 0.01, h - 0.01, 0.008, centerX, h / 2, fBackZ + 0.008, mats.carcass);
          registerHitBox(cabinetRoot, w, h, fD, centerX, h / 2, fBackZ + fD / 2, 'main', idx, 'base');

          const deskY = 0.75, hutchY = deskY + 0.58, hutchH = Math.max(0.25, h - hutchY);
          addBox(cabinetRoot, w - 2 * T, 0.028, fD + 0.04, centerX, deskY, fBackZ + (fD + 0.04) / 2, mats.countertop);
          addDrawerStack(cabinetRoot, w, 0.14, fD, centerX, deskY - 0.155, fBackZ, 1, T, gap, baseKey, false);
          if (h > hutchY + 0.25) {
            const hD = Math.min(0.26, Math.max(0.20, fD * 0.5));
            addBox(cabinetRoot, w - 2 * T, T, hD, centerX, hutchY, fBackZ + hD / 2, mats.shelf);
            addShelves(cabinetRoot, w, hutchH, hD - 0.02, centerX, hutchY, fBackZ, Math.max(1, sec.baseShelves), T);
            if (!useGlobalSlide && dStyle !== 'open') {
              const deskDoorSys = dSys === 'sliding' ? 'hinged' : dSys;
              addCabinetDoors(cabinetRoot, w, hutchH, centerX, hutchY, fBackZ + hD, dStyle, gap, deskDoorSys, null, baseKey);
            }
          }
          if (isSelBase) addSelectionOutline(cabinetRoot, w, h, fD, centerX, y0 + h / 2, fBackZ + fD / 2);
        }
        else if (sec.baseType === 'tall_laundry_tower') {
          buildCarcassBox(cabinetRoot, w, h, fD, centerX, y0, fBackZ, T, 'main', idx, 'base');
          const mW = w - 2 * T - 0.016, mH = 0.84, mD = fD - 0.03;
          buildLaundryMachineMesh(cabinetRoot, mW, mH, mD, centerX, y0 + T + mH / 2, fBackZ + mD / 2 + 0.015, true);
          const divY = y0 + T + mH + 0.018;
          addBox(cabinetRoot, w - 2 * T, 0.026, fD - 0.01, centerX, divY, fBackZ + (fD - 0.01) / 2, mats.countertop);
          if (divY + mH < y0 + h - 0.05) buildLaundryMachineMesh(cabinetRoot, mW, mH, mD, centerX, divY + 0.013 + mH / 2, fBackZ + mD / 2 + 0.015, false);
          const topStart = divY + 0.013 + mH + 0.015, topCabH = (y0 + h) - topStart;
          if (topCabH > 0.22) {
            addBox(cabinetRoot, w - 2 * T, T, fD - 0.02, centerX, topStart, fBackZ + (fD - 0.02) / 2, mats.shelf);
            if (!useGlobalSlide) addCabinetDoors(cabinetRoot, w, topCabH, centerX, topStart, fBackZ + fD, 'door', gap, dSys, null, baseKey);
          }
          if (isSelBase) addSelectionOutline(cabinetRoot, w, h, fD, centerX, y0 + h / 2, fBackZ + fD / 2);
        }
        else {
          buildCarcassBox(cabinetRoot, w, h, fD, centerX, y0, fBackZ, T, 'main', idx, 'base');

          if (sec.baseType === 'tall_oven_tower') {
            const lowH = 0.72, ovenH = 0.59, microH = 0.38, topH = Math.max(0, h - lowH - ovenH - microH);
            addDrawerStack(cabinetRoot, w, lowH, fD, centerX, y0, fBackZ, 2, T, gap, baseKey, false);
            addBox(cabinetRoot, w - 0.04, ovenH - 0.02, fD - 0.04, centerX, y0 + lowH + ovenH / 2, fBackZ + fD / 2, mats.ovenGlass);
            addBox(cabinetRoot, w - 0.14, 0.018, 0.025, centerX, y0 + lowH + ovenH - 0.09, fBackZ + fD, mats.metal);
            if (y0 + lowH + ovenH + microH <= y0 + h + 0.01) addBox(cabinetRoot, w - 0.04, microH - 0.02, fD - 0.04, centerX, y0 + lowH + ovenH + microH / 2, fBackZ + fD / 2, mats.ovenGlass);
            if (!useGlobalSlide && topH > 0.18) addCabinetDoors(cabinetRoot, w, topH, centerX, y0 + lowH + ovenH + microH, fBackZ + fD, 'door', gap, dSys, null, baseKey);
          }
          else if (sec.baseType === 'tall_tier_door' || sec.baseType === 'tall_tier_drawer') {
            const lowH = h * 0.38, topH = h - lowH;
            addBox(cabinetRoot, w - 2 * T, T, fD - 0.02, centerX, y0 + lowH, fBackZ + (fD - 0.02) / 2, mats.shelf);
            addShelves(cabinetRoot, w, topH, fD - 0.03, centerX, y0 + lowH, fBackZ, sec.baseShelves, T);
            addVerticalDividers(cabinetRoot, w, topH, fD, centerX, y0 + lowH, fBackZ, sec.verticalDividers || 0, T, sec.baseShelves, vZone);
            if (sec.baseType === 'tall_tier_drawer') {
              addDrawerStack(cabinetRoot, w, lowH, fD, centerX, y0, fBackZ, effDrawers(sec), T, gap, baseKey, isRecessed);
              if (!useGlobalSlide && sec.hiddenDrawers && dStyle !== 'open') addCabinetDoors(cabinetRoot, w, lowH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
            } else if (!useGlobalSlide && dStyle !== 'open') {
              addCabinetDoors(cabinetRoot, w, lowH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
            }
          }
          else {
            const nDr = effDrawers(sec), drH = 0.19, totDrH = Math.min(h * 0.65, nDr * drH);
            if (nDr > 0) addDrawerStack(cabinetRoot, w, totDrH, fD, centerX, y0, fBackZ, nDr, T, gap, baseKey, isRecessed);
            const remH = h - totDrH, remY = y0 + totDrH;
            if (nDr > 0 && remH > 0.05) addBox(cabinetRoot, w - 2 * T, T, fD - 0.02, centerX, remY + T / 2, fBackZ + (fD - 0.02) / 2, mats.carcass);

            if ((sec.baseType === 'tall_hang_draw' || sec.baseType === 'tall_long_dress') && fD >= 0.42) {
              addBox(cabinetRoot, w - 2 * T, T, fD - 0.03, centerX, y0 + h - 0.34, fBackZ + (fD - 0.03) / 2, mats.shelf);
              addHangingRod(cabinetRoot, w - 2 * T, centerX, y0 + h - 0.42, fBackZ + fD / 2);
              addVerticalDividers(cabinetRoot, w, remH - 0.34, fD, centerX, remY, fBackZ, sec.verticalDividers || 0, T, 0, 'all');
            } else if (sec.baseType === 'tall_double_hang' && fD >= 0.42) {
              const midY = remY + remH / 2;
              addBox(cabinetRoot, w - 2 * T, T, fD - 0.03, centerX, midY, fBackZ + (fD - 0.03) / 2, mats.shelf);
              addHangingRod(cabinetRoot, w - 2 * T, centerX, y0 + h - 0.12, fBackZ + fD / 2);
              addHangingRod(cabinetRoot, w - 2 * T, centerX, midY - 0.08, fBackZ + fD / 2);
              addVerticalDividers(cabinetRoot, w, remH, fD, centerX, remY, fBackZ, sec.verticalDividers || 0, T, 1, vZone);
            } else {
              addShelves(cabinetRoot, w, remH, fD - 0.03, centerX, remY, fBackZ, sec.baseShelves, T);
              addVerticalDividers(cabinetRoot, w, remH, fD, centerX, remY, fBackZ, sec.verticalDividers || 0, T, sec.baseShelves, vZone);
            }

            if (!useGlobalSlide && dStyle !== 'open') {
              const coverFull = (dSys === 'sliding') || (!!sec.hiddenDrawers);
              const doorY = coverFull ? y0 : remY;
              const doorH = coverFull ? h : remH;
              addCabinetDoors(cabinetRoot, w, doorH, centerX, doorY, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
            }
          }
          if (isSelBase) addSelectionOutline(cabinetRoot, w, h, fD, centerX, y0 + h / 2, fBackZ + fD / 2);
        }
      }

      else if (isLow) {
        const y0 = sec.baseType === 'low_desk' ? 0 : plinthH;
        const actualH = sec.baseType === 'low_desk' ? secTotalH : Math.max(0.35, secTotalH - plinthH);

        if (sec.baseType === 'low_desk') {
          addBox(cabinetRoot, T, actualH, fD, centerX - w / 2 + T / 2, actualH / 2, fBackZ + fD / 2, mats.carcass);
          addBox(cabinetRoot, T, actualH, fD, centerX + w / 2 - T / 2, actualH / 2, fBackZ + fD / 2, mats.carcass);
          addBox(cabinetRoot, w, 0.028, fD + 0.03, centerX, actualH, fBackZ + (fD + 0.03) / 2, mats.countertop);
          addDrawerStack(cabinetRoot, w, 0.14, fD, centerX, actualH - 0.16, fBackZ, 1, T, gap, baseKey, false);
          registerHitBox(cabinetRoot, w, actualH, fD, centerX, actualH / 2, fBackZ + fD / 2, 'main', idx, 'base');
        } else {
          buildCarcassBox(cabinetRoot, w, actualH, fD, centerX, y0, fBackZ, T, 'main', idx, 'base');
          addBox(cabinetRoot, w, 0.025, fD + 0.02, centerX, y0 + actualH + 0.012, fBackZ + (fD + 0.02) / 2, mats.countertop);
          const nDr = effDrawers(sec);
          if (nDr > 0) {
            addDrawerStack(cabinetRoot, w, actualH, fD, centerX, y0, fBackZ, nDr, T, gap, baseKey, !!sec.hiddenDrawers);
            if (!useGlobalSlide && sec.hiddenDrawers && dStyle !== 'open') addCabinetDoors(cabinetRoot, w, actualH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
          } else {
            addShelves(cabinetRoot, w, actualH, fD - 0.03, centerX, y0, fBackZ, sec.baseShelves, T);
            addVerticalDividers(cabinetRoot, w, actualH, fD, centerX, y0, fBackZ, sec.verticalDividers || 0, T, sec.baseShelves, vZone);
            if (!useGlobalSlide && dStyle !== 'open') addCabinetDoors(cabinetRoot, w, actualH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
          }
        }
        if (isSelBase) addSelectionOutline(cabinetRoot, w, actualH, fD, centerX, y0 + actualH / 2, fBackZ + fD / 2);

        if (!upFit.skip && sec.upperType && sec.upperType !== 'upper_none' && state.slopeType === 'none') {
          const lowUpperY = Math.min(fullH - 0.45, y0 + actualH + 0.62);
          const lowUpperH = Math.min(0.65, Math.min(fullH, beamLimM) - lowUpperY);
          if (lowUpperH >= 0.28) {
            buildUpperCabinet(cabinetRoot, sec, 'main', idx, upFit.widthCm / 100, lowUpperH, upFit.depthCm / 100, upFit.centerXCm / 100, lowUpperY, backZ + upFit.backOffsetCm / 100, T, isSelUpper, gap);
          }
        }
      }

      else {
        const y0 = plinthH;
        const appTotalH = plinthH + baseH;
        addBox(cabinetRoot, w, 0.035, fD + 0.02, centerX, y0 + baseH + 0.017, fBackZ + (fD + 0.02) / 2, mats.countertop);

        if (sec.baseType === 'base_washer') {
          buildLaundryMachineMesh(cabinetRoot, w - 0.02, appTotalH - 0.01, fD - 0.03, centerX, (appTotalH - 0.01) / 2, fBackZ + fD / 2, true);
          registerHitBox(cabinetRoot, w, appTotalH, fD, centerX, appTotalH / 2, fBackZ + fD / 2, 'main', idx, 'base');
        } else if (sec.baseType === 'base_dishwasher') {
          addBox(cabinetRoot, w - 0.02, appTotalH - 0.01, fD - 0.02, centerX, (appTotalH - 0.01) / 2, fBackZ + fD / 2, mats.applianceSteel);
          addBox(cabinetRoot, w - 0.06, 0.08, 0.01, centerX, appTotalH - 0.08, fBackZ + fD - 0.005, mats.darkMetal);
          registerHitBox(cabinetRoot, w, appTotalH, fD, centerX, appTotalH / 2, fBackZ + fD / 2, 'main', idx, 'base');
        } else {
          buildCarcassBox(cabinetRoot, w, baseH, fD, centerX, y0, fBackZ, T, 'main', idx, 'base');
          if (sec.baseType === 'base_vanity') {
            buildCeramicVesselSink(cabinetRoot, centerX, y0 + baseH + 0.035, fBackZ + fD * 0.52);
            const nDr = effDrawers(sec);
            if (nDr > 0) {
              addDrawerStack(cabinetRoot, w, baseH, fD, centerX, y0, fBackZ, nDr, T, gap, baseKey, !!sec.hiddenDrawers);
              if (sec.hiddenDrawers && dStyle !== 'open') addCabinetDoors(cabinetRoot, w, baseH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
            } else if (dStyle !== 'open') {
              addCabinetDoors(cabinetRoot, w, baseH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
            }
          } else if (sec.baseType === 'base_oven') {
            addBox(cabinetRoot, w - 0.06, 0.01, fD - 0.12, centerX, y0 + baseH + 0.038, fBackZ + fD / 2, mats.ovenGlass);
            addBox(cabinetRoot, w - 0.04, baseH - 0.14, fD - 0.03, centerX, y0 + baseH / 2 + 0.05, fBackZ + fD / 2, mats.ovenGlass);
            addBox(cabinetRoot, w - 0.14, 0.018, 0.025, centerX, y0 + baseH - 0.11, fBackZ + fD, mats.metal);
          } else if (sec.baseType === 'base_sink') {
            addBox(cabinetRoot, w - 0.16, 0.012, fD - 0.18, centerX, y0 + baseH + 0.038, fBackZ + fD / 2, mats.metal);
            buildFaucetMesh(cabinetRoot, centerX, y0 + baseH + 0.04, fBackZ + 0.12, 0.24);
            if (dStyle !== 'open') addCabinetDoors(cabinetRoot, w, baseH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
          } else if (sec.baseType === 'base_drawers') {
            addDrawerStack(cabinetRoot, w, baseH, fD, centerX, y0, fBackZ, effDrawers(sec), T, gap, baseKey, !!sec.hiddenDrawers);
            if (sec.hiddenDrawers && dStyle !== 'open') addCabinetDoors(cabinetRoot, w, baseH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
          } else {
            addShelves(cabinetRoot, w, baseH, fD - 0.03, centerX, y0, fBackZ, sec.baseShelves, T);
            addVerticalDividers(cabinetRoot, w, baseH, fD, centerX, y0, fBackZ, sec.verticalDividers || 0, T, sec.baseShelves, vZone);
            if (dStyle !== 'open') addCabinetDoors(cabinetRoot, w, baseH, centerX, y0, fBackZ + fD, dStyle, gap, dSys, null, baseKey);
          }
        }
        if (isSelBase) addSelectionOutline(cabinetRoot, w, isFloorStanding ? appTotalH : baseH, fD, centerX, isFloorStanding ? appTotalH / 2 : (y0 + baseH / 2), fBackZ + fD / 2);

        if (!upFit.skip && sec.upperType && sec.upperType !== 'upper_none' && upperH >= 0.28) {
          buildUpperCabinet(cabinetRoot, sec, 'main', idx, upFit.widthCm / 100, upperH, upFit.depthCm / 100, upFit.centerXCm / 100, kitchenUpperY, backZ + upFit.backOffsetCm / 100, T, isSelUpper, gap);
        }
      }
    }
  });

  if (useGlobalSlide) {
    addGlobalSlidingDoors(cabinetRoot, totalW, Math.max(0.4, fullH - plinthH), plinthH, backZ + D, state.globalSlidingDoors, state.globalSlidingMirror);
  }

  if (hasLeftWing())  buildCornerWing('left',  totalW, D, UD, T, gap, plinthH, fullH, backZ);
  if (hasRightWing()) buildCornerWing('right', totalW, D, UD, T, gap, plinthH, fullH, backZ);

  humanGroup.visible = state.showHuman;
  const lSpan = getCornerSpanCm('left') / 100;
  humanGroup.position.set(-totalW / 2 - lSpan - 0.52, 0, backZ + 0.4);
}

function renderCustomStackLayers(parent, layers, w, totH, D, cx, y0, backZ, T, gap, doorSystem, targetKey, skipDoors = false) {
  const sumCm = layers.reduce((a, b) => a + (b.hCm || 30), 0);
  let curY = y0;
  layers.forEach((layer, li) => {
    const lh = ((layer.hCm || 30) / Math.max(1, sumCm)) * totH;
    if (li > 0) addBox(parent, w - 2 * T, T, D - 0.02, cx, curY, backZ + (D - 0.02) / 2, mats.shelf);
    if (layer.kind === 'drawer') {
      addDrawerStack(parent, w, lh, D, cx, curY, backZ, 1, T, gap, targetKey, skipDoors);
    } else {
      addShelves(parent, w, lh, D - 0.03, cx, curY, backZ, layer.shelves || 0, T);
      addVerticalDividers(parent, w, lh, D, cx, curY, backZ, layer.vDiv || 0, T, 0, 'all');
      if (!skipDoors && (layer.kind === 'door' || layer.kind === 'glass' || layer.kind === 'mirror')) {
        addCabinetDoors(parent, w, lh, cx, curY, backZ + D, layer.kind, gap, layer.doorSystem || doorSystem, null, targetKey);
      }
    }
    curY += lh;
  });
}

// ==================== [BÖLÜM 3: BANYO & ÇAMAŞIR YARDIMCILARI] ====================
function buildCeramicVesselSink(parent, cx, counterTopY, cz) {
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.16, 0.13, 28), mats.ceramic);
  bowl.scale.set(1.18, 1, 0.82); bowl.position.set(cx, counterTopY + 0.065, cz);
  bowl.castShadow = true; bowl.receiveShadow = true;
  parent.add(bowl);

  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.01, 24), mats.ceramicInner);
  inner.scale.set(1.15, 1, 0.78); inner.position.set(cx, counterTopY + 0.128, cz);
  parent.add(inner);

  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16), mats.metal);
  drain.position.set(cx, counterTopY + 0.13, cz);
  parent.add(drain);

  buildFaucetMesh(parent, cx, counterTopY, cz - 0.21, 0.27);
}

function buildFaucetMesh(parent, cx, baseY, cz, height) {
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, height, 14), mats.metal);
  stem.position.set(cx, baseY + height / 2, cz); stem.castShadow = true;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.15, 12), mats.metal);
  spout.rotation.x = Math.PI / 2 + 0.15; spout.position.set(cx, baseY + height - 0.02, cz + 0.07);
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 10), mats.metal);
  lever.rotation.z = Math.PI / 2; lever.position.set(cx + 0.035, baseY + height - 0.01, cz);
  parent.add(stem, spout, lever);
}

function buildLaundryMachineMesh(parent, w, h, d, cx, cy, cz, isWasher) {
  addBox(parent, w, h, d, cx, cy, cz, mats.applianceWhite);
  const frontZ = cz + d / 2;
  addBox(parent, w - 0.02, 0.11, 0.012, cx, cy + h / 2 - 0.065, frontZ + 0.004, mats.darkMetal);
  if (isWasher) addBox(parent, w * 0.28, 0.085, 0.015, cx - w * 0.3, cy + h / 2 - 0.065, frontZ + 0.006, mats.applianceWhite);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16), mats.metal);
  dial.rotation.x = Math.PI / 2; dial.position.set(cx, cy + h / 2 - 0.065, frontZ + 0.012);
  parent.add(dial);

  const drumY = cy - 0.05, drumR = Math.min(w, h) * 0.34;
  const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(drumR, drumR, 0.035, 24), mats.ovenGlass);
  drumGlass.rotation.x = Math.PI / 2; drumGlass.position.set(cx, drumY, frontZ + 0.012);
  const drumRing = new THREE.Mesh(new THREE.TorusGeometry(drumR, 0.018, 10, 28), isWasher ? mats.metal : mats.darkMetal);
  drumRing.position.set(cx, drumY, frontZ + 0.025);
  parent.add(drumGlass, drumRing);
}

// ==================== [BÖLÜM 4: SOL & SAĞ L KÖŞE] ====================
function createPentagonPlate(upSpan, UD, thickness, isLeft) {
  const shape = new THREE.Shape();
  if (isLeft) {
    shape.moveTo(0, 0); shape.lineTo(upSpan, 0); shape.lineTo(upSpan, UD); shape.lineTo(UD, upSpan); shape.lineTo(0, upSpan);
  } else {
    shape.moveTo(0, 0); shape.lineTo(0, upSpan); shape.lineTo(-UD, upSpan); shape.lineTo(-upSpan, UD); shape.lineTo(-upSpan, 0);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
}

function buildCornerWing(side, totalW, D, UD, T, gap, plinthH, fullH, backZ) {
  const isLeft = (side === 'left');
  const cornerWallId = isLeft ? 'corner-left' : 'corner-right';
  const returnWallId = isLeft ? 'return-left' : 'return-right';
  const cd = isLeft ? state.cornerDataLeft : state.cornerDataRight;
  const retArr = isLeft ? state.returnSectionsLeft : state.returnSectionsRight;
  const retWidthsCm = getReturnWidthsCm(side);

  const wingD = getWingDepthCm() / 100;
  const mainCornerD = state.category === 'bunk' ? Math.max(0.92, D) : D;
  const cornerSpanX = getCornerSpanCm(side) / 100;
  const cornerSpanZ = mainCornerD + 0.30;
  const upSpan = getUpperCornerSpanCm(side) / 100;

  const isKitchenStyle = ['kitchen', 'coffee', 'bathroom'].includes(state.category);
  const baseH = 0.74, splashH = 0.58, upperH = Math.max(0.35, (fullH - plinthH) - baseH - splashH), upperY = plinthH + baseH + splashH;
  const filler = 0.04, cornerWallX = isLeft ? (-totalW / 2 - cornerSpanX) : (totalW / 2 + cornerSpanX), sign = isLeft ? 1 : -1;

  const h1 = cd.hingeFlip ? (isLeft ? 'left' : 'right') : (isLeft ? 'right' : 'left');
  const h2 = cd.hingeFlip ? (isLeft ? 'right' : 'left') : (isLeft ? 'left' : 'right');

  // --- A) ALT KÖŞE DOLABI (TAM KAPALI GÖVDE - MERDİVEN/DOLAP ARASI BOŞLUKSUZ) ---
  const cH = isKitchenStyle ? baseH : Math.max(0.4, fullH - plinthH);
  const arm1W = cornerSpanX, arm1CX = cornerWallX + sign * (arm1W / 2);
  const arm2D = cornerSpanZ - mainCornerD, arm2CX = cornerWallX + sign * (wingD / 2), arm2CZ = backZ + mainCornerD + arm2D / 2;
  const cBaseKey = makeTargetKey(cornerWallId, 0, 'base');

  if (state.mountType === 'plinth') {
    addBox(cabinetRoot, arm1W, plinthH, mainCornerD - 0.04, arm1CX, plinthH / 2, backZ + (mainCornerD - 0.04) / 2, mats.plinth);
    addBox(cabinetRoot, wingD - 0.04, plinthH, arm2D, arm2CX, plinthH / 2, arm2CZ, mats.plinth);
  }

  addBox(cabinetRoot, arm1W, T, mainCornerD, arm1CX, plinthH + T / 2, backZ + mainCornerD / 2, mats.carcass);
  addBox(cabinetRoot, arm1W, T, mainCornerD, arm1CX, plinthH + cH - T / 2, backZ + mainCornerD / 2, mats.carcass);
  addBox(cabinetRoot, wingD, T, arm2D, arm2CX, plinthH + T / 2, arm2CZ, mats.carcass);
  addBox(cabinetRoot, wingD, T, arm2D, arm2CX, plinthH + cH - T / 2, arm2CZ, mats.carcass);
  addBox(cabinetRoot, arm1W, cH, T, arm1CX, plinthH + cH / 2, backZ + T / 2, mats.carcass);
  addBox(cabinetRoot, T, cH, cornerSpanZ, cornerWallX + sign * (T / 2), plinthH + cH / 2, backZ + cornerSpanZ / 2, mats.carcass);
  // Ana duvara ve dönüş kanadına bitişen kapatma yan dikmeleri
  addBox(cabinetRoot, T, cH, mainCornerD, cornerWallX + sign * (arm1W - T / 2), plinthH + cH / 2, backZ + mainCornerD / 2, mats.carcass);
  addBox(cabinetRoot, wingD, cH, T, arm2CX, plinthH + cH / 2, backZ + cornerSpanZ - T / 2, mats.carcass);
  addBox(cabinetRoot, filler, cH, filler, cornerWallX + sign * (wingD + filler / 2), plinthH + cH / 2, backZ + mainCornerD + filler / 2, mats.door);

  for (let rs = 1; rs <= (cd.baseShelves || 0); rs++) {
    addBox(cabinetRoot, arm1W - 2 * T, T, mainCornerD - 0.04, arm1CX, plinthH + (cH / ((cd.baseShelves || 0) + 1)) * rs, backZ + mainCornerD / 2, mats.shelf);
  }

  registerHitBox(cabinetRoot, cornerSpanX, cH, cornerSpanZ, cornerWallX + sign * cornerSpanX / 2, plinthH + cH / 2, backZ + cornerSpanZ / 2, cornerWallId, 0, 'base');
  if (isTargetSelected(cornerWallId, 0, 'base')) addSelectionOutline(cabinetRoot, cornerSpanX, cH, cornerSpanZ, cornerWallX + sign * cornerSpanX / 2, plinthH + cH / 2, backZ + cornerSpanZ / 2);

  if (isKitchenStyle) {
    addBox(cabinetRoot, arm1W, 0.035, mainCornerD + 0.02, arm1CX, plinthH + baseH + 0.017, backZ + (mainCornerD + 0.02) / 2, mats.countertop);
    addBox(cabinetRoot, wingD + 0.02, 0.035, arm2D, cornerWallX + sign * ((wingD + 0.02) / 2), plinthH + baseH + 0.017, arm2CZ, mats.countertop);
  }

  if (cd.baseDoorMode !== 'open') {
    const leafW1 = Math.max(0.18, cornerSpanX - wingD - filler);
    const leafW2 = Math.max(0.18, arm2D - filler);
    addCabinetDoors(cabinetRoot, leafW1, cH, cornerWallX + sign * (wingD + filler + leafW1 / 2), plinthH, backZ + mainCornerD, cd.baseDoorMode, gap, 'hinged', h1, cBaseKey);
    const door2Group = new THREE.Group();
    door2Group.position.set(cornerWallX + sign * wingD, 0, backZ + mainCornerD + filler + leafW2 / 2);
    door2Group.rotation.y = isLeft ? (Math.PI / 2) : (-Math.PI / 2);
    addCabinetDoors(door2Group, leafW2, cH, 0, plinthH, 0, cd.baseDoorMode, gap, 'hinged', h2, cBaseKey);
    cabinetRoot.add(door2Group);
  }

  // --- B) ÜST KÖŞE DOLABI ---
  if (isKitchenStyle) {
    const cUpKey = makeTargetKey(cornerWallId, 0, 'upper');

    if (cd.upperStyle === '90deg') {
      const uArm1CX = cornerWallX + sign * (upSpan / 2), uArm2D = upSpan - UD;
      const uArm2CX = cornerWallX + sign * (UD / 2), uArm2CZ = backZ + UD + uArm2D / 2;

      addBox(cabinetRoot, upSpan, T, UD, uArm1CX, upperY + T / 2, backZ + UD / 2, mats.carcass);
      addBox(cabinetRoot, upSpan, T, UD, uArm1CX, upperY + upperH - T / 2, backZ + UD / 2, mats.carcass);
      addBox(cabinetRoot, UD, T, uArm2D, uArm2CX, upperY + T / 2, uArm2CZ, mats.carcass);
      addBox(cabinetRoot, UD, T, uArm2D, uArm2CX, upperY + upperH - T / 2, uArm2CZ, mats.carcass);
      addBox(cabinetRoot, upSpan, upperH, T, uArm1CX, upperY + upperH / 2, backZ + T / 2, mats.carcass);
      addBox(cabinetRoot, T, upperH, upSpan, cornerWallX + sign * (T / 2), upperY + upperH / 2, backZ + upSpan / 2, mats.carcass);
      addBox(cabinetRoot, filler, upperH, filler, cornerWallX + sign * (UD + filler / 2), upperY + upperH / 2, backZ + UD + filler / 2, mats.door);

      for (let us = 1; us <= (cd.upperShelves || 0); us++) {
        addBox(cabinetRoot, upSpan - 0.04, T, UD - 0.03, uArm1CX, upperY + (upperH / ((cd.upperShelves || 0) + 1)) * us, backZ + UD / 2, mats.shelf);
      }

      if (cd.upperDoorMode !== 'open') {
        const uLeafW = Math.max(0.16, uArm2D - filler);
        addCabinetDoors(cabinetRoot, uLeafW, upperH, cornerWallX + sign * (UD + filler + uLeafW / 2), upperY, backZ + UD, cd.upperDoorMode, gap, 'hinged', h1, cUpKey);
        const uDoor2 = new THREE.Group();
        uDoor2.position.set(cornerWallX + sign * UD, 0, backZ + UD + filler + uLeafW / 2);
        uDoor2.rotation.y = isLeft ? (Math.PI / 2) : (-Math.PI / 2);
        addCabinetDoors(uDoor2, uLeafW, upperH, 0, upperY, 0, cd.upperDoorMode, gap, 'hinged', h2, cUpKey);
        cabinetRoot.add(uDoor2);
      }
    } else {
      const pentGeo = createPentagonPlate(upSpan, UD, T, isLeft);
      const upShelfYs = [upperY + T, upperY + upperH];
      for (let us = 1; us <= (cd.upperShelves || 0); us++) upShelfYs.push(upperY + (upperH / ((cd.upperShelves || 0) + 1)) * us);
      upShelfYs.forEach((py, pi) => {
        const plate = new THREE.Mesh(pentGeo, pi < 2 ? mats.carcass : mats.shelf);
        plate.rotation.x = Math.PI / 2; plate.position.set(cornerWallX, py, backZ);
        plate.castShadow = true; plate.receiveShadow = true;
        cabinetRoot.add(plate);
      });

      addBox(cabinetRoot, upSpan, upperH, T, cornerWallX + sign * upSpan / 2, upperY + upperH / 2, backZ + T / 2, mats.carcass);
      addBox(cabinetRoot, T, upperH, upSpan, cornerWallX + sign * T / 2, upperY + upperH / 2, backZ + upSpan / 2, mats.carcass);
      addBox(cabinetRoot, T, upperH, UD, cornerWallX + sign * (upSpan - T / 2), upperY + upperH / 2, backZ + UD / 2, mats.carcass);
      addBox(cabinetRoot, UD, upperH, T, cornerWallX + sign * UD / 2, upperY + upperH / 2, backZ + upSpan - T / 2, mats.carcass);

      if (cd.upperDoorMode !== 'open') {
        const diagLen = Math.hypot(upSpan - UD, upSpan - UD);
        const diagGroup = new THREE.Group();
        diagGroup.position.set(cornerWallX + sign * (upSpan + UD) / 2, 0, backZ + (UD + upSpan) / 2);
        diagGroup.rotation.y = isLeft ? (Math.PI / 4) : (-Math.PI / 4);
        addCabinetDoors(diagGroup, diagLen, upperH, 0, upperY, 0, cd.upperDoorMode, gap, 'hinged', h1, cUpKey);
        cabinetRoot.add(diagGroup);
      }
    }

    registerHitBox(cabinetRoot, upSpan, upperH, upSpan, cornerWallX + sign * upSpan / 2, upperY + upperH / 2, backZ + upSpan / 2, cornerWallId, 0, 'upper');
    if (isTargetSelected(cornerWallId, 0, 'upper')) addSelectionOutline(cabinetRoot, upSpan, upperH, upSpan, cornerWallX + sign * upSpan / 2, upperY + upperH / 2, backZ + upSpan / 2);

    const bridgeW = cornerSpanX - upSpan;
    if (bridgeW > 0.04) {
      const bridgeCX = cornerWallX + sign * (upSpan + bridgeW / 2);
      buildCarcassBox(cabinetRoot, bridgeW, upperH, UD, bridgeCX, upperY, backZ, T, cornerWallId, 0, 'upper');
      addShelves(cabinetRoot, bridgeW, upperH, UD - 0.03, bridgeCX, upperY, backZ, 2, T);
      addCabinetDoors(cabinetRoot, bridgeW, upperH, bridgeCX, upperY, backZ + UD, cd.upperDoorMode, gap, 'hinged', h1, cUpKey);
    }
  }

  // --- C) ALT & BOY L DÖNÜŞ KANADI ---
  const lowerWing = new THREE.Group();
  lowerWing.position.set(cornerWallX, 0, backZ + cornerSpanZ);
  lowerWing.rotation.y = isLeft ? (Math.PI / 2) : (-Math.PI / 2);

  let curPos = 0;
  retArr.forEach((rSec, m) => {
    const lowModW = (retWidthsCm[m] || 60) / 100;
    const localCX = isLeft ? -(curPos + lowModW / 2) : (curPos + lowModW / 2);
    const isSelRBase = isTargetSelected(returnWallId, m, 'base');
    const rInfo = BASE_LAYOUT_TYPES[rSec.baseType] || {};
    const rSys = rSec.doorSystem || 'hinged', rStyle = rSec.doorMode || 'door';
    const rKey = makeTargetKey(returnWallId, m, 'base');
    const rVZone = rSec.vDivZone !== undefined ? rSec.vDivZone : 0;
    const isFloorApp = ['base_dishwasher', 'base_washer', 'tall_fridge'].includes(rSec.baseType);
    const rRecessed = (rSys === 'sliding') || (!!rSec.hiddenDrawers && rStyle !== 'open');

    if (!isFloorApp) buildPlinthOrLegs(lowerWing, lowModW, plinthH, wingD, localCX, 0, true, rKey);

    if (rSec.baseType === 'tall_fridge') {
      const fridgeH = Math.min(fullH, 1.82);
      const topCabH = Math.max(0, fullH - fridgeH - 0.02);
      const fW = lowModW - 0.03;
      addBox(lowerWing, fW, fridgeH, wingD - 0.02, localCX, fridgeH / 2, (wingD - 0.02) / 2, mats.applianceSteel);
      addBox(lowerWing, fW + 0.004, 0.008, 0.01, localCX, fridgeH * 0.36, wingD - 0.015, mats.darkMetal);
      registerHitBox(lowerWing, lowModW, fridgeH, wingD, localCX, fridgeH / 2, wingD / 2, returnWallId, m, 'base');
      if (topCabH > 0.18) {
        const topY = fridgeH + 0.02;
        buildCarcassBox(lowerWing, lowModW, topCabH, wingD, localCX, topY, 0, T, returnWallId, m, 'base');
        addCabinetDoors(lowerWing, lowModW, topCabH, localCX, topY, wingD, 'door', gap, rSys, null, rKey);
      }
      if (isSelRBase) addSelectionOutline(lowerWing, lowModW, fullH, wingD, localCX, fullH / 2, wingD / 2);
    }
    else if (rInfo.isTall || !isKitchenStyle) {
      const h = Math.max(0.4, fullH - plinthH);
      buildCarcassBox(lowerWing, lowModW, h, wingD, localCX, plinthH, 0, T, returnWallId, m, 'base');
      if (rSec.baseType === 'tall_oven_tower') {
        const lowH = 0.72, ovenH = 0.59, microH = 0.38, topH = Math.max(0, h - lowH - ovenH - microH);
        addDrawerStack(lowerWing, lowModW, lowH, wingD, localCX, plinthH, 0, 2, T, gap, rKey, false);
        addBox(lowerWing, lowModW - 0.04, ovenH - 0.02, wingD - 0.04, localCX, plinthH + lowH + ovenH / 2, wingD / 2, mats.ovenGlass);
        addBox(lowerWing, lowModW - 0.14, 0.018, 0.025, localCX, plinthH + lowH + ovenH - 0.09, wingD, mats.metal);
        addBox(lowerWing, lowModW - 0.04, microH - 0.02, wingD - 0.04, localCX, plinthH + lowH + ovenH + microH / 2, wingD / 2, mats.ovenGlass);
        if (topH > 0.18) addCabinetDoors(lowerWing, lowModW, topH, localCX, plinthH + lowH + ovenH + microH, wingD, 'door', gap, rSys, null, rKey);
      } else if (rSec.customStack && rSec.customStack.length > 0) {
        renderCustomStackLayers(lowerWing, rSec.customStack, lowModW, h, wingD, localCX, plinthH, 0, T, gap, rSys, rKey, false);
      } else {
        const nDr = effDrawers(rSec), totDrH = Math.min(h * 0.65, nDr * 0.19);
        if (nDr > 0) {
          addDrawerStack(lowerWing, lowModW, totDrH, wingD, localCX, plinthH, 0, nDr, T, gap, rKey, rRecessed);
          if (h - totDrH > 0.05) addBox(lowerWing, lowModW - 2 * T, T, wingD - 0.02, localCX, plinthH + totDrH + T / 2, (wingD - 0.02) / 2, mats.carcass);
        }
        addShelves(lowerWing, lowModW, h - totDrH, wingD - 0.03, localCX, plinthH + totDrH, 0, rSec.baseShelves, T);
        addVerticalDividers(lowerWing, lowModW, h - totDrH, wingD, localCX, plinthH + totDrH, 0, rSec.verticalDividers || 0, T, rSec.baseShelves, rVZone);
        if (rStyle !== 'open') {
          const coverFull = (rSys === 'sliding') || !!rSec.hiddenDrawers;
          addCabinetDoors(lowerWing, lowModW, coverFull ? h : (h - totDrH), localCX, coverFull ? plinthH : (plinthH + totDrH), wingD, rStyle, gap, rSys, null, rKey);
        }
      }
      if (isSelRBase) addSelectionOutline(lowerWing, lowModW, h, wingD, localCX, plinthH + h / 2, wingD / 2);
    } else {
      const appTotalH = plinthH + baseH;
      addBox(lowerWing, lowModW, 0.035, wingD + 0.02, localCX, plinthH + baseH + 0.017, (wingD + 0.02) / 2, mats.countertop);
      if (rSec.baseType === 'base_dishwasher') {
        addBox(lowerWing, lowModW - 0.02, appTotalH - 0.01, wingD - 0.02, localCX, (appTotalH - 0.01) / 2, wingD / 2, mats.applianceSteel);
        addBox(lowerWing, lowModW - 0.06, 0.08, 0.01, localCX, appTotalH - 0.08, wingD - 0.005, mats.darkMetal);
        registerHitBox(lowerWing, lowModW, appTotalH, wingD, localCX, appTotalH / 2, wingD / 2, returnWallId, m, 'base');
      } else if (rSec.baseType === 'base_washer') {
        buildLaundryMachineMesh(lowerWing, lowModW - 0.02, appTotalH - 0.01, wingD - 0.03, localCX, (appTotalH - 0.01) / 2, wingD / 2, true);
        registerHitBox(lowerWing, lowModW, appTotalH, wingD, localCX, appTotalH / 2, wingD / 2, returnWallId, m, 'base');
      } else {
        buildCarcassBox(lowerWing, lowModW, baseH, wingD, localCX, plinthH, 0, T, returnWallId, m, 'base');
        if (rSec.baseType === 'base_oven') {
          addBox(lowerWing, lowModW - 0.06, 0.01, wingD - 0.12, localCX, plinthH + baseH + 0.038, wingD / 2, mats.ovenGlass);
          addBox(lowerWing, lowModW - 0.04, baseH - 0.14, wingD - 0.03, localCX, plinthH + baseH / 2 + 0.05, wingD / 2, mats.ovenGlass);
        } else if (rSec.baseType === 'base_sink') {
          addBox(lowerWing, lowModW - 0.16, 0.012, wingD - 0.18, localCX, plinthH + baseH + 0.038, wingD / 2, mats.metal);
          buildFaucetMesh(lowerWing, localCX, plinthH + baseH + 0.04, 0.12, 0.24);
          if (rStyle !== 'open') addCabinetDoors(lowerWing, lowModW, baseH, localCX, plinthH, wingD, rStyle, gap, rSys, null, rKey);
        } else if (rSec.baseType === 'base_drawers') {
          addDrawerStack(lowerWing, lowModW, baseH, wingD, localCX, plinthH, 0, effDrawers(rSec), T, gap, rKey, !!rSec.hiddenDrawers);
          if (rSec.hiddenDrawers && rStyle !== 'open') addCabinetDoors(lowerWing, lowModW, baseH, localCX, plinthH, wingD, rStyle, gap, rSys, null, rKey);
        } else {
          addShelves(lowerWing, lowModW, baseH, wingD - 0.03, localCX, plinthH, 0, rSec.baseShelves, T);
          addVerticalDividers(lowerWing, lowModW, baseH, wingD, localCX, plinthH, 0, rSec.verticalDividers || 0, T, rSec.baseShelves, rVZone);
          if (rStyle !== 'open') addCabinetDoors(lowerWing, lowModW, baseH, localCX, plinthH, wingD, rStyle, gap, rSys, null, rKey);
        }
      }
      if (isSelRBase) addSelectionOutline(lowerWing, lowModW, isFloorApp ? appTotalH : baseH, wingD, localCX, isFloorApp ? appTotalH / 2 : (plinthH + baseH / 2), wingD / 2);
    }

    curPos += lowModW;
  });
  cabinetRoot.add(lowerWing);

  // --- D) ÜST L DÖNÜŞ KANADI ---
  if (isKitchenStyle) {
    const upperWing = new THREE.Group();
    upperWing.position.set(cornerWallX, 0, backZ + upSpan);
    upperWing.rotation.y = isLeft ? (Math.PI / 2) : (-Math.PI / 2);

    const bridgeD = cornerSpanZ - upSpan;
    if (bridgeD > 0.04) {
      const bCX = isLeft ? -(bridgeD / 2) : (bridgeD / 2);
      buildCarcassBox(upperWing, bridgeD, upperH, UD, bCX, upperY, 0, T, cornerWallId, 0, 'upper');
      addShelves(upperWing, bridgeD, upperH, UD - 0.03, bCX, upperY, 0, 2, T);
      addCabinetDoors(upperWing, bridgeD, upperH, bCX, upperY, UD, cd.upperDoorMode, gap, 'hinged', h2, makeTargetKey(cornerWallId, 0, 'upper'));
    }

    let uCur = bridgeD;
    retArr.forEach((rSec, m) => {
      const uModW = (retWidthsCm[m] || 60) / 100;
      if (rSec.upperType !== 'upper_none' && !BASE_LAYOUT_TYPES[rSec.baseType]?.isTall) {
        const localCX = isLeft ? -(uCur + uModW / 2) : (uCur + uModW / 2);
        buildUpperCabinet(upperWing, rSec, returnWallId, m, uModW, upperH, UD, localCX, upperY, 0, T, isTargetSelected(returnWallId, m, 'upper'), gap);
      }
      uCur += uModW;
    });
    cabinetRoot.add(upperWing);
  }
}

// ==================== [BÖLÜM 5: 3D PARÇA YARDIMCILARI] ====================
function addBox(parent, w, h, d, x, y, z, mat) {
  if (w <= 0.001 || h <= 0.001 || d <= 0.001) return null;
  const mesh = new THREE.Mesh(unitBoxGeo, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildPlinthOrLegs(parent, w, plinthH, D, cx, backZ, allowPlinthDrawer = true, targetKey = '') {
  if (state.mountType === 'plinth') {
    if (state.plinthDrawers && allowPlinthDrawer) addPlinthDrawer(parent, w, plinthH, D, cx, backZ, false, targetKey);
    else addBox(parent, w - 0.004, plinthH, Math.max(0.15, D - 0.05), cx, plinthH / 2, backZ + Math.max(0.15, D - 0.05) / 2, mats.plinth);
  } else if (state.mountType === 'legs') {
    const lx = w / 2 - 0.035, lz = Math.max(0.1, D - 0.05);
    [[-lx, 0.04], [lx, 0.04], [-lx, lz], [lx, lz]].forEach(([ox, oz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, plinthH, 10), mats.darkMetal);
      leg.position.set(cx + ox, plinthH / 2, backZ + oz); leg.castShadow = true;
      parent.add(leg);
    });
    if (state.plinthDrawers && allowPlinthDrawer) addPlinthDrawer(parent, w, plinthH, D, cx, backZ, true, targetKey);
  }
}

function registerHitBox(parent, w, h, d, x, y, z, wall, idx, zone) {
  const hitMesh = new THREE.Mesh(unitBoxGeo, new THREE.MeshBasicMaterial({ visible: false }));
  hitMesh.scale.set(w, h, d + 0.04);
  hitMesh.position.set(x, y, z);
  hitMesh.userData = { wall, idx, zone };
  parent.add(hitMesh);
  clickableMeshes.push(hitMesh);
}

function buildCarcassBox(parent, w, h, d, cx, y0, backZ, T, wall, idx, zone) {
  addBox(parent, T, h, d, cx - w / 2 + T / 2, y0 + h / 2, backZ + d / 2, mats.carcass);
  addBox(parent, T, h, d, cx + w / 2 - T / 2, y0 + h / 2, backZ + d / 2, mats.carcass);
  addBox(parent, w - 2 * T, T, d, cx, y0 + T / 2, backZ + d / 2, mats.carcass);
  addBox(parent, w - 2 * T, T, d, cx, y0 + h - T / 2, backZ + d / 2, mats.carcass);
  addBox(parent, w - 0.01, h - 0.01, 0.008, cx, y0 + h / 2, backZ + 0.008, mats.carcass);
  if (wall) registerHitBox(parent, w, h, d, cx, y0 + h / 2, backZ + d / 2, wall, idx, zone);
}

function buildUpperCabinet(parent, sec, wall, idx, w, upperH, UD, cx, upperStartY, backZ, T, isSelUpper, gap) {
  const uH = sec.upperType === 'upper_hood' ? upperH * 0.72 : upperH;
  const uY = sec.upperType === 'upper_hood' ? upperStartY + upperH * 0.28 : upperStartY;
  const upKey = makeTargetKey(wall, idx, 'upper');

  buildCarcassBox(parent, w, uH, UD, cx, uY, backZ, T, wall, idx, 'upper');
  addShelves(parent, w, uH, Math.max(0.12, UD - 0.03), cx, uY, backZ, sec.upperShelves, T);

  if (sec.upperType === 'upper_hood') addBox(parent, w - 0.04, 0.06, UD + 0.08, cx, uY - 0.03, backZ + (UD + 0.08) / 2, mats.darkMetal);

  if (sec.upperType === 'upper_mirror') {
    addCabinetDoors(parent, w, uH, cx, uY, backZ + UD, 'mirror', gap, sec.upperDoorSystem || 'hinged', null, upKey);
    addBox(parent, w - 0.06, 0.008, 0.02, cx, uY - 0.004, backZ + UD * 0.5, mats.ledGlow);
  } else if (sec.upperType !== 'upper_open') {
    const upStyle = sec.upperType === 'upper_glass' ? 'glass' : 'door';
    addCabinetDoors(parent, w, uH, cx, uY, backZ + UD, upStyle, gap, sec.upperDoorSystem || 'hinged', null, upKey);
  }
  if (isSelUpper) addSelectionOutline(parent, w, uH, UD, cx, uY + uH / 2, backZ + UD / 2);
}

function addShelves(parent, w, h, d, cx, y0, backZ, count, T) {
  if (!count || count <= 0) return;
  const step = h / (count + 1);
  for (let i = 1; i <= count; i++) addBox(parent, w - 2 * T - 0.004, T, d, cx, y0 + i * step, backZ + d / 2 + 0.01, mats.shelf);
}

function addVerticalDividers(parent, w, h, d, cx, y0, backZ, count, T, shelvesCount = 0, zone = [0]) {
  if (!count || count <= 0) return;

  let bays = [];
  if (zone === 'all' || shelvesCount <= 0) {
    bays = ['all'];
  } else if (Array.isArray(zone)) {
    bays = zone.filter(b => b >= 0 && b <= shelvesCount);
  } else if (zone === 'top') {
    bays = [shelvesCount];
  } else if (zone === 'bottom' || zone === undefined) {
    bays = [0];
  } else {
    bays = [Math.min(shelvesCount, Math.max(0, parseInt(zone, 10) || 0))];
  }

  if (bays.length === 0) return;
  const stepX = (w - 2 * T) / (count + 1);

  if (bays[0] === 'all') {
    const divH = h - 2 * T;
    if (divH <= 0.04) return;
    for (let i = 1; i <= count; i++) {
      addBox(parent, T, divH, d - 0.03, (cx - w / 2 + T) + i * stepX, y0 + T + divH / 2, backZ + (d - 0.03) / 2 + 0.01, mats.shelf);
    }
    return;
  }

  const stepY = h / (shelvesCount + 1);
  bays.forEach(bayIdx => {
    const botY = bayIdx === 0 ? (y0 + T) : (y0 + bayIdx * stepY + T / 2);
    const topY = bayIdx === shelvesCount ? (y0 + h - T) : (y0 + (bayIdx + 1) * stepY - T / 2);
    const divH = topY - botY;
    if (divH <= 0.04) return;
    for (let i = 1; i <= count; i++) {
      addBox(parent, T, divH, d - 0.03, (cx - w / 2 + T) + i * stepX, botY + divH / 2, backZ + (d - 0.03) / 2 + 0.01, mats.shelf);
    }
  });
}

function addHangingRod(parent, w, cx, y, z) {
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, w, 12), mats.metal);
  rod.rotation.z = Math.PI / 2; rod.position.set(cx, y, z);
  parent.add(rod);
}

function addSelectionOutline(parent, w, h, d, cx, cy, cz) {
  const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.014, h + 0.014, d + 0.025));
  const line = new THREE.LineSegments(edges, mats.outline);
  line.position.set(cx, cy, cz);
  parent.add(line);
}

// ==================== [BÖLÜM 6: TIKLAMA, ANİMASYON & KAMERA] ====================
function onCanvasClick(e) {
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const mouse = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (hits.length > 0) {
    const { wall, idx, zone } = hits[0].object.userData;
    selectTarget(wall, idx, zone);
  } else {
    deselectSection();
  }
}

function animate3D() {
  requestAnimationFrame(animate3D);
  stepDoorDrawerAnimations();
  controls.update();
  renderer.render(scene, camera);
}

function resetCameraView(preset) {
  if (!camera || !controls) return;
  const totalW = (getSectionWidthsCm().reduce((a, b) => a + b, 0) + getCornerSpanCm('left') + getCornerSpanCm('right')) / 100;
  const dist = Math.max(4.0, totalW * 1.28);

  if (preset === 'front') {
    camera.position.set(0, 1.35, dist);
    controls.target.set(0, 1.05, 0);
  } else if (preset === 'left') {
    camera.position.set(-dist * 0.78, 1.75, dist * 0.65);
    controls.target.set(-totalW * 0.25, 1.05, 0.2);
  } else if (preset === 'right') {
    camera.position.set(dist * 0.78, 1.75, dist * 0.65);
    controls.target.set(totalW * 0.25, 1.05, 0.2);
  } else if (preset === 'top') {
    camera.position.set(0, dist * 1.15, 1.8);
    controls.target.set(0, 1.05, 0);
  } else {
    const xDir = state.wallShape === 'l-right' ? -0.48 : (state.wallShape === 'u-shape' ? 0.15 : 0.48);
    camera.position.set(dist * xDir, 1.95, dist * 0.94);
    controls.target.set(0, 1.05, 0);
  }
  controls.update();
}

function onWindowResize() {
  const container = document.getElementById('viewport3d');
  if (!container || !camera || !renderer || container.clientWidth === 0) return;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}
