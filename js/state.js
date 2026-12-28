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

  // ===== فیلدهای آزاد صفحه مشخصات فنی =====
  techSpecs: {},

  // ===== مشخصات آسانسور و کابین =====
  lift: {
    type: 'مسافری',
    stops: 10,
    height: 28.80,
    heightManual: false,
    persons: 10,
    q: 800,
    p: 800,
    dx: 1350,
    dy: 1400,
    atotal: 1.964,
    manualAreaOn: false,
    vcar: 1.6,
    guideShoeType: 'لغزشی با روغن',
    oh: 3700,
    pitDepth: 1400,
    karaSling: false,
    cwtSafetyGear: false
  },

  // ===== موتور و فلکه کشش =====
  motor: {
    type: 'Wittur/SG8',
    wout: 11.00,
    csmax: 5000,
    mgb: 600,
    hookCapacity: 1500,
    dt: 400,
    dp: 400,
    gamma: 25,
    grooveType: 'U',
    grooveHardened: false,
    beta: 97,
    etaG: 100,
    rdb: 700,
    hp: 800,
    alpha: 1,
    alphaManual: false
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
    customMsr: null,
    r: 2,
    ntc: 1,
    mt: 0.45,
    nc: 0,
    comp: 'ندارد',
    mcr: 3.2,
    compTarget: 90,
    mcomp: 0,
    mptd: 0,
    alpha: 159,
    frCar: 200,
    frCwt: 100,
    a: 0.5
  },

  // ===== فلکه‌های هرزگرد =====
  pulleys: {
    npr: 0,
    list: [
      { location: 'فلکه فاصله انداز سمت کابین (ثابت)', material: 'چدنی', diameter: 320, count: 0 },
      { location: 'فلکه فاصله انداز سمت وزنه تعادل (ثابت)', material: 'چدنی', diameter: 320, count: 0 },
      { location: 'فلکه هرزگرد متصل به کابین (متحرک)', material: 'چدنی', diameter: 320, count: 0 },
      { location: 'فلکه هرزگرد روی وزنه تعادل (متحرک)', material: 'چدنی', diameter: 320, count: 0 }
    ]
  },

  // ===== درهای کابین =====
  doors: [
    { active: true,  position: 'در اول (جلو)',   type: 'telescopic2', width: 900, dd: 60 },
    { active: false, position: 'در دوم (راست)',  type: 'telescopic2', width: 900, dd: 60 },
    { active: false, position: 'در سوم (عقب)',   type: 'telescopic2', width: 900, dd: 60 },
    { active: false, position: 'در چهارم (چپ)',  type: 'telescopic2', width: 900, dd: 60 }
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
// عکس‌برداری/بازیابی وضعیت — برای هر آسانسور در ماژول «پروژه‌های من»
// ============================================
AppState.snapshot = function() {
  return JSON.parse(JSON.stringify({
    project: this.project,
    lift: this.lift,
    motor: this.motor,
    rail: this.rail,
    rope: this.rope,
    pulleys: this.pulleys,
    doors: this.doors,
    techSpecs: this.techSpecs || {}
  }));
};

AppState.restore = function(snapshot) {
  if (!snapshot) return;
  const keys = ['project', 'lift', 'motor', 'rail', 'rope', 'pulleys', 'doors', 'techSpecs'];
  keys.forEach(key => {
    if (snapshot[key] !== undefined) this[key] = JSON.parse(JSON.stringify(snapshot[key]));
  });
  if (!this.techSpecs) this.techSpecs = {};
  this._notify('*', null);
};

AppState.calculateWrapAngle = function() {
  const dt=Number(this.motor.dt), dp=Number(this.motor.dp), rdb=Number(this.motor.rdb), hp=this.motor.hp===''?null:Number(this.motor.hp), wraps=Number(this.motor.alpha)||1;
  const lp=rdb-(dt+dp)/2, halfDiff=dt/2-dp/2, den=lp*lp+(hp===null?0:hp*hp);
  const excelRound=value=>Math.sign(value)*Math.floor(Math.abs(value)+0.5);
  let alpha1=180, alpha2=180;
  if(hp!==null){
    const arg=(lp*Math.sqrt(lp*lp+hp*hp-halfDiff*halfDiff)-hp*halfDiff)/(lp*lp+hp*hp);
    if(!Number.isFinite(arg)||Math.abs(arg)>1||den<=0)return null;
    alpha1=excelRound((Math.PI-Math.asin(arg))*180/Math.PI);
    alpha2=180+excelRound(2*Math.atan((dt-dp)/Math.sqrt(den))*180/Math.PI);
  }
  return alpha1+alpha2*(wraps-1);
};

// ============================================
const BRANDS = [
  { key: 'F819_SFC',  name: 'G-Wolf F819 S-FE',  brand: 'گوستاو ولف',  desc: '8x19 سیل با مغز کنفی' },
  { key: 'F819_WFC',  name: 'G-Wolf F819 W-FE',  brand: 'گوستاو ولف',  desc: '8x19 وارینگتون با مغز کنفی' },
  { key: 'PAWO_F3',   name: 'G-Wolf PAWO F3',    brand: 'گوستاو ولف',  desc: '8x19 سیل با مغز نیمه فولادی' },
  { key: 'PAWO_F7',   name: 'G-Wolf PAWO F7',    brand: 'گوستاو ولف',  desc: '8x19 وارینگتون با مغز نیمه فولادی' },
  { key: 'PAWO_F7S',  name: 'G-Wolf PAWO F7 S',  brand: 'گوستاو ولف',  desc: '8x19 وارینگتون با مغز فولادی' },
  { key: 'DRAKO_SFC', name: 'DRAKO 8x19 S- FC',  brand: 'فایفر دراکو', desc: '8x19 سیل با مغز کنفی' },
  { key: 'DRAKO_WFC', name: 'DRAKO 8x19 W- FC',  brand: 'فایفر دراکو', desc: '8x19 وارینگتون با مغز کنفی' },
  { key: 'DRAKO_210', name: 'DRAKO 210 TF',      brand: 'فایفر دراکو', desc: '8x19 وارینگتون با مغز نیمه فولادی' },
  { key: 'DRAKO_250', name: 'DRAKO 250 T',       brand: 'فایفر دراکو', desc: '8x19 وارینگتون با مغز فولادی' },
  { key: 'OTHER_NFC', name: 'Other 8x19S-NFC',   brand: 'انواع دیگر',  desc: '8x19 سیل با مغز کنفی' },
  { key: 'OTHER_PWRC',name: 'Other 8x19S-PWRC',  brand: 'انواع دیگر',  desc: '8x19 سیل با مغز فولادی' }
];

// نگاشت دقیق مطابق تصاویر تأییدشده:
// - قطر 6:   PAWO F7 S = 0.153/25.9، DRAKO 250 T = 0.164/26.8، Other 8x19S-PWRC = 0.153/25.9
// - قطر 6.5: PAWO F7 S = 0.170/31.5، DRAKO 250 T = 0.179/31.5، Other 8x19S-PWRC = 0.170/31.5
// - Other 8x19S-NFC در قطر 6 و 6.5 خالی است.
const ROPE_DATA = [
  { dr: 6,   data: {
    PAWO_F7S:   [0.153, 25.9],
    DRAKO_250:  [0.164, 26.8],
    OTHER_PWRC: [0.153, 25.9]
  }},
  { dr: 6.5, data: {
    PAWO_F7S:   [0.170, 31.5],
    DRAKO_250:  [0.179, 31.5],
    OTHER_PWRC: [0.170, 31.5]
  }},
  { dr: 8,   data: {
    F819_SFC:   [0.215, 30.5],
    F819_WFC:   [0.230, 32.0],
    PAWO_F3:    [0.243, 38.0],
    PAWO_F7:    [0.258, 40.6],
    PAWO_F7S:   [0.280, 44.6],
    DRAKO_SFC:  [0.215, 30.4],
    DRAKO_WFC:  [0.222, 31.6],
    DRAKO_210:  [0.250, 40.0],
    DRAKO_250:  [0.273, 43.3],
    OTHER_NFC:  [0.217, 30.5],
    OTHER_PWRC: [0.262, 40.4]
  }},
  { dr: 9,   data: {
    F819_SFC:   [0.270, 38.4],
    F819_WFC:   [0.290, 40.7],
    PAWO_F3:    [0.307, 48.3],
    PAWO_F7:    [0.329, 51.8],
    PAWO_F7S:   [0.356, 56.0],
    DRAKO_SFC:  [0.270, 38.4],
    DRAKO_WFC:  [0.329, 51.8],
    DRAKO_210:  [0.270, 38.4],
    DRAKO_250:  [0.356, 56.0],
    OTHER_NFC:  [0.270, 38.4],
    OTHER_PWRC: [0.356, 56.0]
  }},
  { dr: 10,  data: {
    F819_SFC:   [0.340, 48.2],
    F819_WFC:   [0.350, 50.0],
    PAWO_F3:    [0.385, 60.5],
    PAWO_F7:    [0.403, 63.4],
    PAWO_F7S:   [0.436, 69.5],
    DRAKO_SFC:  [0.337, 47.4],
    DRAKO_WFC:  [0.347, 49.4],
    DRAKO_210:  [0.390, 61.3],
    DRAKO_250:  [0.423, 67.7],
    OTHER_NFC:  [0.336, 47.2],
    OTHER_PWRC: [0.411, 63.4]
  }},
  { dr: 11,  data: {
    F819_SFC:   [0.411, 58.4],
    F819_WFC:   [0.420, 60.2],
    PAWO_F3:    [0.465, 73.4],
    PAWO_F7:    [0.485, 76.8],
    PAWO_F7S:   [0.523, 83.1],
    DRAKO_SFC:  [0.410, 57.4],
    DRAKO_WFC:  [0.420, 59.7],
    DRAKO_210:  [0.470, 76.1],
    DRAKO_250:  [0.512, 81.9],
    OTHER_NFC:  [0.416, 58.6],
    OTHER_PWRC: [0.504, 77.4]
  }},
  { dr: 12,  data: {
    F819_SFC:   [0.488, 69.2],
    F819_WFC:   [0.500, 71.3],
    PAWO_F3:    [0.546, 86.8],
    PAWO_F7:    [0.569, 90.7],
    PAWO_F7S:   [0.619, 98.9],
    DRAKO_SFC:  [0.485, 68.3],
    DRAKO_WFC:  [0.500, 71.1],
    DRAKO_210:  [0.580, 88.3],
    DRAKO_250:  [0.610, 97.4],
    OTHER_NFC:  [0.506, 71.0],
    OTHER_PWRC: [0.609, 93.4]
  }},
  { dr: 13,  data: {
    F819_SFC:   [0.579, 80.7],
    F819_WFC:   [0.580, 82.5],
    PAWO_F3:    [0.650, 103.1],
    PAWO_F7:    [0.671, 105.0],
    PAWO_F7S:   [0.727, 116.0],
    DRAKO_SFC:  [0.569, 80.2],
    DRAKO_WFC:  [0.586, 83.4],
    DRAKO_210:  [0.660, 106.0],
    DRAKO_250:  [0.715, 114.0],
    OTHER_NFC:  [0.582, 81.9],
    OTHER_PWRC: [0.706, 108.9]
  }},
  { dr: 16,  data: {
    F819_SFC:   [0.871, 121.0],
    F819_WFC:   [0.890, 126.1],
    PAWO_F3:    [0.981, 154.8],
    PAWO_F7:    [1.016, 160.4],
    PAWO_F7S:   [1.100, 176.1],
    DRAKO_SFC:  [0.861, 121.0],
    DRAKO_WFC:  [0.888, 126.0],
    DRAKO_210:  [1.000, 156.0],
    DRAKO_250:  [1.083, 173.0],
    OTHER_NFC:  [0.872, 122.5],
    OTHER_PWRC: [1.065, 163.6]
  }}
];

AppState.ropeReference = { BRANDS, ROPE_DATA };

AppState.bindInput = function(id, path, type = 'number') {
  const el = document.getElementById(id);
  if (!el) return;
  const current = this.get(path);
  if (current !== undefined && current !== null) {
    if (el.type === 'checkbox') el.checked = Boolean(current);
    else el.value = current;
  }
  const update = () => {
    if (el.type === 'checkbox') return this.set(path, el.checked);
    if (type === 'text') return this.set(path, el.value);
    if (el.value.trim() === '') return;
    const value = Number(el.value);
    if (Number.isFinite(value)) this.set(path, value);
  };
  el.addEventListener('input', update);
  el.addEventListener('change', update);
};

AppState.derive = function() {
  const lift = this.lift;
  const rope = this.rope;
  const brand = this.ropeReference.BRANDS.find(item => item.name === rope.type);
  const row = this.ropeReference.ROPE_DATA.find(item => Number(item.dr) === Number(rope.dr));
  const ropeSpec = brand && row ? row.data[brand.key] : null;
  const isOtherRope = Boolean(brand && /^OTHER/i.test(String(brand.key)));
  const customMsr = rope.customMsr === '' || rope.customMsr === null || rope.customMsr === undefined ? NaN : Number(rope.customMsr);
  const mSR = ropeSpec ? (isOtherRope && Number.isFinite(customMsr) && customMsr > 0 ? customMsr : Number(ropeSpec[0])) : null;
  const fSRmin = ropeSpec ? Number(ropeSpec[1]) : null;
  const mSRtotal = mSR === null ? null : Number(lift.height) * Number(rope.nt) * mSR;
  const mTrav = 0.5 * Number(lift.height) * Number(rope.mt) * Number(rope.ntc);
  const mCR = Number(lift.height) * Number(rope.nc) * Number(rope.mcr);
  const qBalance = Number(this.rail.qBalance) / 100;
  const mcwt = Number(lift.p) + qBalance * Number(lift.q) + mTrav / 2;
  const nPulley = this.pulleys.list.reduce((sum, pulley) => sum + Number(pulley.count || 0), 0);
  const compActual = mSR && Number(rope.nc) > 0 ? Number(rope.nc) * Number(rope.mcr) / (mSR * Number(rope.nt) * Number(rope.r)) * 100 : null;
  const compWarning = mSR && Number(rope.nc) > 0 ? Number(rope.mcr) * Number(rope.nc) / Number(rope.r) > mSR * Number(rope.nt) : false;
  // Excel source F63: ROUND(nc*mcr/(msr*nS*r)*100,1); solve this exact ratio for target mCR.
  const mcrSuggested = mSR && Number(rope.nc) > 0 ? mSR * Number(rope.nt) * Number(rope.r) * Number(rope.compTarget) / 100 / Number(rope.nc) : null;
  const wrapAngle = this.motor.alphaManual ? Number(rope.alpha) : this.calculateWrapAngle();
  return { mSR, mSRtotal, fSRmin, mTrav, mCR, mcwt, nPulley, compActual, compWarning, mcrSuggested, wrapAngle };
};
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
