// ============================================
// State مرکزی — محاسبات کابین آسانسور
// in-memory (بدون ذخیره‌سازی) — برای MVP
// ============================================

const AppState = {
  // ===== اطلاعات پروژه =====
  project: {
    fileNo: '',
    nationalId: '',
    inspectionCompany: '',
    address: ''
  },

  // ===== مشخصات آسانسور و کابین =====
  lift: {
    type: 'مسافری',
    stops: 10,
    height: 28.80,
    persons: 6,
    q: 450,
    p: 800,
    dx: 1000,
    dy: 1100,
    atotal: 1.215,
    manualAreaOn: false,
    vcar: 1.6,
    guideShoeType: 'لغزشی با روغن'
  },

  // ===== موتور و فلکه کشش =====
  motor: {
    type: 'Wittur/SG8',
    wout: 11.00,
    csmax: 5000,
    mgb: 600,
    dt: 400,
    dp: 400,
    gamma: 25,
    grooveType: 'U',
    grooveHardened: true,
    beta: 97,
    etaG: 100,
    rdb: 0,
    hp: 0,
    alpha: 2
  },

  // ===== ریل و وزنه تعادل =====
  rail: {
    type: 'T89/A-B',
    safetyGearType: 'تدریجی',
    l: 1800,
    h: 3200,
    n: 2,
    qBalance: 42.0,
    maux: 0,
    xc: -50,
    yc: 0,
    xp: 40,
    yp: 40,
    xs: 0,
    ys: 0,
    xi: 1145,
    yi: 50
  },

  // ===== سیم بکسل و کابل =====
  rope: {
    type: 'G-Wolf F819 W-FE',
    dr: 10,
    nt: 4,
    r: 2,
    ntc: 1,
    mt: 0.45,
    nc: 0,
    comp: 'ندارد',
    mcr: 90,
    frCar: 200,
    frCwt: 100,
    a: 0.5
  },

  // ===== فلکه‌های هرزگرد =====
  pulleys: {
    npr: 0,
    list: [
      { location: 'فلکه فاصله انداز سمت کابین (ثابت)', material: 'پلیمری', diameter: 400, count: 1 },
      { location: 'فلکه فاصله انداز سمت وزنه تعادل (ثابت)', material: 'چدنی', diameter: 400, count: 0 },
      { location: 'فلکه هرزگرد متصل به کابین (متحرک)', material: 'پلیمری', diameter: 400, count: 2 },
      { location: 'فلکه هرزگرد روی وزنه تعادل (متحرک)', material: 'پلیمری', diameter: 440, count: 1 }
    ]
  },

  // ===== درهای کابین =====
  doors: [
    { active: true,  position: 'در اول (جلو)',   type: 'bus',        width: 900, dd: 60 },
    { active: false, position: 'در دوم (راست)',  type: 'telescopic2', width: 800, dd: 60 },
    { active: false, position: 'در سوم (عقب)',   type: 'telescopic3', width: 800, dd: 60 },
    { active: false, position: 'در چهارم (چپ)',  type: 'center2',     width: 800, dd: 60 }
  ]
};

// ============================================
// متدهای get/set + رویداد
// ============================================
AppState.get = function(path) {
  return path.split('.').reduce((obj, key) => (obj == null ? undefined : obj[key]), this);
};

AppState._listeners = {};

AppState.set = function(path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((obj, key) => obj[key], this);
  target[last] = value;
  this._notify(path, value);
};

AppState.subscribe = function(path, callback) {
  if (!this._listeners[path]) this._listeners[path] = [];
  this._listeners[path].push(callback);
};

AppState._notify = function(path, value) {
  if (this._listeners[path]) {
    this._listeners[path].forEach(cb => cb(value, path));
  }
  if (this._listeners['*']) {
    this._listeners['*'].forEach(cb => cb(value, path));
  }
};

// ============================================
// توابع کمکی مشترک
// ============================================
function interpolate(table, x) {
  if (x <= table[0][0]) return table[0][1];
  if (x >= table[table.length - 1][0]) return table[table.length - 1][1];
  for (let i = 0; i < table.length - 1; i++) {
    const [x1, y1] = table[i];
    const [x2, y2] = table[i + 1];
    if (x >= x1 && x <= x2) return y1 + (y2 - y1) * (x - x1) / (x2 - x1);
  }
  return table[table.length - 1][1];
}

function interpolateInv(table, y) {
  if (y <= table[0][1]) return table[0][0];
  if (y >= table[table.length - 1][1]) return table[table.length - 1][0];
  for (let i = 0; i < table.length - 1; i++) {
    const [x1, y1] = table[i];
    const [x2, y2] = table[i + 1];
    if (y >= y1 && y <= y2) return x1 + (x2 - x1) * (y - y1) / (y2 - y1);
  }
  return table[table.length - 1][0];
}

// ============================================
// خروجی برای استفاده در سایر صفحات
// ============================================
window.AppState = AppState;
window.interpolate = interpolate;
window.interpolateInv = interpolateInv;