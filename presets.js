// ==================== [BÖLÜM 1: ATÖLYE SABİTLERİ] ====================
const WORKSHOP_RULES = { sheetNetW: 2780, sheetNetH: 2080, mdfThickness: 18, sawKerf: 2, doorGap: 4 };

// ==================== [BÖLÜM 2: KATEGORİYE ÖZEL MODÜLLER] ====================
const BASE_LAYOUT_TYPES = {
  tall_hang_draw:   { label: 'Üst Askı + Alt Çekmece', short: 'Askı+Çekmece', fixedCm: null, isTall: true, defaultMode: 'door', allowedCats: ['wardrobe', 'vestiyer', 'bunk'] },
  tall_double_hang: { label: 'Alt + Üst Çift Askılık', short: 'Çift Askı', fixedCm: null, isTall: true, defaultMode: 'door', allowedCats: ['wardrobe', 'bunk'] },
  tall_long_dress:  { label: 'Uzun Elbise Askısı + Yüklük', short: 'Uzun Askı', fixedCm: null, isTall: true, defaultMode: 'door', allowedCats: ['wardrobe', 'vestiyer'] },
  tall_pantry:      { label: 'Tam Boy Raflı Dolap / Kiler', short: 'Boy Raflı', fixedCm: null, isTall: true, defaultMode: 'door', allowedCats: ['wardrobe', 'kitchen', 'coffee', 'bookcase', 'vestiyer', 'bathroom', 'tvunit', 'bunk'] },

  tall_open_shelf:  { label: 'Açık Raflı Boy Modül', short: 'Açık Raf', fixedCm: null, isTall: true, defaultMode: 'open', noDrawers: true, allowedCats: ['bookcase', 'tvunit', 'vestiyer', 'bunk'] },
  tall_glass:       { label: 'Camlı Vitrin (Boy)', short: 'Cam Vitrin', fixedCm: null, isTall: true, defaultMode: 'glass', allowedCats: ['bookcase', 'coffee', 'tvunit'] },
  tall_tier_door:   { label: 'Alt Kapaklı + Üst Açık Raf', short: 'Kademeli Kapak', fixedCm: null, isTall: true, defaultMode: 'door', noDrawers: true, allowedCats: ['bookcase', 'tvunit', 'vestiyer', 'bunk'] },
  tall_tier_drawer: { label: 'Alt Çekmeceli + Üst Açık Raf', short: 'Kademeli Çekmece', fixedCm: null, isTall: true, defaultMode: 'door', allowedCats: ['bookcase', 'tvunit', 'vestiyer', 'bunk'] },
  tall_desk_unit:   { label: 'Üstü Kitaplıklı Çalışma Masası', short: 'Kitaplıklı Masa', fixedCm: null, isTall: true, defaultMode: 'open', noDrawers: true, allowedCats: ['bookcase', 'wardrobe', 'tvunit', 'bunk'] },

  bunk_double: { label: 'Merdivenli 2 Yataklı Ranza + Kitaplık', short: 'Merdivenli Ranza', fixedCm: 245, isTall: true, defaultMode: 'open', noDrawers: true, allowedCats: ['bunk'] },
  bunk_l_desk: { label: 'L-Tipi Merdivenli & Masalı Ranza', short: 'L-Tipi Ranza', fixedCm: 245, isTall: true, defaultMode: 'open', noDrawers: true, allowedCats: ['bunk'] },
  bunk_desk:   { label: 'Önden Merdivenli Masalı Ranza', short: 'Masalı Ranza', fixedCm: 200, isTall: true, defaultMode: 'open', noDrawers: true, allowedCats: ['bunk'] },
  single_bed:  { label: 'Tek Kişilik Karyola + Alt Çekmece', short: 'Tekli Yatak', fixedCm: 200, isTall: true, defaultMode: 'open', noDrawers: true, allowedCats: ['bunk', 'bedroom'] },

  low_nightstand: { label: '2 Çekmeceli Komodin (50cm)', short: 'Komodin', fixedCm: 50, isLow: true, lowH: 52, allowedCats: ['bedroom', 'bunk'] },
  low_dresser:    { label: '4 Çekmeceli Şifonyer (90cm)', short: 'Şifonyer', fixedCm: 90, isLow: true, lowH: 95, allowedCats: ['bedroom', 'wardrobe'] },

  base_sink:        { label: 'Eviye Altı Dolabı (80cm)', short: 'Eviye (80cm)', fixedCm: 80, noDrawers: true, allowedCats: ['kitchen'] },
  base_dishwasher:  { label: 'Bulaşık Makinesi (60cm)', short: 'Bulaşık M.', fixedCm: 60, noDrawers: true, allowedCats: ['kitchen'] },
  base_oven:        { label: 'Ankastre Fırın & Ocak (60cm)', short: 'Fırın+Ocak', fixedCm: 60, noDrawers: true, allowedCats: ['kitchen'] },
  tall_fridge:      { label: 'Buzdolabı Kabini (85cm)', short: 'Buzdolabı', fixedCm: 85, isTall: true, noDrawers: true, allowedCats: ['kitchen'] },
  tall_oven_tower:  { label: 'Ankastre Fırın Kulesi (60cm)', short: 'Ankastre Kule', fixedCm: 60, isTall: true, noDrawers: true, allowedCats: ['kitchen'] },

  base_vanity:        { label: 'Çanak Lavabo + Alt Dolap (80cm)', short: 'Çanak Lavabo', fixedCm: 80, allowedCats: ['bathroom'] },
  base_washer:        { label: 'Tek Çamaşır Makinesi (65cm)', short: 'Çamaşır M.', fixedCm: 65, noDrawers: true, allowedCats: ['bathroom'] },
  tall_laundry_tower: { label: 'Üst Üste Çamaşır + Kurutma (65cm)', short: 'Çamaşır+Kurutma', fixedCm: 65, isTall: true, noDrawers: true, allowedCats: ['bathroom'] },

  base_drawers: { label: 'Çekmeceli Alt Modül', short: 'Çekmeceli Alt', fixedCm: null, allowedCats: ['kitchen', 'coffee', 'bathroom'] },
  base_doors:   { label: 'Kapaklı & Raflı Alt Modül', short: 'Kapaklı Alt', fixedCm: null, noDrawers: true, allowedCats: ['kitchen', 'coffee', 'bathroom'] },
  low_desk:     { label: 'Sade Çalışma Masası (75cm)', short: 'Sade Masa', fixedCm: null, isLow: true, lowH: 75, noDrawers: true, allowedCats: ['bookcase', 'wardrobe', 'tvunit', 'bunk'] },
  low_console:  { label: 'Alçak Konsol / Bank (85cm)', short: 'Konsol / Bank', fixedCm: null, isLow: true, lowH: 85, allowedCats: ['bookcase', 'tvunit', 'vestiyer', 'bedroom'] }
};

const UPPER_LAYOUT_TYPES = {
  upper_doors:  { label: 'Kapaklı Üst Dolap', short: 'Kapaklı Üst', allowedCats: ['kitchen', 'coffee', 'bathroom', 'bookcase', 'tvunit', 'bedroom'] },
  upper_mirror: { label: 'Aynalı & LED Dolap', short: 'Aynalı Dolap', allowedCats: ['bathroom', 'bedroom'] },
  upper_glass:  { label: 'Cam Vitrin Üst', short: 'Cam Vitrin', allowedCats: ['kitchen', 'coffee', 'bookcase', 'tvunit'] },
  upper_hood:   { label: 'Davlumbaz Modülü', short: 'Davlumbaz', allowedCats: ['kitchen'] },
  upper_open:   { label: 'Açık Raf Üst', short: 'Açık Raf', allowedCats: ['kitchen', 'coffee', 'bookcase', 'tvunit', 'bathroom', 'bedroom'] },
  upper_none:   { label: 'Üst Dolap Yok', short: 'Üst Yok', allowedCats: ['kitchen', 'coffee', 'tvunit', 'bathroom', 'bookcase', 'bedroom'] }
};

// ==================== [BÖLÜM 3: MALZEME, KAPAK, KULP & RAY] ====================
const DOOR_MATERIALS = {
  suntalam:      { name: 'Suntalam', group: 'Melaminli', allowCncProfile: false, m2Diff: 0, roughness: 0.72 },
  mdflam:        { name: 'MDFlam', group: 'Melaminli', allowCncProfile: false, m2Diff: 250, roughness: 0.65 },
  soft_touch:    { name: 'Soft Touch', group: 'Panel', allowCncProfile: false, m2Diff: 550, roughness: 0.85 },
  high_gloss:    { name: 'High Gloss', group: 'Panel', allowCncProfile: false, m2Diff: 500, roughness: 0.12 },
  akrilik:       { name: 'Akrilik', group: 'Panel', allowCncProfile: false, m2Diff: 950, roughness: 0.08 },
  supramat:      { name: 'Supramat', group: 'Panel', allowCncProfile: false, m2Diff: 850, roughness: 0.90 },
  membran:       { name: 'Membran (CNC)', group: 'İşlemeli', allowCncProfile: true, m2Diff: 1100, roughness: 0.48 },
  lake:          { name: 'İpek Mat Lake', group: 'İşlemeli', allowCncProfile: true, m2Diff: 2400, roughness: 0.42 },
  masif_kaplama: { name: 'Masif Kaplama', group: 'Doğal', allowCncProfile: true, m2Diff: 2900, roughness: 0.58 }
};

const DOOR_PROFILES = {
  duz:             { name: 'Düz', requiresCnc: false },
  shaker:          { name: 'Shaker', requiresCnc: true },
  slim_shaker:     { name: 'Slim Shaker', requiresCnc: true },
  bolmeli_shaker:  { name: 'Bölmeli Shaker', requiresCnc: true },
  kemerli_oluklu:  { name: 'Kemerli & Oluklu', requiresCnc: true },
  yari_oluklu:     { name: 'Yarı Oluklu', requiresCnc: true },
  oluklu:          { name: 'Tam Oluklu (Fitilli)', requiresCnc: true },
  cift_cerceve:    { name: 'Çift Çerçeve', requiresCnc: true },
  kademeli_klasik: { name: 'Kademeli Klasik', requiresCnc: true },
  havuz:           { name: 'Havuz', requiresCnc: true },
  country:         { name: 'Country', requiresCnc: true },
  lambri:          { name: 'Lambri (Çıtalı)', requiresCnc: true },
  panjur:          { name: 'Panjur', requiresCnc: true },
  geometrik:       { name: 'Geometrik CNC', requiresCnc: true }
};

const HANDLE_SYSTEMS = {
  normal_bar:      { name: 'Normal Bar', group: 'Dışta' },
  long_bar:        { name: 'Uzun Boy Bar', group: 'Dışta' },
  knob:            { name: 'Düğme (Topuz)', group: 'Dışta' },
  wood_handle:     { name: 'Ahşap Kulp', group: 'Dışta' },
  leather:         { name: 'Deri Kulp', group: 'Dışta' },
  alu_profile:     { name: 'Alüminyum Boy', group: 'Kenarda' },
  edge_pull:       { name: 'Kenar Kulp', group: 'Kenarda' },
  center_recessed: { name: 'Ortadan Gömme', group: 'Gömme' },
  recessed:        { name: 'Gömme Kulp', group: 'Gömme' },
  bevel_45:        { name: '45° Pahlı', group: 'Kenarda' },
  gola:            { name: 'Gola Kanal', group: 'Gövdede' },
  nirvana:         { name: 'Nirvana Siyah', group: 'Gövdede' },
  push_open:       { name: 'Bas-Aç (Kulpsuz)', group: 'Kulpsuz' }
};

const DRAWER_SLIDE_SYSTEMS = {
  klasik: { name: 'Klasik Ray', price: 96, clearanceMm: 25, metalSide: false },
  teleskopik_tam: { name: 'Teleskopik Tam', price: 277, clearanceMm: 26, metalSide: false },
  mandalli_kismi: { name: 'Mandallı Frenli', price: 520, clearanceMm: 42, metalSide: false },
  mandalli_tam: { name: 'Tandem Tam Açılım', price: 1044, clearanceMm: 42, metalSide: false },
  yanakli_tandembox: { name: 'Tandembox Metal', price: 1495, clearanceMm: 75, metalSide: true },
  yanakli_bordurlu: { name: 'Bordürlü Tandembox', price: 1727, clearanceMm: 75, metalSide: true }
};

const SURFACE_TEXTURES = {
  matte_white: { name: 'İpek Beyaz', type: 'solid', hex: '#f3f2ed' },
  sage_green:  { name: 'Adaçayı Yeşili', type: 'solid', hex: '#a3b899' },
  slate_blue:  { name: 'Buzul Mavi', type: 'solid', hex: '#7c9bb8' },
  cashmere:    { name: 'Kaşmir Vizon', type: 'solid', hex: '#cfc8be' },
  anthracite:  { name: 'Mat Antrasit', type: 'solid', hex: '#343a40' },
  navy_blue:   { name: 'Gece Laciverti', type: 'solid', hex: '#263850' },
  terracotta:  { name: 'Kiremit', type: 'solid', hex: '#b3624a' },
  natural_oak: { name: 'Doğal Meşe', type: 'wood', base: '#c58b4e', grain: '#8d5a24' },
  dark_walnut: { name: 'İtalyan Ceviz', type: 'wood', base: '#634026', grain: '#3c2312' }
};

// ==================== [BÖLÜM 4: KATEGORİLER & STATE] ====================
const CATEGORY_PRESETS = {
  kitchen: {
    title: 'Mutfak Dolabı', hasUpperZone: true, globalSliding: 0, w: 345, h: 225, d: 60, upperD: 35, mount: 'plinth',
    sections: [
      { baseType: 'base_sink',       baseShelves: 0, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_doors', upperShelves: 2, upperDoorSystem: 'hinged' },
      { baseType: 'base_dishwasher', baseShelves: 0, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_glass', upperShelves: 2, upperDoorSystem: 'hinged' },
      { baseType: 'base_oven',       baseShelves: 0, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_hood',  upperShelves: 1, upperDoorSystem: 'hinged' },
      { baseType: 'base_drawers',    baseShelves: 0, drawers: 3, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_doors', upperShelves: 2, upperDoorSystem: 'hinged' },
      { baseType: 'tall_fridge',     baseShelves: 1, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none',  upperShelves: 0, upperDoorSystem: 'hinged' }
    ]
  },
  wardrobe: {
    title: 'Gardırop & Gömme Dolap', hasUpperZone: false, globalSliding: 0, w: 270, h: 225, d: 60, upperD: 60, mount: 'plinth',
    sections: [
      { baseType: 'tall_hang_draw',   baseShelves: 1, drawers: 3, hiddenDrawers: true, doorMode: 'door',   doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0, customW: 90 },
      { baseType: 'tall_double_hang', baseShelves: 1, drawers: 0, doorMode: 'mirror', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0, customW: 90 },
      { baseType: 'tall_pantry',      baseShelves: 5, drawers: 0, doorMode: 'door',   doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0, customW: 90 }
    ]
  },
  bunk: {
    title: 'Ranza & Genç Odası', hasUpperZone: false, globalSliding: 0, w: 310, h: 215, d: 95, upperD: 40, mount: 'plinth',
    sections: [
      { baseType: 'bunk_double',    baseShelves: 0, drawers: 2, doorMode: 'open', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0, customW: 245 },
      { baseType: 'tall_tier_door', baseShelves: 4, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0, customW: 65 }
    ]
  },
  bedroom: {
    title: 'Komodin & Şifonyer', hasUpperZone: true, globalSliding: 0, w: 190, h: 210, d: 45, upperD: 25, mount: 'legs',
    sections: [
      { baseType: 'low_nightstand', baseShelves: 0, drawers: 2, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0 },
      { baseType: 'low_dresser',    baseShelves: 0, drawers: 4, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_mirror', upperShelves: 1 },
      { baseType: 'low_nightstand', baseShelves: 0, drawers: 2, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0 }
    ]
  },
  bookcase: {
    title: 'Çalışma Odası & Kitaplık', hasUpperZone: true, globalSliding: 0, w: 280, h: 220, d: 55, upperD: 26, mount: 'plinth',
    sections: [
      { baseType: 'tall_pantry',    baseShelves: 5, drawers: 0, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_none',  upperShelves: 0 },
      { baseType: 'tall_desk_unit', baseShelves: 2, drawers: 1, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_none',  upperShelves: 0, customW: 100 },
      { baseType: 'tall_pantry',    baseShelves: 5, drawers: 0, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_none',  upperShelves: 0 },
      { baseType: 'low_console',    baseShelves: 0, drawers: 3, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_doors', upperShelves: 2 }
    ]
  },
  coffee: {
    title: 'Kahve Köşesi & Kiler', hasUpperZone: true, globalSliding: 0, w: 180, h: 215, d: 50, upperD: 32, mount: 'plinth',
    sections: [
      { baseType: 'base_drawers', baseShelves: 1, drawers: 2, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_glass', upperShelves: 2, upperDoorSystem: 'hinged' },
      { baseType: 'base_doors',   baseShelves: 2, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_open',  upperShelves: 2, upperDoorSystem: 'hinged' },
      { baseType: 'tall_pantry',  baseShelves: 5, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none',  upperShelves: 0 }
    ]
  },
  tvunit: {
    title: 'Modern TV Ünitesi', hasUpperZone: true, globalSliding: 0, w: 240, h: 200, d: 42, upperD: 30, mount: 'floating',
    sections: [
      { baseType: 'tall_tier_door', baseShelves: 3, drawers: 0, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0 },
      { baseType: 'low_console',    baseShelves: 0, drawers: 2, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_open', upperShelves: 1, customH: 55 },
      { baseType: 'low_console',    baseShelves: 0, drawers: 2, doorMode: 'door',  doorSystem: 'hinged', upperType: 'upper_open', upperShelves: 1, customH: 55 },
      { baseType: 'tall_glass',     baseShelves: 4, drawers: 0, doorMode: 'glass', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0 }
    ]
  },
  vestiyer: {
    title: 'Vestiyer & Portmanto', hasUpperZone: false, globalSliding: 0, w: 195, h: 215, d: 42, upperD: 42, mount: 'plinth',
    sections: [
      { baseType: 'tall_hang_draw', baseShelves: 1, drawers: 2, doorMode: 'mirror', doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0 },
      { baseType: 'low_console',    baseShelves: 1, drawers: 1, doorMode: 'door',   doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0, customH: 55 },
      { baseType: 'tall_tier_door', baseShelves: 4, drawers: 0, doorMode: 'door',   doorSystem: 'hinged', upperType: 'upper_none', upperShelves: 0 }
    ]
  },
  bathroom: {
    title: 'Banyo & Çamaşır/Kurutma Dolabı', hasUpperZone: true, globalSliding: 0, w: 205, h: 220, d: 62, upperD: 22, mount: 'legs',
    sections: [
      { baseType: 'base_vanity',        baseShelves: 0, drawers: 2, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_mirror', upperShelves: 2, upperDoorSystem: 'hinged' },
      { baseType: 'tall_laundry_tower', baseShelves: 1, drawers: 0, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none',   upperShelves: 0 },
      { baseType: 'tall_pantry',        baseShelves: 5, drawers: 1, doorMode: 'door', doorSystem: 'hinged', upperType: 'upper_none',   upperShelves: 0 }
    ]
  }
};

const state = {
  category: 'kitchen', wallShape: 'straight', returnWidthLeft: 160, returnWidthRight: 160,
  showLeftWall: false, showRightWall: false,
  globalSlidingDoors: 0, globalSlidingMirror: 'center',
  activePanelTab: 'module', width: 345, height: 225, depth: 60, upperDepth: 35,
  mountType: 'plinth', plinthDrawers: false, showDoors: true, openTargets: {},
  xrayMode: false, showHuman: false, slopeType: 'none', slopeLowCm: 105, columns: [],
  doorMaterial: 'lake', doorProfile: 'shaker', handleType: 'normal_bar',
  drawerSlide: 'teleskopik_tam', textureKey: 'slate_blue', selectedTarget: null,
  sectionsData: JSON.parse(JSON.stringify(CATEGORY_PRESETS.kitchen.sections)),
  cornerDataLeft:  { baseShelves: 1, upperShelves: 2, baseDoorMode: 'door', upperDoorMode: 'door', upperStyle: '45deg', hingeFlip: false },
  cornerDataRight: { baseShelves: 1, upperShelves: 2, baseDoorMode: 'door', upperDoorMode: 'door', upperStyle: '45deg', hingeFlip: false },
  returnSectionsLeft: [], returnSectionsRight: []
};

// ==================== [BÖLÜM 5: ORTAK HESAPLAMALAR] ====================
const SHORT_BY_CAT = {
  tall_pantry: { kitchen: 'Kiler', coffee: 'Kiler', bookcase: 'Kapaklı Boy', tvunit: 'Raflı Kule', wardrobe: 'Raflı Dolap', vestiyer: 'Raflı Dolap', bathroom: 'Havlu Dolabı', bunk: 'Yan Dolap' }
};
function moduleShort(key, cat, v) { return SHORT_BY_CAT[key]?.[cat] || v.short; }
function makeTargetKey(wall, idx, zone) { return `${wall}-${idx}-${zone}`; }
function isTargetOpen(key) { return !!state.openTargets[key]; }
function hasLeftWing()  { return state.wallShape === 'l-left' || state.wallShape === 'u-shape'; }
function hasRightWing() { return state.wallShape === 'l-right' || state.wallShape === 'u-shape'; }

function effDrawers(sec) {
  const b = BASE_LAYOUT_TYPES[sec.baseType] || {};
  if (b.noDrawers) return 0;
  if (['base_drawers', 'tall_tier_drawer', 'low_nightstand', 'low_dresser'].includes(sec.baseType)) return Math.max(1, sec.drawers || 2);
  return sec.drawers || 0;
}

function getPlinthCm() {
  if (state.mountType === 'plinth') return state.plinthDrawers ? 14 : 9;
  if (state.mountType === 'legs') return state.plinthDrawers ? 15 : 12;
  return 22;
}

function getSectionWidthsCm() {
  let fixedTotal = 0, flexCount = 0;
  state.sectionsData.forEach(s => {
    const w = s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm;
    if (w) fixedTotal += w; else flexCount++;
  });
  const remaining = Math.max(flexCount * 35, state.width - fixedTotal);
  const flexW = flexCount > 0 ? Math.round(remaining / flexCount) : 50;
  return state.sectionsData.map(s => s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm || flexW);
}

function getReturnWidthsCm(side) {
  const arr = side === 'left' ? state.returnSectionsLeft : state.returnSectionsRight;
  if (!arr || arr.length === 0) return [];
  const targetNet = getReturnNetCm(side);
  let fixedTotal = 0, flexCount = 0;
  arr.forEach(s => {
    const w = s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm;
    if (w) fixedTotal += w; else flexCount++;
  });
  const remaining = Math.max(flexCount * 45, targetNet - fixedTotal);
  const flexW = flexCount > 0 ? Math.round(remaining / flexCount) : 55;
  return arr.map(s => s.customW || BASE_LAYOUT_TYPES[s.baseType]?.fixedCm || flexW);
}

function getSlopeLimitCm(ratioFromLeft) {
  if (state.slopeType === 'none') return 999;
  const t = Math.max(0, Math.min(1, ratioFromLeft));
  return state.slopeType === 'left'
    ? Math.round(state.slopeLowCm + (state.height - state.slopeLowCm) * t)
    : Math.round(state.height - (state.height - state.slopeLowCm) * t);
}

function getBeamLimitCm(leftCm, rightCm) {
  let limit = 999;
  state.columns.forEach(c => {
    if (c.type !== 'beam') return;
    if (Math.min(rightCm, c.xCm + c.wCm / 2) - Math.max(leftCm, c.xCm - c.wCm / 2) > 2 && c.dCm > 5) limit = Math.min(limit, c.yCm);
  });
  return limit;
}

function fitBoxAroundColumns(leftCm, rightCm, nominalDepthCm, minWidthCm = 28, minDepthCm = 22) {
  let l = leftCm, r = rightCm, backOffsetCm = 0;
  state.columns.forEach(c => {
    if (c.type === 'beam') return;
    const cl = c.xCm - c.wCm / 2, cr = c.xCm + c.wCm / 2;
    if (Math.min(r, cr) - Math.max(l, cl) <= 1) return;
    if (cl <= l + 6 && (r - cr) >= minWidthCm) { l = cr; return; }
    if (cr >= r - 6 && (cl - l) >= minWidthCm) { r = cl; return; }
    backOffsetCm = Math.max(backOffsetCm, c.dCm);
  });
  const finalW = r - l, finalD = nominalDepthCm - backOffsetCm;
  if (finalW < minWidthCm || finalD < minDepthCm) {
    return { skip: true, leftCm, rightCm, widthCm: 0, depthCm: 0, centerXCm: (leftCm + rightCm) / 2, backOffsetCm: 0 };
  }
  return { skip: false, leftCm: l, rightCm: r, widthCm: finalW, centerXCm: (l + r) / 2, depthCm: finalD, backOffsetCm };
}

function computeMainWallFits(nominalDepthCm, minW, minD) {
  const widths = getSectionWidthsCm(), totalW = widths.reduce((a, b) => a + b, 0);
  let cur = -totalW / 2;
  const fits = widths.map((w) => {
    const f = fitBoxAroundColumns(cur, cur + w, nominalDepthCm, minW, minD);
    f.nomLeft = cur; f.nomRight = cur + w; cur += w; return f;
  });
  const vCols = state.columns.filter(c => c.type !== 'beam');
  for (let i = 0; i < fits.length; i++) {
    if (!fits[i].skip) continue;
    const hitting = vCols.filter(c => Math.min(fits[i].nomRight, c.xCm + c.wCm / 2) - Math.max(fits[i].nomLeft, c.xCm - c.wCm / 2) > 1);
    if (hitting.length === 0) continue;
    const minColL = Math.min(...hitting.map(c => c.xCm - c.wCm / 2)), maxColR = Math.max(...hitting.map(c => c.xCm + c.wCm / 2));
    if (i > 0 && !fits[i - 1].skip && minColL > fits[i - 1].rightCm + 0.5) {
      fits[i - 1].rightCm = Math.min(minColL, fits[i].nomRight);
      fits[i - 1].widthCm = fits[i - 1].rightCm - fits[i - 1].leftCm;
      fits[i - 1].centerXCm = (fits[i - 1].leftCm + fits[i - 1].rightCm) / 2;
    }
    if (i < fits.length - 1 && !fits[i + 1].skip && maxColR < fits[i + 1].leftCm - 0.5) {
      fits[i + 1].leftCm = Math.max(maxColR, fits[i].nomLeft);
      fits[i + 1].widthCm = fits[i + 1].rightCm - fits[i + 1].leftCm;
      fits[i + 1].centerXCm = (fits[i + 1].leftCm + fits[i + 1].rightCm) / 2;
    }
  }
  return fits;
}

function getSectionHeightCm(sec, secIdx = -1) {
  let baseH = sec.customH || (BASE_LAYOUT_TYPES[sec.baseType]?.isLow ? (BASE_LAYOUT_TYPES[sec.baseType].lowH || 75) : state.height);
  if (secIdx >= 0) {
    const widths = getSectionWidthsCm(), totalW = widths.reduce((a, b) => a + b, 0);
    let leftPos = 0;
    for (let i = 0; i < secIdx; i++) leftPos += widths[i];
    const leftCm = -totalW / 2 + leftPos, rightCm = leftCm + widths[secIdx];
    let limit = 999;
    if (state.slopeType !== 'none') limit = Math.min(limit, getSlopeLimitCm((state.slopeType === 'left' ? leftPos : leftPos + widths[secIdx]) / Math.max(1, totalW)));
    limit = Math.min(limit, getBeamLimitCm(leftCm, rightCm));
    if (limit < 999) return Math.max(55, Math.min(baseH, limit));
  }
  return baseH;
}

function getWingDepthCm() { return state.category === 'bunk' ? Math.min(state.depth, 60) : state.depth; }
function getCornerSpanCm(side) { return (side === 'left' ? hasLeftWing() : hasRightWing()) ? (getWingDepthCm() + 30) : 0; }
function getUpperCornerSpanCm(side) { return (side === 'left' ? hasLeftWing() : hasRightWing()) ? (state.upperDepth + 30) : 0; }
function getReturnNetCm(side) {
  if (!(side === 'left' ? hasLeftWing() : hasRightWing())) return 0;
  const zSpan = (state.category === 'bunk' ? Math.max(92, state.depth) : state.depth) + 30;
  return Math.max(45, (side === 'left' ? state.returnWidthLeft : state.returnWidthRight) - zSpan);
}
function getUpperReturnNetCm(side) { return (side === 'left' ? hasLeftWing() : hasRightWing()) ? Math.max(45, (side === 'left' ? state.returnWidthLeft : state.returnWidthRight) - getUpperCornerSpanCm(side)) : 0; }

function syncReturnSections() {
  const isKitchen = ['kitchen', 'coffee', 'bathroom'].includes(state.category);
  const initIfEmpty = (arr, side) => {
    const net = getReturnNetCm(side);
    if (net <= 0) { arr.length = 0; return; }
    if (arr.length === 0) {
      const desired = Math.max(1, Math.round(net / 65));
      for (let i = 0; i < desired; i++) {
        arr.push({
          baseType: isKitchen ? 'base_doors' : 'tall_pantry',
          baseShelves: isKitchen ? 1 : 4, drawers: 0,
          doorMode: 'door', doorSystem: 'hinged',
          upperType: isKitchen ? 'upper_doors' : 'upper_none',
          upperShelves: 2, upperDoorSystem: 'hinged'
        });
      }
    }
  };
  initIfEmpty(state.returnSectionsLeft, 'left');
  initIfEmpty(state.returnSectionsRight, 'right');
}
