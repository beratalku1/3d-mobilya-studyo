// ==================== [ODA, SOL/SAĞ DUVARLAR, KOLONLAR, KİRİŞLER & MERDİVEN EĞİMİ] ====================
let archGroup, leftWallMesh, rightWallMesh, roomWallMat, columnMat, beamMat, slopeMat;

function buildStudioRoom(targetScene) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ color: 0x232730, roughness: 0.82, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  targetScene.add(floor);

  const grid = new THREE.GridHelper(18, 36, 0x333b4a, 0x222732);
  grid.position.y = 0.002;
  targetScene.add(grid);

  roomWallMat = new THREE.MeshStandardMaterial({ color: 0x2c323e, roughness: 0.92, side: THREE.DoubleSide });
  columnMat   = new THREE.MeshStandardMaterial({ color: 0x525c6e, roughness: 0.85 });
  beamMat     = new THREE.MeshStandardMaterial({ color: 0x475163, roughness: 0.85 });
  slopeMat    = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.88, transparent: true, opacity: 0.88 });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.4), roomWallMat);
  backWall.position.set(0, 2.2, -0.35);
  backWall.receiveShadow = true;
  targetScene.add(backWall);

  // Bağımsız Sol ve Sağ Oda Duvarları (Aynı anda ikisi de açılabilir!)
  leftWallMesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), roomWallMat);
  leftWallMesh.rotation.y = Math.PI / 2;
  leftWallMesh.visible = false;
  leftWallMesh.receiveShadow = true;
  targetScene.add(leftWallMesh);

  rightWallMesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), roomWallMat);
  rightWallMesh.rotation.y = -Math.PI / 2;
  rightWallMesh.visible = false;
  rightWallMesh.receiveShadow = true;
  targetScene.add(rightWallMesh);

  archGroup = new THREE.Group();
  targetScene.add(archGroup);
}

function updateRoomArchitecture(totalW, D, backZ) {
  if (!archGroup) return;

  archGroup.traverse((obj) => {
    if (obj.isMesh && obj.geometry && obj.geometry !== unitBoxGeo) obj.geometry.dispose();
  });
  while (archGroup.children.length > 0) archGroup.remove(archGroup.children[0]);

  const leftSpan = getCornerSpanCm('left') / 100;
  const rightSpan = getCornerSpanCm('right') / 100;

  // 1) Sol ve Sağ Duvar Görünürlüğü (Bağımsız duvar veya L/U köşe)
  if (leftWallMesh) {
    const showL = hasLeftWing() || state.showLeftWall;
    leftWallMesh.visible = showL;
    if (showL) leftWallMesh.position.set(-totalW / 2 - leftSpan - 0.01, 2.2, backZ + 2.95);
  }
  if (rightWallMesh) {
    const showR = hasRightWing() || state.showRightWall;
    rightWallMesh.visible = showR;
    if (showR) rightWallMesh.position.set(totalW / 2 + rightSpan + 0.01, 2.2, backZ + 2.95);
  }

  // 2) Dikey Kolonlar & Yatay Kirişler
  state.columns.forEach((col) => {
    if (col.type === 'beam') {
      const bw = col.wCm / 100, bh = col.hCm / 100, bd = col.dCm / 100;
      const mesh = new THREE.Mesh(unitBoxGeo, beamMat);
      mesh.scale.set(bw, bh, bd);
      mesh.position.set(col.xCm / 100, col.yCm / 100 + bh / 2, backZ + bd / 2);
      mesh.castShadow = true; mesh.receiveShadow = true;
      archGroup.add(mesh);
    } else {
      const cw = col.wCm / 100, cd = col.dCm / 100, ch = 3.2;
      const mesh = new THREE.Mesh(unitBoxGeo, columnMat);
      mesh.scale.set(cw, ch, cd);
      mesh.position.set(col.xCm / 100, ch / 2, backZ + cd / 2);
      mesh.castShadow = true; mesh.receiveShadow = true;
      archGroup.add(mesh);
    }
  });

  // 3) Merdiven Altı / Eğimli Tavan
  if (state.slopeType !== 'none') {
    const hHigh = state.height / 100 + 0.06;
    const hLow  = state.slopeLowCm / 100 + 0.06;
    const leftY  = state.slopeType === 'left' ? hLow : hHigh;
    const rightY = state.slopeType === 'left' ? hHigh : hLow;

    const spanX = totalW + 0.3;
    const dy = rightY - leftY;
    const slab = new THREE.Mesh(unitBoxGeo, slopeMat);
    slab.scale.set(Math.hypot(spanX, dy), 0.14, D + 0.35);
    slab.position.set(0, (leftY + rightY) / 2 + 0.07, backZ + (D + 0.35) / 2);
    slab.rotation.z = Math.atan2(dy, spanX);
    slab.castShadow = true; slab.receiveShadow = true;
    archGroup.add(slab);
  }
}

function buildHumanScaleFigure() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, transparent: true, opacity: 0.65 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), mat);
  head.position.y = 1.63;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.62, 16), mat);
  torso.position.y = 1.18;
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.86, 12), mat);
  legL.position.set(-0.075, 0.43, 0);
  const legR = legL.clone();
  legR.position.x = 0.075;
  g.add(head, torso, legL, legR);
  return g;
}
