// ==================== [2D GİYOTİN PLAKA KESİM OPTİMİZASYON & OPERATÖR SIRA MOTORU] ====================
const OPT_PALETTE = [
  '#fde68a', '#bae6fd', '#bbf7d0', '#fed7aa', '#ddd6fe',
  '#fbcfe8', '#a7f3d0', '#c7d2fe', '#fef08a', '#fecaca'
];

function optRnd(v) { return Math.round(v * 10) / 10; }
function optEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function isWoodOrDoorMaterial(matName) {
  const s = String(matName || '').toLowerCase();
  return s.includes('meşe') || s.includes('ceviz') || s.includes('ahşap') || s.includes('masif');
}

function resolvePieceRotation(part, grainMode) {
  if (grainMode === 'free') return true;
  if (grainMode === 'locked') return false;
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
    const s = { placed: [], cuts: [], cutCounter: 0, freeRects: [{ x: 0, y: 0, w: usableW, h: usableH }] };
    sheets.push(s);
    return s;
  }

  function scoreFit(rect, pw, ph) {
    const remW = rect.w - pw, remH = rect.h - ph;
    if (fitRule === 'baf') return (rect.w * rect.h) - (pw * ph);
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
          if (o.pw <= r.w + 0.01 && o.ph <= r.h + 0.01) {
            const totalSc = scoreFit(r, o.pw, o.ph) + si * 5;
            if (!best || totalSc < best.score) {
              best = { sheetIdx: si, rectIdx: ri, pw: o.pw, ph: o.ph, rotated: o.rotated, score: totalSc };
            }
          }
        }
      }
    }
    return best;
  }

  function splitFreeRect(sheet, rectIdx, pw, ph, placedPiece) {
    const r = sheet.freeRects.splice(rectIdx, 1)[0];
    const remW = optRnd(r.w - pw - kerf);
    const remH = optRnd(r.h - ph - kerf);
    const hasRightExcess = (r.w - pw) > 0.4;
    const hasBottomExcess = (r.h - ph) > 0.4;
    const rw = optRnd(r.w), rh = optRnd(r.h);
    const pieceLabel = `#${placedPiece.partNo} ${placedPiece.name} (${pw}×${ph})`;

    let horizontalCut = true;
    if (splitRule === 'horiz') horizontalCut = true;
    else if (splitRule === 'vert') horizontalCut = false;
    else if (splitRule === 'sas') horizontalCut = remW < remH;
    else if (splitRule === 'las') horizontalCut = remW >= remH;

    if (!hasRightExcess && !hasBottomExcess) {
      sheet.cuts.push({ cutNo: null, dir: 'exact', fromSize: `${rw}×${rh}`, fenceMm: pw, resultText: `${pieceLabel} (tam ölçü)`, remnantText: '-' });
      return;
    }

    if (horizontalCut) {
      if (hasBottomExcess) {
        sheet.cutCounter++;
        sheet.cuts.push({
          cutNo: sheet.cutCounter, dir: 'H',
          x1: r.x, y1: optRnd(r.y + ph + kerf / 2), x2: optRnd(r.x + r.w), y2: optRnd(r.y + ph + kerf / 2),
          fromSize: `${rw}×${rh}`, fenceMm: ph,
          resultText: hasRightExcess ? `Şerit ${rw}×${ph}` : pieceLabel,
          remnantText: remH > 0 ? `${rw}×${remH}` : 'Fire (kerf)'
        });
      }
      if (hasRightExcess) {
        sheet.cutCounter++;
        sheet.cuts.push({
          cutNo: sheet.cutCounter, dir: 'V',
          x1: optRnd(r.x + pw + kerf / 2), y1: r.y, x2: optRnd(r.x + pw + kerf / 2), y2: optRnd(r.y + ph),
          fromSize: `${rw}×${ph}`, fenceMm: pw,
          resultText: pieceLabel,
          remnantText: remW > 0 ? `${remW}×${ph}` : 'Fire (kerf)'
        });
      }
      if (remW > 0) sheet.freeRects.push({ x: optRnd(r.x + pw + kerf), y: r.y, w: remW, h: ph });
      if (remH > 0) sheet.freeRects.push({ x: r.x, y: optRnd(r.y + ph + kerf), w: r.w, h: remH });
    } else {
      if (hasRightExcess) {
        sheet.cutCounter++;
        sheet.cuts.push({
          cutNo: sheet.cutCounter, dir: 'V',
          x1: optRnd(r.x + pw + kerf / 2), y1: r.y, x2: optRnd(r.x + pw + kerf / 2), y2: optRnd(r.y + r.h),
          fromSize: `${rw}×${rh}`, fenceMm: pw,
          resultText: hasBottomExcess ? `Şerit ${pw}×${rh}` : pieceLabel,
          remnantText: remW > 0 ? `${remW}×${rh}` : 'Fire (kerf)'
        });
      }
      if (hasBottomExcess) {
        sheet.cutCounter++;
        sheet.cuts.push({
          cutNo: sheet.cutCounter, dir: 'H',
          x1: r.x, y1: optRnd(r.y + ph + kerf / 2), x2: optRnd(r.x + pw), y2: optRnd(r.y + ph + kerf / 2),
          fromSize: `${pw}×${rh}`, fenceMm: ph,
          resultText: pieceLabel,
          remnantText: remH > 0 ? `${pw}×${remH}` : 'Fire (kerf)'
        });
      }
      if (remW > 0) sheet.freeRects.push({ x: optRnd(r.x + pw + kerf), y: r.y, w: remW, h: r.h });
      if (remH > 0) sheet.freeRects.push({ x: r.x, y: optRnd(r.y + ph + kerf), w: pw, h: remH });
    }
  }

  for (const piece of list) {
    const fitsNormal = piece.lenMm <= usableW + 0.01 && piece.widMm <= usableH + 0.01;
    const fitsRot = piece.canRotate && piece.widMm <= usableW + 0.01 && piece.lenMm <= usableH + 0.01;
    if (!fitsNormal && !fitsRot) { unplaced.push(piece); continue; }

    let best = findBestPlacement(piece);
    if (!best) { openNewSheet(); best = findBestPlacement(piece); }

    if (best) {
      const sheet = sheets[best.sheetIdx];
      const r = sheet.freeRects[best.rectIdx];
      const placedPiece = { ...piece, x: r.x, y: r.y, w: best.pw, h: best.ph, rotated: best.rotated };
      sheet.placed.push(placedPiece);
      splitFreeRect(sheet, best.rectIdx, best.pw, best.ph, placedPiece);
    } else {
      unplaced.push(piece);
    }
  }

  let lastSheetMaxOffcut = 0;
  if (sheets.length > 0) {
    for (const f of sheets[sheets.length - 1].freeRects) {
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

  const usableW = Math.max(50, sheetL - trim * 2);
  const usableH = Math.max(50, sheetW - trim * 2);
  const fullSheetArea = sheetL * sheetW;

  const groupMap = new Map();
  (partsList || []).forEach((p, idx) => {
    const lenMm = Math.round(Number(p.lenMm) || 0);
    const widMm = Math.round(Number(p.widMm) || 0);
    if (lenMm <= 0 || widMm <= 0) return;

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
        lenMm, widMm,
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
  let grandTotalSheets = 0, grandUsedAreaMm2 = 0, grandTotalSheetAreaMm2 = 0;
  let grandPlacedCount = 0, grandReusableOffcutMm2 = 0;
  const allUnplaced = [];

  for (const [material, items] of groupMap.entries()) {
    let bestRes = null;
    for (const sm of sorts) {
      for (const sp of splits) {
        for (const ft of fits) {
          const res = packMaterialWithStrategy(items, usableW, usableH, kerf, sm, sp, ft);
          if (!bestRes) { bestRes = res; continue; }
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
        cuts: sh.cuts,
        cutCount: sh.cutCounter,
        usedM2: +(usedMm2 / 1e6).toFixed(2),
        efficiency, wastePct, reusableOffcuts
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

  const overallEfficiency = grandTotalSheetAreaMm2 > 0 ? +((grandUsedAreaMm2 / grandTotalSheetAreaMm2) * 100).toFixed(1) : 0;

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

function renderSheetSVG(sheet, cfg, svgUid, showCuts = true) {
  const { sheetL, sheetW, trim, usableW, usableH } = cfg;
  const patId = `hatch_${svgUid}`;
  let partsSvg = '', cutsSvg = '';

  sheet.freeRects.forEach(f => {
    const x = trim + f.x, y = trim + f.y;
    partsSvg += `<rect x="${x}" y="${y}" width="${f.w}" height="${f.h}" fill="url(#${patId})" stroke="#475569" stroke-width="3" stroke-dasharray="14 10"/>`;
    if (f.w >= 200 && f.h >= 140) {
      const fSize = Math.max(28, Math.min(46, Math.min(f.w, f.h) * 0.16));
      partsSvg += `<text x="${x + f.w / 2}" y="${y + f.h / 2}" text-anchor="middle" dominant-baseline="middle" fill="#64748b" font-size="${fSize}" font-family="JetBrains Mono, monospace" font-weight="600">${Math.round(f.w)}×${Math.round(f.h)}</text>`;
    }
  });

  sheet.placed.forEach(p => {
    const x = trim + p.x, y = trim + p.y;
    const fill = OPT_PALETTE[p.colorIdx % OPT_PALETTE.length];
    const minSide = Math.min(p.w, p.h);

    partsSvg += `<rect x="${x}" y="${y}" width="${p.w}" height="${p.h}" fill="${fill}" stroke="#0f172a" stroke-width="4"/>`;

    const bHoriz = p.rotated ? p.bandWid : p.bandLen;
    const bVert  = p.rotated ? p.bandLen : p.bandWid;
    const inset = 10;
    if (bHoriz >= 1) partsSvg += `<line x1="${x + inset}" y1="${y + inset}" x2="${x + p.w - inset}" y2="${y + inset}" stroke="#dc2626" stroke-width="9"/>`;
    if (bHoriz >= 2) partsSvg += `<line x1="${x + inset}" y1="${y + p.h - inset}" x2="${x + p.w - inset}" y2="${y + p.h - inset}" stroke="#dc2626" stroke-width="9"/>`;
    if (bVert >= 1)  partsSvg += `<line x1="${x + inset}" y1="${y + inset}" x2="${x + inset}" y2="${y + p.h - inset}" stroke="#dc2626" stroke-width="9"/>`;
    if (bVert >= 2)  partsSvg += `<line x1="${x + p.w - inset}" y1="${y + inset}" x2="${x + p.w - inset}" y2="${y + p.h - inset}" stroke="#dc2626" stroke-width="9"/>`;

    const dimText = `${p.w}×${p.h}${p.rotated ? ' ↻' : ''}`;
    const cx = x + p.w / 2, cy = y + p.h / 2;

    if (p.w >= 160 && p.h >= 90) {
      const fMain = Math.max(28, Math.min(54, minSide * 0.22, p.w * 0.13));
      const showName = p.h >= 150 && p.w >= 260;
      const shortName = p.name.length > 22 ? p.name.slice(0, 20) + '…' : p.name;
      partsSvg += `<text x="${cx}" y="${showName ? cy - fMain * 0.45 : cy}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="${fMain}" font-family="JetBrains Mono, monospace" font-weight="800">#${p.partNo} ${dimText}</text>`;
      if (showName) {
        const fSub = Math.max(24, Math.min(38, fMain * 0.68));
        partsSvg += `<text x="${cx}" y="${cy + fMain * 0.62}" text-anchor="middle" dominant-baseline="middle" fill="#334155" font-size="${fSub}" font-family="Inter, sans-serif" font-weight="600">${optEsc(shortName)}</text>`;
      }
    } else if (minSide >= 55) {
      const fMini = Math.max(22, Math.min(34, minSide * 0.48));
      const tf = p.h > p.w * 1.6 ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
      partsSvg += `<text x="${cx}" y="${cy}"${tf} text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="${fMini}" font-family="JetBrains Mono, monospace" font-weight="800">#${p.partNo} ${p.w}×${p.h}</text>`;
    }
  });

  if (showCuts && Array.isArray(sheet.cuts)) {
    const sf = Math.max(0.65, Math.min(1.15, Math.min(sheetL, sheetW) / 2100));
    const bw = Math.round(74 * sf), bh = Math.round(40 * sf), fs = Math.round(25 * sf);
    sheet.cuts.forEach(c => {
      if (!c.cutNo) return;
      const x1 = trim + c.x1, y1 = trim + c.y1, x2 = trim + c.x2, y2 = trim + c.y2;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      cutsSvg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0284c7" stroke-width="${Math.round(6 * sf)}" stroke-dasharray="18 10" stroke-opacity="0.85"/>`;
      if (Math.hypot(x2 - x1, y2 - y1) >= 120) {
        cutsSvg += `<rect x="${mx - bw / 2}" y="${my - bh / 2}" width="${bw}" height="${bh}" rx="${Math.round(10 * sf)}" fill="#0369a1" stroke="#ffffff" stroke-width="3"/>`;
        cutsSvg += `<text x="${mx}" y="${my + 2}" text-anchor="middle" dominant-baseline="middle" fill="#ffffff" font-size="${fs}" font-family="JetBrains Mono, monospace" font-weight="800">K${c.cutNo}</text>`;
      }
    });
  }

  return `
    <svg viewBox="0 0 ${sheetL} ${sheetW}" class="w-full h-auto block rounded-lg border border-slate-700 bg-[#e2e8f0]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="${patId}" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="36" stroke="#94a3b8" stroke-width="5" stroke-opacity="0.35"/>
        </pattern>
      </defs>
      <rect x="0" y="0" width="${sheetL}" height="${sheetW}" fill="#cbd5e1"/>
      ${trim > 0 ? `<rect x="${trim}" y="${trim}" width="${usableW}" height="${usableH}" fill="#f8fafc" stroke="#ef4444" stroke-width="5" stroke-dasharray="22 14"/>` : `<rect x="0" y="0" width="${sheetL}" height="${sheetW}" fill="#f8fafc"/>`}
      ${partsSvg}
      ${cutsSvg}
    </svg>`;
}

function renderCutSequenceHTML(sheet, cfg) {
  const rows = [];
  if (cfg.trim > 0) {
    rows.push(`
      <tr class="bg-rose-500/5">
        <td class="px-2 py-1 font-mono font-bold text-rose-300">K0</td>
        <td class="px-2 py-1 text-rose-300 font-semibold">Gönyeleme</td>
        <td class="px-2 py-1 font-mono font-bold text-white text-right">${cfg.trim} mm</td>
        <td class="px-2 py-1 text-slate-300">${cfg.sheetL}×${cfg.sheetW} → <strong class="text-white">Net ${cfg.usableW}×${cfg.usableH}</strong> (4 kenar temizle)</td>
      </tr>`);
  }

  (sheet.cuts || []).forEach(c => {
    if (c.dir === 'exact') {
      rows.push(`
        <tr>
          <td class="px-2 py-1 font-mono text-emerald-400">✓</td>
          <td class="px-2 py-1 text-emerald-300">Tam Ölçü</td>
          <td class="px-2 py-1 font-mono text-slate-400 text-right">-</td>
          <td class="px-2 py-1 text-slate-200">${c.fromSize} → <strong class="text-amber-300">${optEsc(c.resultText)}</strong></td>
        </tr>`);
      return;
    }
    const dirBadge = c.dir === 'H' ? `<span class="text-sky-300 font-semibold">↔ Boydan</span>` : `<span class="text-indigo-300 font-semibold">↕ Enine</span>`;
    rows.push(`
      <tr>
        <td class="px-2 py-1 font-mono font-bold text-sky-400">K${c.cutNo}</td>
        <td class="px-2 py-1 whitespace-nowrap">${dirBadge}</td>
        <td class="px-2 py-1 font-mono font-bold text-amber-300 text-right whitespace-nowrap">${c.fenceMm} mm</td>
        <td class="px-2 py-1 text-slate-300"><span class="font-mono text-slate-400">${c.fromSize}</span> → <strong class="text-white">${optEsc(c.resultText)}</strong> <span class="text-slate-500 ml-1">(Kalan: ${c.remnantText})</span></td>
      </tr>`);
  });

  return `
    <details open class="bg-[#0b0e16] border border-slate-800 rounded-xl overflow-hidden mt-2">
      <summary class="cursor-pointer px-3 py-2 text-[11px] font-bold text-sky-300 flex items-center justify-between bg-[#0f1420] select-none">
        <span>✂️ Yatar Testere Sıralı Kesim Notu (${sheet.cutCount || 0} kesim • Kerf ${cfg.kerf} mm)</span>
        <span class="text-[10px] text-slate-400 font-normal no-print">Aç / Kapat</span>
      </summary>
      <div class="overflow-x-auto max-h-56 overflow-y-auto print:max-h-none">
        <table class="w-full text-left text-[11px] tabular">
          <thead class="bg-[#0d111b] text-slate-400 text-[9px] uppercase border-b border-slate-800">
            <tr>
              <th class="px-2 py-1.5 w-10">Sıra</th>
              <th class="px-2 py-1.5 w-20">Yön</th>
              <th class="px-2 py-1.5 w-20 text-right">Siper</th>
              <th class="px-2 py-1.5">İşlem (Parça → Çıkan / Kalan)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">${rows.join('')}</tbody>
        </table>
      </div>
    </details>`;
}
