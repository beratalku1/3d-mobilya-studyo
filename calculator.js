// ==================== [CANLI MALİYET MOTORU (U-TİPİ + AYNALI KAPAK + RAYLI KAPAK)] ====================
const HINGE_PRICE = 85;
const SLIDING_KIT_PRICE = 1450;
const BACK_PRICE_M2 = 300;
const GLASS_PRICE_M2 = 1800;
const MIRROR_PRICE_M2 = 1400;
const VANITY_SINK_PRICE = 3200;
const COUNTERTOP_MT_PRICE = 1250;
const SHEET_PRICE = 2350;
const FIXED_COST = 4500;
const HANDLE_PRICE = {
  normal_bar: { p: 120 }, knob: { p: 60 }, wood_handle: { p: 180 }, leather: { p: 220 },
  alu_profile: { p: 450, perM: true }, edge_pull: { p: 150 }, recessed: { p: 200 },
  bevel_45: { p: 40, perM: true }, gola: { p: 600, perM: true }, nirvana: { p: 700, perM: true }, push_open: { p: 180 }
};

const NO_BODY = ['base_dishwasher', 'base_washer'];
const NO_FRONT = ['base_oven', 'tall_oven_tower', 'tall_laundry_tower'];
const hingesPerDoor = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5;

function calculateLivePrice() {
  const R = WORKSHOP_RULES, kerf = R.sawKerf, gap = R.doorGap;
  const baseFits = computeMainWallFits(state.depth, 28, 22);
  const upFits   = computeMainWallFits(state.upperDepth, 26, 16);
  const D = state.depth * 10, UD = state.upperDepth * 10;
  const plinth = getPlinthCm() * 10;
  const fullH = state.height * 10;
  const BASE_H = 740, upperFull = Math.max(350, (fullH - plinth) - 740 - 580);

  const slide = DRAWER_SLIDE_SYSTEMS[state.drawerSlide];
  const matObj = DOOR_MATERIALS[state.doorMaterial];
  const hp = HANDLE_PRICE[state.handleType] || { p: 120 };

  let mdfArea = 0, backArea = 0, frontArea = 0, glassArea = 0, mirrorArea = 0;
  let countertopMeters = 0, hinges = 0, handleCost = 0, totalDrawers = 0, extraFixtureCost = 0;

  const addPanel = (w, h, count = 1) => {
    if (w > 0 && h > 0 && count > 0) mdfArea += ((w + kerf) * (h + kerf) * count) / 1e6;
  };
  const addHandle = (count, wMm) => {
    handleCost += hp.perM ? count * (wMm / 1000) * hp.p : count * hp.p;
  };
  const addDoor = (w, h, doorStyle = 'door', doorSystem = 'hinged') => {
    if (h <= gap || doorStyle === 'open') return;
    const nd = doorSystem === 'sliding' ? 2 : (w > 650 ? 2 : 1);
    const dw = Math.floor(w / nd) - gap, dh = h - gap;
    const a = ((dw + kerf) * (dh + kerf) * nd) / 1e6;
    if (doorStyle === 'glass') glassArea += a;
    else if (doorStyle === 'mirror') { frontArea += a; mirrorArea += a; }
    else frontArea += a;

    if (doorSystem === 'sliding') extraFixtureCost += SLIDING_KIT_PRICE;
    else hinges += nd * hingesPerDoor(dh);
    addHandle(nd, dw);
  };
  const addDrawers = (w, totH, count) => {
    if (count <= 0) return;
    totalDrawers += count;
    const dh = totH / count;
    const boxW = Math.max(150, w - 36 - slide.clearanceMm);
    frontArea += (count * (w - gap) * (dh - gap)) / 1e6;
    if (!slide.metalSide) { addPanel(D - 60, 140, count * 2); addPanel(boxW, 140, count * 2); }
    else addPanel(boxW, 140, count);
    backArea += (count * boxW * (D - 60)) / 1e6;
    addHandle(count, w - gap);
  };

  // --- ANA DUVAR ---
  state.sectionsData.forEach((s, i) => {
    const fit = baseFits[i], upFit = upFits[i];
    if (fit.skip) return;

    const w = fit.widthCm * 10, fD = fit.depthCm * 10, type = s.baseType;
    const b = BASE_LAYOUT_TYPES[type] || {};
    const secTotalH = getSectionHeightCm(s, i) * 10;
    const mode = s.doorMode || 'door', dSys = s.doorSystem || 'hinged';

    if (!NO_BODY.includes(type)) {
      const h = (type === 'tall_desk_unit' || type === 'low_desk') ? secTotalH
        : (b.isTall || b.isLow ? Math.max(350, secTotalH - plinth) : (s.customH ? Math.max(350, secTotalH - plinth) : BASE_H));

      addPanel(h, fD, 2);
      addPanel(w - 36, fD, type === 'low_desk' ? 1 : 2);
      if (type !== 'low_desk') backArea += (h * w) / 1e6;
      if (!b.isTall) countertopMeters += w / 1000;

      if ((state.mountType === 'plinth' || state.mountType === 'legs') && state.plinthDrawers && type !== 'low_desk' && type !== 'tall_desk_unit' && type !== 'tall_laundry_tower') {
        addDrawers(w, 130, 1);
      }

      if (s.customStack && s.customStack.length > 0 && b.isTall) {
        const sumCm = s.customStack.reduce((a, l) => a + (l.hCm || 30), 0);
        s.customStack.forEach((l) => {
          const lh = ((l.hCm || 30) / Math.max(1, sumCm)) * h;
          addPanel(w - 36, fD - 20, 1 + (l.shelves || 0));
          if (l.kind === 'drawer') addDrawers(w, lh, 1);
          else if (l.kind !== 'open') addDoor(w, lh, l.kind, dSys);
        });
      } else {
        addPanel(w - 36, fD - 30, s.baseShelves || 0);
        if (type === 'base_vanity') {
          extraFixtureCost += VANITY_SINK_PRICE;
          const nDr = effDrawers(s);
          if (nDr > 0) addDrawers(w, h, nDr);
          else addDoor(w, h, mode, dSys);
        } else if (type === 'tall_laundry_tower') {
          addPanel(w - 36, fD, 2);
          if (h > 1950) addDoor(w, h - 1750, 'door', dSys);
        } else if (type === 'tall_oven_tower') {
          addDrawers(w, 720, 2);
          addDoor(w, Math.max(200, h - 720 - 590 - 380), 'door', dSys);
        } else if (type === 'tall_fridge') {
          addDoor(w, Math.max(0, h - 1780), 'door', dSys);
        } else if (type === 'tall_desk_unit') {
          countertopMeters += w / 1000;
          addDrawers(w, 140, 1);
          if (h > 1530) addDoor(w, h - 1330, mode, dSys);
        } else if (type === 'tall_tier_door') {
          addDoor(w, h * 0.38, mode, dSys);
        } else if (type === 'tall_tier_drawer') {
          addDrawers(w, h * 0.38, effDrawers(s));
        } else if (type === 'low_desk') {
          addDrawers(w, 140, 1);
        } else {
          const nDr = effDrawers(s);
          const totDrH = b.isTall ? Math.min(h * 0.65, nDr * 190) : (nDr > 0 ? h : 0);
          if (nDr > 0) addDrawers(w, totDrH, nDr);
          if (!NO_FRONT.includes(type) && type !== 'base_drawers') {
            const dh = dSys === 'sliding' ? h : Math.max(0, h - totDrH);
            if (dh > 50) addDoor(w, dh, mode, dSys);
          }
        }
      }
    } else {
      countertopMeters += w / 1000;
    }

    if (!b.isTall && !upFit.skip && s.upperType && s.upperType !== 'upper_none' && state.slopeType === 'none') {
      const uW = upFit.widthCm * 10, uD = upFit.depthCm * 10;
      const uH = s.upperType === 'upper_hood' ? upperFull * 0.72 : (b.isLow ? Math.min(650, upperFull) : upperFull);
      addPanel(uH, uD, 2); addPanel(uW - 36, uD, 2 + (s.upperShelves || 0));
      backArea += (uH * uW) / 1e6;
      const uStyle = s.upperType === 'upper_mirror' ? 'mirror' : (s.upperType === 'upper_glass' ? 'glass' : (s.upperType === 'upper_open' ? 'open' : 'door'));
      addDoor(uW, uH, uStyle, s.upperDoorSystem || 'hinged');
    }
  });

  // --- SOL VE/VEYA SAĞ L KÖŞE & KANATLAR ---
  const addWingPrice = (side) => {
    const cornerSpanMm = getCornerSpanCm(side) * 10;
    if (cornerSpanMm <= 0) return;
    const upSpanMm = getUpperCornerSpanCm(side) * 10;
    const retNetMm = getReturnNetCm(side) * 10;
    const retUpNetMm = getUpperReturnNetCm(side) * 10;
    const cd = side === 'left' ? state.cornerDataLeft : state.cornerDataRight;
    const retArr = side === 'left' ? state.returnSectionsLeft : state.returnSectionsRight;
    const isKitchenStyle = ['kitchen', 'coffee', 'bathroom'].includes(state.category);
    const cH = isKitchenStyle ? BASE_H : Math.max(400, fullH - plinth);

    addPanel(cornerSpanMm, D, 3); addPanel(cornerSpanMm, cH, 2);
    addDoor(300, cH, cd.baseDoorMode); addDoor(300, cH, cd.baseDoorMode);
    if (isKitchenStyle) {
      countertopMeters += (cornerSpanMm + 300) / 1000;
      addPanel(upSpanMm, upSpanMm, 2); addPanel(upSpanMm, upperFull, 2);
      addDoor(420, upperFull, cd.upperDoorMode);
    }

    const rCount = Math.max(1, retArr.length);
    const lowW = retNetMm / rCount, upW = retUpNetMm / rCount;
    retArr.forEach((rSec) => {
      if ((state.mountType === 'plinth' || state.mountType === 'legs') && state.plinthDrawers) addDrawers(lowW, 130, 1);
      addPanel(cH, D, 2); addPanel(lowW - 36, D, 2 + (rSec.baseShelves || 0));
      backArea += (cH * lowW) / 1e6;
      if (isKitchenStyle) countertopMeters += lowW / 1000;
      if (rSec.baseType === 'base_drawers') addDrawers(lowW, cH, effDrawers(rSec));
      else addDoor(lowW, cH, rSec.doorMode || 'door', rSec.doorSystem || 'hinged');

      if (isKitchenStyle && rSec.upperType !== 'upper_none') {
        addPanel(upperFull, UD, 2); addPanel(upW - 36, UD, 2 + (rSec.upperShelves || 0));
        backArea += (upperFull * upW) / 1e6;
        const uStyle = rSec.upperType === 'upper_glass' ? 'glass' : (rSec.upperType === 'upper_open' ? 'open' : 'door');
        addDoor(upW, upperFull, uStyle, rSec.upperDoorSystem || 'hinged');
      }
    });
  };

  if (hasLeftWing())  addWingPrice('left');
  if (hasRightWing()) addWingPrice('right');

  const sheetM2 = (R.sheetNetW / 1000) * (R.sheetNetH / 1000);
  const sheets = Math.max(1, Math.ceil(mdfArea / (sheetM2 * 0.82)));
  const total = sheets * SHEET_PRICE
    + frontArea * (SHEET_PRICE / sheetM2 + (matObj.m2Diff || 0))
    + backArea * BACK_PRICE_M2
    + glassArea * GLASS_PRICE_M2
    + mirrorArea * MIRROR_PRICE_M2
    + countertopMeters * COUNTERTOP_MT_PRICE
    + totalDrawers * slide.price
    + hinges * HINGE_PRICE
    + handleCost
    + extraFixtureCost
    + FIXED_COST;

  const roundedPrice = Math.round(total / 100) * 100;
  const badge = document.getElementById('livePriceBadge');
  if (badge) badge.textContent = roundedPrice.toLocaleString('tr-TR') + ' ₺';
  const meta = document.getElementById('hardwareMeta');
  if (meta) meta.textContent = `${sheets} Plaka • ${hinges} Menteşe • ${totalDrawers} Çekmece`;
  return roundedPrice;
}
