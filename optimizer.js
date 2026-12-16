// ==================== [2D GİYOTİN PLAKA KESİM OPTİMİZASYON MOTORU] ====================
// Yatar testere ve CNC nesting için çoklu sezgisel (Multi-Heuristic) 2D Guillotine Packer

const OPT_PALETTE = [
  '#fde68a', '#bae6fd', '#bbf7d0', '#fed7aa', '#ddd6fe',
  '#fbcfe8', '#a7f3d0', '#c7d2fe', '#fef08a', '#fecaca'
];

function isWoodOrDoorMaterial(matName) {
  const s = String(matName || '').toLowerCase();
  return s.includes('meşe') || s.includes('ceviz') || s.includes('ahşap') || s.includes('masif');
}

function resolvePieceRotation(part, grainMode) {
  if (grainMode === 'free') return true;
  if (grainMode === 'locked') return false;
  // Otomatik mod: Ahşap damarlı kapaklarda su yolunu koru, düz renk/gövde/arkalıkta serbest bırak
  return !isWoodOrDoorMaterial(part.material);
}

function packMaterialWithStrategy(items, usableW, usableH, kerf, sortMode, splitRule, fitRule) {
  const list = items.map(it => ({ ...it }));

  if (sortMode === 'area') list.sort((a, b) => (b.lenMm * b.widMm) - (a.lenMm * a.widMm));
  else if (sortMode === 'maxSide') list.sort((a, b) => Math.max(b.lenMm, b.widMm) - Math.max(a.lenMm, a.widMm) || (b.lenMm * b.widMm) - (a.lenMm * a.widMm));
  else if (sortMode === 'len') list.sort((a, b) => b.lenMm - a.lenMm || b.widMm - a.widMm);
  else if (sortMode === 'wid') list.sort((a, b) => b.widMm - a.widMm || b.lenMm - a.lenMm);
  else if (sortMode === 'perim') list.sort((a, b) => (b.lenMm + b.widMm) - (a.lenMm + a.widMm));

  const sheets = [];
  const unplaced = [];

  function openNewSheet() {
    const s = {
      placed: [],
      freeRects: [{ x: 0, y: 0, w: usableW, h: usableH }]
    };
    sheets.push(s);
    return s;
  }

  function scoreFit(rect, pw, ph) {
    const remW = rect.w - pw;
    const remH = rect.h - ph;
    if (fitRule === 'baf') {
      return (rect.w * rect.h) - (pw * ph);
    }
    // BSSF: Best Short Side Fit (kısa kenar artığını minimize et)
    return Math.min(remW, remH) * 10000 + Math.max(remW, remH);
  }

  function findBestPlacement(piece) {
    let best = null;
    for (let si = 0; si < sheets.length; si++) {
      const frs = sheets[si].freeRects;
      for (let ri = 0; ri < frs.length; ri++) {
        const r = frs[ri];
        const orientations = [{ pw: piece.lenMm, ph: piece.widMm, rotated: false }];
        if (piece.canRotate && piece.lenMm !== piece.widMm) {
          orientations.push({ pw: piece.widMm, ph: piece.lenMm, rotated: true });
        }
        for (const o of orientations) {
          if (o.pw <= r.w && o.ph <= r.h) {
            const sc = scoreFit(r, o.pw, o.ph);
            // İlk açık plakaları hafifçe önceliklendir ki son plaka boş kalsın
            const totalSc = sc + si * 5;
            if (!best || totalSc < best.score) {
              best = { sheetIdx: si, rectIdx: ri, pw: o.pw, ph: o.ph, rotated: o.rotated, score: totalSc };
            }
          }
        }
      }
    }
    return best;
  }

  function splitFreeRect(sheet, rectIdx, pw, ph) {
    const r = sheet.freeRects.splice(rectIdx, 1)[0];
    const remW = r.w - pw - kerf;
    const remH = r.h - ph - kerf;

    let horizontalCut = true;
    if (splitRule === 'horiz') horizontalCut = true;
    else if (splitRule === 'vert') horizontalCut = false;
    else if (splitRule === 'sas') horizontalCut = remW < remH;
    else if (splitRule === 'las') horizontalCut = remW >= remH;

    if (horizontalCut) {
      // Yatay giyotin kesim (2800 mm boy boyunca şerit kesimi)
      if (remW > 0) sheet.freeRects.push({ x: r.x + pw + kerf, y: r.y, w: remW, h: ph });
      if (remH > 0) sheet.freeRects.push({ x: r.x, y: r.y + ph + kerf, w: r.w, h: remH });
    } else {
      // Dikey giyotin kesim (2100 mm en boyunca şerit kesimi)
      if (remW > 0) sheet.freeRects.push({ x: r.x + pw + kerf, y: r.y, w: remW, h: r.h });
      if (remH > 0) sheet.freeRects.push({ x: r.x, y: r.y + ph + kerf, w: pw, h: remH });
    }
  }

  for (const piece of list) {
    const fitsNormal = piece.lenMm <= usableW && piece.widMm <= usableH;
    const fitsRot = piece.canRotate && piece.widMm <= usableW && piece.lenMm <= usableH;
    if (!fitsNormal && !fitsRot) {
      unplaced.push(piece);
      continue;
    }

    let best = findBestPlacement(piece);
    if (!best) {
      openNewSheet();
      best = findBestPlacement(piece);
    }

    if (best) {
      const sheet = sheets[best.sheetIdx];
      const r = sheet.freeRects[best.rectIdx];
      sheet.placed.push({
        ...piece,
        x: r.x,
        y: r.y,
        w: best.pw,
        h: best.ph,
        rotated: best.rotated
      });
      splitFreeRect(sheet, best.rectIdx, best.pw, best.ph);
    } else {
      unplaced.push(piece);
    }
  }

  // Son plakadaki en büyük tek parça artık alanı hesapla (marangozlukta büyük tek parça fire değerlidir)
  let lastSheetMaxOffcut = 0;
  if (sheets.length > 0) {
    const lastFr = sheets[sheets.length - 1].freeRects;
    for (const f of lastFr) {
      const a = f.w * f.h;
      if (a > lastSheetMaxOffcut) lastSheetMaxOffcut = a;
    }
  }

  return { sheets, unplaced, lastSheetMaxOffcut };
}

function optimizeCutPlan(partsList, config = {}) {
  const sheetL = Math.max(200, parseInt(config.sheetL || 2800, 10));
  const sheetW = Math.max(200, parseInt(config.sheetW || 2100, 10));
  const trim = Math.max(0, parseInt(config.trim ?? 10, 10));
  const kerf = Math.max(0, parseFloat(config.kerf ?? 4));
  const grainMode = config.grainMode || 'auto';

  const usableW = Math.max(100, sheetL - trim * 2);
  const usableH = Math.max(100, sheetW - trim * 2);
  const fullSheetArea = sheetL * sheetW;

  // Malzemeye göre grupla
  const groupMap = new Map();
  partsList.forEach((p, idx) => {
    const mat = p.material || '18mm Gövde (MDFlam)';
    if (!groupMap.has(mat)) groupMap.set(mat, []);
    const qty = Math.max(1, parseInt(p.qty || 1, 10));
    const canRotate = resolvePieceRotation(p, grainMode);
    for (let q = 0; q < qty; q++) {
      groupMap.get(mat).push({
        partNo: idx + 1,
        colorIdx: idx % OPT_PALETTE.length,
        name: p.name || `Parça #${idx + 1}`,
        material: mat,
        lenMm: Math.round(p.lenMm),
        widMm: Math.round(p.widMm),
        bandLen: p.bandLen || 0,
        bandWid: p.bandWid || 0,
        note: p.note || '',
        canRotate
      });
    }
  });

  const sorts = ['maxSide', 'area', 'len', 'wid', 'perim'];
  const splits = ['horiz', 'vert', 'sas', 'las'];
  const fits = ['bssf', 'baf'];

  const groups = [];
  let grandTotalSheets = 0;
  let grandUsedAreaMm2 = 0;
  let grandTotalSheetAreaMm2 = 0;
  let grandPlacedCount = 0;
  let grandReusableOffcutMm2 = 0;
  const allUnplaced = [];

  for (const [material, items] of groupMap.entries()) {
    let bestRes = null;

    for (const sm of sorts) {
      for (const sp of splits) {
        for (const ft of fits) {
          const res = packMaterialWithStrategy(items, usableW, usableH, kerf, sm, sp, ft);
          if (!bestRes) {
            bestRes = res;
            continue;
          }
          const betterUnplaced = res.unplaced.length < bestRes.unplaced.length;
          const sameUnplaced = res.unplaced.length === bestRes.unplaced.length;
          const betterSheets = sameUnplaced && res.sheets.length < bestRes.sheets.length;
          const sameSheets = sameUnplaced && res.sheets.length === bestRes.sheets.length;
          const betterOffcut = sameSheets && res.lastSheetMaxOffcut > bestRes.lastSheetMaxOffcut;

          if (betterUnplaced || betterSheets || betterOffcut) bestRes = res;
        }
      }
    }

    let matUsedMm2 = 0;
    const enrichedSheets = bestRes.sheets.map((sh, sIdx) => {
      const usedMm2 = sh.placed.reduce((a, p) => a + p.w * p.h, 0);
      const efficiency = +((usedMm2 / fullSheetArea) * 100).toFixed(1);
      const wastePct = +(100 - efficiency).toFixed(1);
      const reusableOffcuts = sh.freeRects.filter(f => f.w >= 200 && f.h >= 200);
      const reusableMm2 = reusableOffcuts.reduce((a, f) => a + f.w * f.h, 0);

      matUsedMm2 += usedMm2;
      grandReusableOffcutMm2 += reusableMm2;
      grandPlacedCount += sh.placed.length;

      return {
        sheetNo: sIdx + 1,
        placed: sh.placed,
        freeRects: sh.freeRects,
        usedM2: +(usedMm2 / 1e6).toFixed(2),
        efficiency,
        wastePct,
        reusableOffcuts
      };
    });

    const matSheetArea = enrichedSheets.length * fullSheetArea;
    const matEff = matSheetArea > 0 ? +((matUsedMm2 / matSheetArea) * 100).toFixed(1) : 0;

    grandTotalSheets += enrichedSheets.length;
    grandUsedAreaMm2 += matUsedMm2;
    grandTotalSheetAreaMm2 += matSheetArea;
    bestRes.unplaced.forEach(u => allUnplaced.push(u));

    groups.push({
      material,
      sheetCount: enrichedSheets.length,
      pieceCount: items.length - bestRes.unplaced.length,
      efficiency: matEff,
      wastePct: +(100 - matEff).toFixed(1),
      sheets: enrichedSheets,
      unplaced: bestRes.unplaced
    });
  }

  const overallEfficiency = grandTotalSheetAreaMm2 > 0
    ? +((grandUsedAreaMm2 / grandTotalSheetAreaMm2) * 100).toFixed(1)
    : 0;

  return {
    config: { sheetL, sheetW, trim, kerf, usableW, usableH, grainMode },
    summary: {
      totalSheets: grandTotalSheets,
      placedPieces: grandPlacedCount,
      overallEfficiency,
      overallWaste: +(100 - overallEfficiency).toFixed(1),
      usedAreaM2: +(grandUsedAreaMm2 / 1e6).toFixed(2),
      reusableOffcutM2: +(grandReusableOffcutMm2 / 1e6).toFixed(2)
    },
    groups,
    unplaced: allUnplaced
  };
}

// ==================== [VEKTÖREL SVG PLAKA ÇİZİCİ] ====================
function renderSheetSVG(sheet, cfg, svgUid) {
  const { sheetL, sheetW, trim, usableW, usableH } = cfg;
  const patId = `hatch_${svgUid}`;

  let partsSvg = '';

  // Kullanılabilir artık (fire) alanları çiz
  sheet.freeRects.forEach(f => {
    const x = trim + f.x, y = trim + f.y;
    partsSvg += `<rect x="${x}" y="${y}" width="${f.w}" height="${f.h}" fill="url(#${patId})" stroke="#475569" stroke-width="3" stroke-dasharray="14 10"/>`;
    if (f.w >= 200 && f.h >= 140) {
      const fSize = Math.max(28, Math.min(46, Math.min(f.w, f.h) * 0.16));
      partsSvg += `<text x="${x + f.w / 2}" y="${y + f.h / 2}" text-anchor="middle" dominant-baseline="middle" fill="#64748b" font-size="${fSize}" font-family="JetBrains Mono, monospace" font-weight="600">${Math.round(f.w)}×${Math.round(f.h)}</text>`;
    }
  });

  // Yerleşen parçaları çiz
  sheet.placed.forEach(p => {
    const x = trim + p.x, y = trim + p.y;
    const fill = OPT_PALETTE[p.colorIdx % OPT_PALETTE.length];
    const minSide = Math.min(p.w, p.h);

    partsSvg += `<rect x="${x}" y="${y}" width="${p.w}" height="${p.h}" fill="${fill}" stroke="#0f172a" stroke-width="4"/>`;

    // PVC Kenar Bandı göstergeleri (kırmızı-turuncu kalın çizgi)
    const bHoriz = p.rotated ? p.bandWid : p.bandLen; // Üst/alt kenar (p.w boyunca)
    const bVert  = p.rotated ? p.bandLen : p.bandWid; // Sol/sağ kenar (p.h boyunca)
    const inset = 10;
    if (bHoriz >= 1) partsSvg += `<line x1="${x + inset}" y1="${y + inset}" x2="${x + p.w - inset}" y2="${y + inset}" stroke="#dc2626" stroke-width="9"/>`;
    if (bHoriz >= 2) partsSvg += `<line x1="${x + inset}" y1="${y + p.h - inset}" x2="${x + p.w - inset}" y2="${y + p.h - inset}" stroke="#dc2626" stroke-width="9"/>`;
    if (bVert >= 1)  partsSvg += `<line x1="${x + inset}" y1="${y + inset}" x2="${x + inset}" y2="${y + p.h - inset}" stroke="#dc2626" stroke-width="9"/>`;
    if (bVert >= 2)  partsSvg += `<line x1="${x + p.w - inset}" y1="${y + inset}" x2="${x + p.w - inset}" y2="${y + p.h - inset}" stroke="#dc2626" stroke-width="9"/>`;

    // Etiket (parça boyutuna göre otomatik ölçeklenir)
    const dimText = `${p.w}×${p.h}${p.rotated ? ' ↻' : ''}`;
    const cx = x + p.w / 2, cy = y + p.h / 2;

    if (p.w >= 160 && p.h >= 90) {
      const fMain = Math.max(28, Math.min(54, minSide * 0.22, p.w * 0.13));
      const showName = p.h >= 150 && p.w >= 260;
      const shortName = p.name.length > 22 ? p.name.slice(0, 20) + '…' : p.name;
      partsSvg += `<text x="${cx}" y="${showName ? cy - fMain * 0.45 : cy}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="${fMain}" font-family="JetBrains Mono, monospace" font-weight="800">#${p.partNo} ${dimText}</text>`;
      if (showName) {
        const fSub = Math.max(24, Math.min(38, fMain * 0.68));
        partsSvg += `<text x="${cx}" y="${cy + fMain * 0.62}" text-anchor="middle" dominant-baseline="middle" fill="#334155" font-size="${fSub}" font-family="Inter, sans-serif" font-weight="600">${shortName.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`;
      }
    } else if (minSide >= 55) {
      const fMini = Math.max(22, Math.min(34, minSide * 0.48));
      const verticalText = p.h > p.w * 1.6;
      const tf = verticalText ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
      partsSvg += `<text x="${cx}" y="${cy}"${tf} text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="${fMini}" font-family="JetBrains Mono, monospace" font-weight="800">#${p.partNo} ${p.w}×${p.h}</text>`;
    }
  });

  return `
    <svg viewBox="0 0 ${sheetL} ${sheetW}" class="w-full h-auto block rounded-lg border border-slate-700 bg-[#e2e8f0]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="${patId}" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="36" stroke="#94a3b8" stroke-width="5" stroke-opacity="0.35"/>
        </pattern>
      </defs>
      <!-- Tam Plaka (2800x2100) + Kenar Temizleme Bölgesi -->
      <rect x="0" y="0" width="${sheetL}" height="${sheetW}" fill="#cbd5e1"/>
      ${trim > 0 ? `<rect x="${trim}" y="${trim}" width="${usableW}" height="${usableH}" fill="#f8fafc" stroke="#ef4444" stroke-width="5" stroke-dasharray="22 14"/>` : `<rect x="0" y="0" width="${sheetL}" height="${sheetW}" fill="#f8fafc"/>`}
      ${partsSvg}
    </svg>`;
}
