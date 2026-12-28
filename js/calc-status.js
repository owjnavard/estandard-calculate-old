// ============================================
// CalcStatus — وضعیت محاسبات ماژول استاندارد
// همین فرمول‌ها در صفحات موتور، سیم‌بکسل، ریل و ظرفیت کابین استفاده می‌شوند؛
// خروجی برای نمایش «وضعیت محاسبات» در تب مشخصات کالا به کار می‌رود.
// status: 'ok' | 'incomplete' | 'fail'
// ============================================
(function () {
  'use strict';

  const GN = 9.81;
  const STATUS_LABELS = {
    ok: 'همه بررسی‌ها معتبر است',
    incomplete: 'اطلاعات ناقص است',
    fail: 'خطا دارد'
  };

  const num = value => {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };
  const fx = (value, digits) => Number(value).toFixed(digits === undefined ? 2 : digits);
  const result = (status, detail, issues) => ({
    status,
    label: STATUS_LABELS[status],
    detail: detail || '',
    issues: issues || []
  });
  const incomplete = detail => result('incomplete', detail);

  function interpolateTable(table, x) {
    if (x <= table[0][0]) return table[0][1];
    if (x >= table[table.length - 1][0]) return table[table.length - 1][1];
    for (let i = 0; i < table.length - 1; i++) {
      const [x1, y1] = table[i];
      const [x2, y2] = table[i + 1];
      if (x >= x1 && x <= x2) return y1 + (y2 - y1) * (x - x1) / (x2 - x1);
    }
    return table[table.length - 1][1];
  }

  // ===== جداول مشترک با ماژول محاسبات =====
  const GUIDE_SHOE_TABLE = {
    'لغزشی بی روغن': 0.85,
    'لغزشی با روغن': 0.9,
    'غلطکی': 0.95
  };

  const RAIL_TABLE = {
    'T45/A':      { dim: '45-45-5',    A: 4.25,  mg: 3.34,  c: 5.00,  Ixx: 8.08,  Wxx: 2.53,  Iyy: 3.84,  Wyy: 1.71,  i: 0.95 },
    'T50/A':      { dim: '50-50-5',    A: 4.75,  mg: 3.73,  c: 5.00,  Ixx: 11.24, Wxx: 3.15,  Iyy: 5.25,  Wyy: 2.10,  i: 1.05 },
    'T70-1/A':    { dim: '70-65-9',    A: 9.51,  mg: 7.47,  c: 6.00,  Ixx: 41.3,  Wxx: 9.24,  Iyy: 18.65, Wyy: 5.35,  i: 1.40 },
    'T70-70-9/A': { dim: '70-70-9',    A: 11.25, mg: 8.83,  c: 7.90,  Ixx: 52.81, Wxx: 10.79, Iyy: 24.62, Wyy: 7.02,  i: 1.48 },
    'T82/A-B':    { dim: '82-68-9',    A: 10.90, mg: 8.55,  c: 7.50,  Ixx: 49.4,  Wxx: 10.20, Iyy: 30.5,  Wyy: 7.40,  i: 1.67 },
    'T89/A-B':    { dim: '89-62-16',   A: 15.70, mg: 12.30, c: 10.00, Ixx: 59.52, Wxx: 14.25, Iyy: 52.4,  Wyy: 11.80, i: 1.83 },
    'T90/A-B':    { dim: '90-75-16',   A: 17.25, mg: 13.55, c: 10.00, Ixx: 102,   Wxx: 20.87, Iyy: 52.6,  Wyy: 11.80, i: 1.75 },
    'T114/B':     { dim: '114-89-16',  A: 20.85, mg: 16.37, c: 9.50,  Ixx: 179,   Wxx: 29.70, Iyy: 109,   Wyy: 19.10, i: 2.29 },
    'T125/B':     { dim: '125-82-16',  A: 22.83, mg: 17.90, c: 10.00, Ixx: 151,   Wxx: 26.20, Iyy: 159,   Wyy: 25.40, i: 2.57 },
    'T140-1/B':   { dim: '140-108-19', A: 35.20, mg: 27.60, c: 12.70, Ixx: 404,   Wxx: 53.40, Iyy: 310,   Wyy: 44.30, i: 2.97 },
    'T127-1/B':   { dim: '127-89-16',  A: 22.64, mg: 17.77, c: 10.00, Ixx: 186.2, Wxx: 30.40, Iyy: 148,   Wyy: 23.40, i: 2.56 },
    'T127-2/B':   { dim: '127-89-16',  A: 28.63, mg: 22.48, c: 10.00, Ixx: 198.4, Wxx: 30.90, Iyy: 230,   Wyy: 36.20, i: 2.63 },
    'TXX/X':      { dim: 'XX-XX-XX',   A: 43.22, mg: 33.92, c: 17.50, Ixx: 457,   Wxx: 68.00, Iyy: 358,   Wyy: 51.20, i: 2.88 }
  };

  const OMEGA_370 = {
    20:  [1.04, 1.04, 1.04, 1.05, 1.05, 1.06, 1.06, 1.07, 1.07, 1.08],
    30:  [1.08, 1.09, 1.09, 1.10, 1.10, 1.11, 1.11, 1.12, 1.13, 1.13],
    40:  [1.14, 1.14, 1.15, 1.16, 1.16, 1.17, 1.18, 1.19, 1.19, 1.20],
    50:  [1.21, 1.22, 1.23, 1.23, 1.24, 1.25, 1.26, 1.27, 1.28, 1.29],
    60:  [1.30, 1.31, 1.32, 1.33, 1.34, 1.35, 1.36, 1.37, 1.39, 1.40],
    70:  [1.41, 1.42, 1.44, 1.45, 1.46, 1.48, 1.49, 1.50, 1.52, 1.53],
    80:  [1.55, 1.56, 1.58, 1.59, 1.61, 1.62, 1.64, 1.66, 1.68, 1.69],
    90:  [1.71, 1.73, 1.74, 1.76, 1.78, 1.80, 1.82, 1.84, 1.86, 1.88],
    100: [1.90, 1.92, 1.94, 1.96, 1.98, 2.00, 2.02, 2.05, 2.07, 2.09],
    110: [2.11, 2.14, 2.16, 2.18, 2.21, 2.23, 2.27, 2.31, 2.35, 2.39],
    120: [2.43, 2.47, 2.51, 2.55, 2.60, 2.64, 2.68, 2.72, 2.77, 2.81],
    130: [2.85, 2.90, 2.94, 2.99, 3.03, 3.08, 3.12, 3.17, 3.22, 3.26],
    140: [3.31, 3.36, 3.41, 3.45, 3.50, 3.55, 3.60, 3.65, 3.70, 3.75],
    150: [3.80, 3.85, 3.90, 3.95, 4.00, 4.06, 4.11, 4.16, 4.22, 4.27],
    160: [4.32, 4.38, 4.43, 4.49, 4.54, 4.60, 4.65, 4.71, 4.77, 4.82],
    170: [4.88, 4.94, 5.00, 5.05, 5.11, 5.17, 5.23, 5.29, 5.35, 5.41],
    180: [5.47, 5.53, 5.59, 5.66, 5.72, 5.78, 5.84, 5.91, 5.97, 6.03],
    190: [6.10, 6.16, 6.23, 6.29, 6.36, 6.42, 6.49, 6.55, 6.62, 6.69],
    200: [6.75, 6.82, 6.89, 6.96, 7.03, 7.10, 7.17, 7.24, 7.31, 7.38],
    210: [7.45, 7.52, 7.59, 7.66, 7.73, 7.81, 7.88, 7.95, 8.03, 8.10],
    220: [8.17, 8.25, 8.32, 8.40, 8.47, 8.55, 8.63, 8.70, 8.78, 8.86],
    230: [8.93, 9.01, 9.09, 9.17, 9.25, 9.33, 9.41, 9.49, 9.57, 9.65],
    240: [9.73, 9.81, 9.89, 9.97, 10.05, 10.14, 10.22, 10.30, 10.39, 10.47],
    250: [10.55]
  };

  const MAX_AREA_TABLE = [
    [100, 0.37], [180, 0.58], [225, 0.70], [300, 0.90], [375, 1.10],
    [400, 1.17], [450, 1.30], [525, 1.45], [600, 1.60], [630, 1.66],
    [675, 1.75], [750, 1.90], [800, 2.00], [825, 2.05], [900, 2.20],
    [975, 2.35], [1000, 2.40], [1050, 2.50], [1125, 2.65], [1200, 2.80],
    [1250, 2.90], [1275, 2.95], [1350, 3.10], [1425, 3.25], [1500, 3.40],
    [1600, 3.56], [2000, 4.20], [2500, 5.00]
  ];
  const MIN_AREA_TABLE = [
    [1, 0.28], [2, 0.49], [3, 0.60], [4, 0.79], [5, 0.98],
    [6, 1.17], [7, 1.31], [8, 1.45], [9, 1.59], [10, 1.73],
    [11, 1.87], [12, 2.01], [13, 2.15], [14, 2.29], [15, 2.43],
    [16, 2.57], [17, 2.71], [18, 2.85], [19, 2.99], [20, 3.13]
  ];
  const CABIN_DOOR_TYPES = {
    'bus':        { name: 'اتوبوسی',         factor: 0    },
    'telescopic2':{ name: 'تلسکوپی ۲ لنگه', factor: 22.5 },
    'telescopic3':{ name: 'تلسکوپی ۳ لنگه', factor: 45   },
    'center2':    { name: 'سانترال ۲ لنگه', factor: 0    },
    'center4':    { name: 'سانترال ۴ لنگه', factor: 22.5 },
    'center6':    { name: 'سانترال ۶ لنگه', factor: 45   },
    'center8':    { name: 'سانترال ۸ لنگه', factor: 67.5 }
  };

  function getOmega(lambda, table) {
    const base = Math.floor(lambda / 10) * 10;
    const rem = lambda - base;
    if (rem === 0 && table[base] !== undefined) return table[base][0];
    const row = table[base];
    if (!row) return 1.0;
    const col = Math.floor(rem);
    const frac = rem - col;
    if (col >= 9) return row[9];
    return row[col] + (row[col + 1] - row[col]) * frac;
  }

  function ropeReference() {
    return (window.AppState && window.AppState.ropeReference) || { BRANDS: [], ROPE_DATA: [] };
  }

  // مشخصات استخراج‌شده از جدول سیم‌بکسل ماژول محاسبات
  function ropeInfo(type, drValue) {
    const ref = ropeReference();
    const brands = ref.BRANDS || [];
    const rows = ref.ROPE_DATA || [];
    const brand = brands.find(item => item.name === type) || null;
    const row = rows.find(item => Number(item.dr) === Number(drValue)) || null;
    const spec = brand && row && row.data ? row.data[brand.key] : null;
    const isOther = Boolean(brand && /^OTHER/i.test(String(brand.key)));
    const massKg = spec ? Number(spec[0]) : null;
    return {
      brand: brand,
      isOther: isOther,
      structure: brand ? brand.desc : '',
      massKg: massKg,
      massGr: massKg === null || !Number.isFinite(massKg) ? null : Math.round(massKg * 1000 * 10) / 10,
      fSRmin: spec ? Number(spec[1]) : null
    };
  }

  // مشخصات ریل کابین از جدول ریل راهنما
  function railInfo(railType) {
    const rail = RAIL_TABLE[railType];
    if (!rail) return null;
    const parts = String(rail.dim).split('-').map(part => part.trim());
    const last = parts[parts.length - 1];
    const blade = parts.length >= 3 && /^\d+(\.\d+)?$/.test(last) ? Number(last) : null;
    return { dim: rail.dim, blade: blade };
  }

  function deriveFor(s) {
    const lift = s.lift || {};
    const rope = s.rope || {};
    const rail = s.rail || {};
    const pulleys = s.pulleys || {};
    const ref = ropeReference();
    const brands = ref.BRANDS || [];
    const rows = ref.ROPE_DATA || [];
    const brand = brands.find(item => item.name === rope.type) || null;
    const row = rows.find(item => Number(item.dr) === Number(rope.dr)) || null;
    const spec = brand && row && row.data ? row.data[brand.key] : null;
    const isOther = Boolean(brand && /^OTHER/i.test(String(brand.key)));
    const custom = num(rope.customMsr);
    const mSR = spec
      ? (isOther && custom !== null && custom > 0 ? custom : Number(spec[0]))
      : null;
    const fSRmin = spec ? Number(spec[1]) : null;
    const height = num(lift.height) || 0;
    const nS = num(rope.nt) || 0;
    const mSRtotal = mSR === null ? null : height * nS * mSR;
    const mTrav = 0.5 * height * (num(rope.mt) || 0) * (num(rope.ntc) || 0);
    const mCR = height * (num(rope.nc) || 0) * (num(rope.mcr) || 0);
    const qBalance = (num(rail.qBalance) || 0) / 100;
    const mcwt = (num(lift.p) || 0) + qBalance * (num(lift.q) || 0) + mTrav / 2;
    const list = Array.isArray(pulleys.list) ? pulleys.list : [];
    const nPulley = list.reduce((sum, pulley) => sum + (num(pulley.count) || 0), 0);
    return {
      mSR: mSR,
      fSRmin: fSRmin,
      mSRtotal: mSRtotal,
      mTrav: mTrav,
      mCR: mCR,
      mcwt: mcwt,
      nPulley: nPulley,
      isOther: isOther
    };
  }

  // ===== محاسبات موتور و گیربکس =====
  function motor(s) {
    s = s || window.AppState || {};
    const lift = s.lift || {};
    const motorData = s.motor || {};
    const rope = s.rope || {};
    const rail = s.rail || {};
    const d = deriveFor(s);
    if (d.mSR === null || d.mSRtotal === null) {
      return incomplete('داده مرجع سیم‌بکسل برای نوع و قطر انتخاب‌شده در جدول سیم‌بکسل ثبت نشده است.');
    }
    const P = num(lift.p);
    const Q = num(lift.q);
    const qBl = num(rail.qBalance);
    const Vcar = num(lift.vcar);
    const r = num(rope.r);
    const Wr = num(rope.nt);
    const Wout = num(motorData.wout);
    const Csmax = num(motorData.csmax);
    const etaGpct = num(motorData.etaG);
    const guideShoe = lift.guideShoeType;
    const MTrav = d.mTrav;
    const MSR = d.mSRtotal;
    const MCR = d.mCR;
    const MComp = num(rope.mcomp);
    const Npulley = d.nPulley;
    const missing = [];
    if (P === null) missing.push('P');
    if (Q === null) missing.push('Q');
    if (qBl === null) missing.push('q');
    if (Vcar === null) missing.push('Vcar');
    if (r === null) missing.push('r');
    if (Wr === null) missing.push('nt');
    if (Wout === null) missing.push('Wout');
    if (Csmax === null) missing.push('Csmax');
    if (etaGpct === null) missing.push('ηG');
    if (MComp === null) missing.push('MComp');
    if (!guideShoe) missing.push('نوع کفشک راهنما');
    if (missing.length) {
      return incomplete('برخی ورودی‌های محاسبه موتور کامل نیست: ' + missing.join('، '));
    }
    const q = qBl / 100;
    const etaG = etaGpct / 100;
    const etaS = GUIDE_SHOE_TABLE[guideShoe] || 0.85;
    const etaP = 1 - Npulley * 0.01;
    if (!(r > 0) || !(etaG > 0) || !(etaP > 0)) {
      return incomplete('مقادیر ورودی موتور (r، ηG یا تعداد فلکه‌ها) برای محاسبه معتبر نیست.');
    }
    const MCwt = P + q * Q + MTrav / 2;
    const Cs = Wr * ((P + Q + MCwt + MCR + MComp) / r + MSR);
    const csOk = Cs <= Csmax;
    const qm1 = ((P + Q - MCwt - MCR) / r + MSR) / etaP;
    const qm2 = ((P + Q + MTrav - MCwt + MCR) / r - MSR) / etaP;
    const qm3 = (-(P - MCwt - MCR) / r - MSR) / etaP;
    const qm4 = (-(P + MTrav - MCwt + MCR) / r + MSR) / etaP;
    const qm = Math.max(qm1, qm2, qm3, qm4);
    const Wmid = Q * (1 + Math.abs(1 - 2 * q)) * Vcar * GN / (2 * etaG * etaS * etaP) / 1000;
    const wmidOk = Wmid <= Wout;
    const Vsr = Vcar * r;
    const Wmax = qm * Vsr * GN / (1000 * etaG * etaS);
    const wmaxOk = Wmax <= 1.2 * Wout;
    const issues = [];
    if (!csOk) issues.push(`بررسی Cs: ${fx(Cs, 1)} > ${Csmax} kg`);
    if (!wmidOk) issues.push(`بررسی Wmid: ${fx(Wmid, 2)} > ${Wout} kW`);
    if (!wmaxOk) issues.push(`بررسی Wmax: ${fx(Wmax, 2)} > ${fx(1.2 * Wout, 1)} kW`);
    if (issues.length) {
      return result('fail', 'یک یا چند بررسی توان و بار استاتیکی نامعتبر است.', issues);
    }
    return result('ok',
      `Cs=${fx(Cs, 1)} ≤ ${Csmax} kg · Wmid=${fx(Wmid, 2)} ≤ ${Wout} kW · Wmax=${fx(Wmax, 2)} ≤ ${fx(1.2 * Wout, 1)} kW`);
  }

  // ===== محاسبات کشش سیم‌بکسل =====
  function rope(s) {
    s = s || window.AppState || {};
    const lift = s.lift || {};
    const motorData = s.motor || {};
    const ropeData = s.rope || {};
    const rail = s.rail || {};
    const pulleys = s.pulleys || {};
    const d = deriveFor(s);
    const mSR = d.mSR;
    const FSR = d.fSRmin;
    if (mSR === null || FSR === null || !(mSR > 0) || !(FSR > 0)) {
      return incomplete('برای این نوع و قطر سیم‌بکسل، داده مرجع جرم واحد طول و بار گسیختگی ثبت نشده است.');
    }
    const P = num(lift.p);
    const Q = num(lift.q);
    const qBl = num(rail.qBalance);
    const H = num(lift.height);
    const r = num(ropeData.r);
    const nS = num(ropeData.nt);
    const dr = num(ropeData.dr);
    const Dt = num(motorData.dt);
    const gamma = num(motorData.gamma);
    const beta = num(motorData.beta);
    const alpha = num(ropeData.alpha);
    const Vcar = num(lift.vcar);
    const FRCar = num(ropeData.frCar);
    const FRCwt = num(ropeData.frCwt);
    const a = num(ropeData.a);
    const MComp = num(ropeData.mcomp);
    const Npr = num(pulleys.npr) || 0;
    const Nps = 3;
    const Dp = 400;
    const Neqt = 8.2;
    const grooveType = motorData.grooveType || 'U';
    const hardened = Boolean(motorData.grooveHardened);
    const missing = [];
    if (P === null) missing.push('P');
    if (Q === null) missing.push('Q');
    if (qBl === null) missing.push('q');
    if (H === null) missing.push('H');
    if (r === null) missing.push('r');
    if (nS === null) missing.push('nS');
    if (dr === null) missing.push('dr');
    if (Dt === null) missing.push('Dt');
    if (gamma === null) missing.push('γ');
    if (beta === null) missing.push('β');
    if (alpha === null) missing.push('α');
    if (Vcar === null) missing.push('Vcar');
    if (FRCar === null) missing.push('FRCar');
    if (FRCwt === null) missing.push('FRCwt');
    if (a === null) missing.push('a');
    if (MComp === null) missing.push('MComp');
    if (missing.length) {
      return incomplete('برخی ورودی‌های محاسبه سیم‌بکسل کامل نیست: ' + missing.join('، '));
    }
    if (!(r > 0) || !(nS > 0) || !(dr > 0) || !(Dt > 0) || !(H > 0)) {
      return incomplete('مقادیر ورودی سیم‌بکسل (r، nS، dr، Dt یا H) برای محاسبه معتبر نیست.');
    }
    const q = qBl / 100;
    const MSR = H * nS * mSR;
    const MTrav = d.mTrav;
    const MCR = d.mCR;
    const MCwt = P + q * Q + MTrav / 2;
    const VSR = Vcar * r;
    const alphaRad = alpha * Math.PI / 180;
    const gammaRad = gamma * Math.PI / 180;
    const betaRad = beta * Math.PI / 180;
    const mu1 = 0.1;
    const mu2 = 0.1 / (1 + VSR / 10);
    const mu3 = 0.2;
    let f1, f2, f3;
    if (grooveType === 'U') {
      const denom = Math.PI - betaRad - gammaRad - Math.sin(betaRad) + Math.sin(gammaRad);
      const numer = 4 * (Math.cos(gammaRad / 2) - Math.sin(betaRad / 2));
      f1 = mu1 * numer / denom;
      f2 = mu2 * numer / denom;
      f3 = mu3 * numer / denom;
    } else if (grooveType === 'V hardened' || hardened) {
      f1 = mu1 / Math.sin(gammaRad / 2);
      f2 = mu2 / Math.sin(gammaRad / 2);
      f3 = mu3 / Math.sin(gammaRad / 2);
    } else {
      const denom = Math.PI - betaRad - Math.sin(betaRad);
      const numer = 4 * (1 - Math.sin(betaRad / 2));
      f1 = mu1 * numer / denom;
      f2 = mu2 * numer / denom;
      f3 = mu3 * numer / denom;
    }
    const e1 = Math.exp(f1 * alphaRad);
    const e2 = Math.exp(f2 * alphaRad);
    const e3 = Math.exp(f3 * alphaRad);
    if (![f1, f2, f3, e1, e2, e3].every(Number.isFinite)) {
      return result('fail', 'هندسه شیار فلکه کشش برای محاسبه کشش معتبر نیست (γ، β یا α).');
    }
    const ratio = (a1, a2) => (a2 === 0 ? NaN : a1 / a2);
    const within = (value, limit) => Number.isFinite(value) && value <= limit;
    const atLeast = (value, limit) => Number.isFinite(value) && value >= limit;

    // حالت اول: بارگیری با ۱۲۵٪
    const Q1 = 1.25 * Q;
    const ratio1b = ratio((P + Q1) * GN / r + MComp * GN / (2 * r) + MSR * GN - FRCar / r,
      (MCwt + MCR) * GN / r + MComp * GN / (2 * r) + FRCwt / r);
    const ratio1t = ratio((P + Q1 + MCR + MTrav) * GN / r + MComp * GN / (2 * r) - FRCar / r,
      MCwt * GN / r + MComp * GN / (2 * r) + MSR * GN + FRCwt / r);
    const ok1b = within(ratio1b, e1);
    const ok1t = within(ratio1t, e1);

    // حالت دوم: توقف اضطراری کابین خالی
    const ratio2b = ratio((MCwt + MCR) * (GN + a) / r + MComp * GN / (2 * r) - FRCwt / r,
      P * (GN - a) / r + MComp * GN / (2 * r) + MSR * (GN - r * a) + FRCar / r);
    const ratio2t = ratio(MCwt * (GN + a) / r + MComp * GN / (2 * r) + MSR * (GN + r * a) - FRCwt / r,
      (P + MCR + MTrav) * (GN - a) / r + MComp * GN / (2 * r) + FRCar / r);
    const ok2b = within(ratio2b, e2);
    const ok2t = within(ratio2t, e2);

    // حالت سوم: توقف اضطراری کابین پر
    const Q3 = Q;
    const ratio3b = ratio((P + Q3) * (GN + a) / r + MComp * GN / (2 * r) + MSR * (GN + r * a) - FRCar / r,
      (MCwt + MCR) * (GN - a) / r + MComp * GN / (2 * r) + FRCwt / r);
    const ratio3t = ratio((P + Q3 + MCR + MTrav) * (GN + a) / r + MComp * GN / (2 * r) - FRCar / r,
      MCwt * (GN - a) / r + MComp * GN / (2 * r) + MSR * (GN - r * a) + FRCwt / r);
    const ok3b = within(ratio3b, e2);
    const ok3t = within(ratio3t, e2);

    // حالت چهارم: کابین یا وزنه متوقف
    const ratio4a = ratio((P + MCR + MTrav) * GN / r + MComp * GN / (2 * r) + FRCar / r, MSR * GN);
    const ratio4b = ratio((MCwt + MCR) * GN / r + MComp * GN / (2 * r) + FRCwt / r, MSR * GN);
    const ok4a = atLeast(ratio4a, e3);
    const ok4b = atLeast(ratio4b, e3);

    // ضریب اطمینان
    const Kp = (Nps + Npr === 0) ? 0 : Math.pow(Dt / Dp, 4);
    const Neqp = Kp * (Nps + 4 * Npr);
    const Nequiv = Neqt + Neqp;
    const Dratio = Dt / dr;
    const logTerm1 = Math.log10(695.85 * 1e6 * Nequiv / Math.pow(Dratio, 8.567));
    const logTerm2 = Math.log10(77.09 * Math.pow(Dratio, -2.895));
    let Sf_min = Math.pow(10, 2.6834 - logTerm1 / logTerm2);
    if (Sf_min < 12) Sf_min = 12;
    const forcePerRope = ((P + Q3) * GN / r + MComp * GN / (2 * r) + MSR * GN) / nS;
    const Sf_cur = forcePerRope === 0 ? 0 : FSR * 1000 / forcePerRope;
    const sfOk = within(Sf_min, Sf_cur);

    const checks = [
      { ok: ok1b, label: 'حالت ۱ (بارگیری ۱۲۵٪) – پایین‌ترین طبقه' },
      { ok: ok1t, label: 'حالت ۱ (بارگیری ۱۲۵٪) – بالاترین طبقه' },
      { ok: ok2b, label: 'حالت ۲ (توقف اضطراری کابین خالی) – پایین' },
      { ok: ok2t, label: 'حالت ۲ (توقف اضطراری کابین خالی) – بالا' },
      { ok: ok3b, label: 'حالت ۳ (توقف اضطراری کابین پر) – پایین' },
      { ok: ok3t, label: 'حالت ۳ (توقف اضطراری کابین پر) – بالا' },
      { ok: ok4a, label: 'حالت ۴ – وزنه روی بافر' },
      { ok: ok4b, label: 'حالت ۴ – کابین روی بافر' },
      { ok: sfOk, label: 'ضریب اطمینان سیم‌بکسل' }
    ];
    const issues = checks.filter(check => !check.ok).map(check => check.label);
    if (issues.length) {
      return result('fail', 'یک یا چند بررسی کشش و ضریب اطمینان سیم‌بکسل نامعتبر است.', issues);
    }
    return result('ok',
      `همه بررسی‌های کشش و ضریب اطمینان معتبر است (Sf=${fx(Sf_cur, 1)} ≥ ${fx(Sf_min, 1)}).`);
  }

  // ===== محاسبات ریل‌های هادی کابین =====
  function rail(s) {
    s = s || window.AppState || {};
    const lift = s.lift || {};
    const railData = s.rail || {};
    const P = num(lift.p);
    const Q = num(lift.q);
    const DX = num(lift.dx);
    const DY = num(lift.dy);
    const l = num(railData.l);
    const h = num(railData.h);
    const n = num(railData.n);
    const Maux = num(railData.maux);
    const XC = num(railData.xc);
    const YC = num(railData.yc);
    const XP = num(railData.xp);
    const YP = num(railData.yp);
    const XS = num(railData.xs);
    const YS = num(railData.ys);
    const Xi = num(railData.xi);
    const Yi = num(railData.yi);
    const railType = railData.type;
    const safetyGear = railData.safetyGearType;
    const liftType = lift.type;
    const required = { P, Q, DX, DY, l, h, n, Maux, XC, YC, XP, YP, XS, YS, Xi, Yi };
    const missing = Object.keys(required).filter(key => required[key] === null);
    if (!railType || !RAIL_TABLE[railType]) {
      missing.push('نوع ریل راهنما');
    }
    if (!safetyGear) missing.push('نوع ترمز ایمنی');
    if (!liftType) missing.push('کاربری آسانسور');
    if (missing.length) {
      return incomplete('برخی ورودی‌های محاسبه ریل کامل نیست: ' + missing.join('، '));
    }
    const railSpec = RAIL_TABLE[railType];
    if (!(h > 0) || !(n > 0) || !(railSpec.A > 0) || !(railSpec.i > 0) || !(railSpec.Wxx > 0) || !(railSpec.Wyy > 0) || !(railSpec.Ixx > 0) || !(railSpec.Iyy > 0) || !(railSpec.c > 0)) {
      return incomplete('مقادیر هندسی ریل یا فاصله کفشک‌ها برای محاسبه کافی نیست.');
    }
    let K1 = 2;
    if (safetyGear === 'غلطکی') K1 = 3;
    else if (safetyGear === 'لحظه ای') K1 = 5;
    const E = 210000;
    const K2 = 1.2;
    const K3 = 2.0;
    const A = railSpec.A * 100;
    const c = railSpec.c;
    const Ix = railSpec.Ixx * 10000;
    const Iy = railSpec.Iyy * 10000;
    const Wx = railSpec.Wxx * 1000;
    const Wy = railSpec.Wyy * 1000;
    const i = railSpec.i * 10;
    const lambda = l / i;
    const omega = getOmega(lambda, OMEGA_370);
    let Fs;
    if (Q < 2500) Fs = 0.4 * GN * Q;
    else if (liftType === 'مسافری') Fs = 0.6 * GN * Q;
    else Fs = 0.85 * GN * Q;

    // حالت اول: پاراشوت
    const Fk = K1 * GN * (Q + P) / n;
    const sigmaK = (Fk + K3 * Maux) * omega / A;
    const Fx1 = Math.max(
      K1 * GN * Math.abs(Q * (XC + DX / 8) + P * XP) / (n * h),
      K1 * GN * Math.abs(Q * (XC - DX / 8) + P * XP) / (n * h)
    );
    const My1 = 3 * Fx1 * l / 16;
    const sigmaY1 = My1 / Wy;
    const Fy1 = K1 * GN * Math.abs(Q * YC + P * YP) / (n / 2 * h);
    const Mx1 = 3 * Fy1 * l / 16;
    const sigmaX1 = Mx1 / Wx;
    const sigmaM1 = sigmaX1 + sigmaY1;
    const sigma1 = sigmaM1 + (Fk + K3 * Maux) / A;
    const sigmaC1 = sigmaK + 0.9 * sigmaM1;
    const sigmaF1 = 1.85 * Fx1 / (c * c);
    const deltaX1 = 0.7 * Fx1 * Math.pow(l, 3) / (48 * E * Iy);
    const deltaY1 = 0.7 * Fy1 * Math.pow(l, 3) / (48 * E * Ix);

    const Fx1y = K1 * GN * Math.abs(Q * XC + P * XP) / (n * h);
    const My1y = 3 * Fx1y * l / 16;
    const sigmaY1y = My1y / Wy;
    const Fy1y = Math.max(
      K1 * GN * Math.abs(Q * (YC + DY / 8) + P * YP) / (n / 2 * h),
      K1 * GN * Math.abs(Q * (YC - DY / 8) + P * YP) / (n / 2 * h)
    );
    const Mx1y = 3 * Fy1y * l / 16;
    const sigmaX1y = Mx1y / Wx;
    const sigmaM1y = sigmaX1y + sigmaY1y;
    const sigma1y = sigmaM1y + (Fk + K3 * Maux) / A;
    const sigmaC1y = sigmaK + 0.9 * sigmaM1y;
    const sigmaF1y = 1.85 * Fx1y / (c * c);
    const deltaX1y = 0.7 * Fx1y * Math.pow(l, 3) / (48 * E * Iy);
    const deltaY1y = 0.7 * Fy1y * Math.pow(l, 3) / (48 * E * Ix);

    // حالت دوم: حرکت عادی
    const Fx2 = Math.max(
      K2 * GN * Math.abs(Q * (XC + DX / 8 - XS) + P * (XP - XS)) / (n * h),
      K2 * GN * Math.abs(Q * (XC - DX / 8 - XS) + P * (XP - XS)) / (n * h)
    );
    const My2 = 3 * Fx2 * l / 16;
    const sigmaY2 = My2 / Wy;
    const Fy2 = K2 * GN * Math.abs(Q * (YC - YS) + P * (YP - YS)) / (n / 2 * h);
    const Mx2 = 3 * Fy2 * l / 16;
    const sigmaX2 = Mx2 / Wx;
    const sigmaM2 = sigmaX2 + sigmaY2;
    const sigma2 = sigmaM2 + K3 * Maux / A;
    const sigmaF2 = 1.85 * Fx2 / (c * c);
    const deltaX2 = 0.7 * Fx2 * Math.pow(l, 3) / (48 * E * Iy);
    const deltaY2 = 0.7 * Fy2 * Math.pow(l, 3) / (48 * E * Ix);

    const Fx2y = K2 * GN * Math.abs(Q * (XC - XS) + P * (XP - XS)) / (n * h);
    const My2y = 3 * Fx2y * l / 16;
    const sigmaY2y = My2y / Wy;
    const Fy2y = Math.max(
      K2 * GN * Math.abs(Q * (YC + DY / 8 - YS) + P * (YP - YS)) / (n / 2 * h),
      K2 * GN * Math.abs(Q * (YC - DY / 8 - YS) + P * (YP - YS)) / (n / 2 * h)
    );
    const Mx2y = 3 * Fy2y * l / 16;
    const sigmaX2y = Mx2y / Wx;
    const sigmaM2y = sigmaX2y + sigmaY2y;
    const sigma2y = sigmaM2y + K3 * Maux / A;
    const sigmaF2y = 1.85 * Fx2y / (c * c);
    const deltaX2y = 0.7 * Fx2y * Math.pow(l, 3) / (48 * E * Iy);
    const deltaY2y = 0.7 * Fy2y * Math.pow(l, 3) / (48 * E * Ix);

    // حالت سوم: بارگیری
    const Fx3 = Math.abs(P * GN * (XP - XS) + Fs * (Xi - XS)) / (n * h);
    const My3 = 3 * Fx3 * l / 16;
    const sigmaY3 = My3 / Wy;
    const Fy3 = Math.abs(P * GN * (YP - YS) + Fs * (Yi - YS)) / (n / 2 * h);
    const Mx3 = 3 * Fy3 * l / 16;
    const sigmaX3 = Mx3 / Wx;
    const sigmaM3 = sigmaX3 + sigmaY3;
    const sigma3 = sigmaM3 + K3 * Maux / A;
    const sigmaF3 = 1.85 * Fx3 / (c * c);
    const deltaX3 = 0.7 * Fx3 * Math.pow(l, 3) / (48 * E * Iy);
    const deltaY3 = 0.7 * Fy3 * Math.pow(l, 3) / (48 * E * Ix);

    const limit1 = 205;
    const limit2 = 165;
    const checkAll = (values, limit) => values.every(v => Number.isFinite(v) && v <= limit);
    const checkDelta = values => values.every(v => Number.isFinite(v) && v <= 5);
    const checks = [
      { ok: checkAll([sigmaM1, sigma1, sigmaC1, sigmaF1], limit1), label: 'حالت ۱ (پاراشوت) – محور X' },
      { ok: checkDelta([deltaX1, deltaY1]), label: 'حالت ۱ (پاراشوت) – خیز محور X' },
      { ok: checkAll([sigmaM1y, sigma1y, sigmaC1y, sigmaF1y], limit1), label: 'حالت ۱ (پاراشوت) – محور Y' },
      { ok: checkDelta([deltaX1y, deltaY1y]), label: 'حالت ۱ (پاراشوت) – خیز محور Y' },
      { ok: checkAll([sigmaM2, sigma2, sigmaF2], limit2), label: 'حالت ۲ (حرکت عادی) – محور X' },
      { ok: checkDelta([deltaX2, deltaY2]), label: 'حالت ۲ (حرکت عادی) – خیز محور X' },
      { ok: checkAll([sigmaM2y, sigma2y, sigmaF2y], limit2), label: 'حالت ۲ (حرکت عادی) – محور Y' },
      { ok: checkDelta([deltaX2y, deltaY2y]), label: 'حالت ۲ (حرکت عادی) – خیز محور Y' },
      { ok: checkAll([sigmaM3, sigma3, sigmaF3], limit2), label: 'حالت ۳ (بارگیری)' },
      { ok: checkDelta([deltaX3, deltaY3]), label: 'حالت ۳ (بارگیری) – خیز' }
    ];
    const issues = checks.filter(check => !check.ok).map(check => check.label);
    if (issues.length) {
      return result('fail', 'یک یا چند بررسی تنش و خیز ریل راهنما نامعتبر است.', issues);
    }
    return result('ok', `λ=${fx(lambda, 1)} · ω=${fx(omega, 3)} · تنش‌ها و خیزها در محدوده مجاز است.`);
  }

  // ===== محاسبه ظرفیت کابین =====
  function getMaxArea(q) {
    if (q <= 2500) return interpolateTable(MAX_AREA_TABLE, q);
    return 5.00 + (q - 2500) / 100 * 0.16;
  }
  function getMinArea(persons) {
    if (persons <= 20) return interpolateTable(MIN_AREA_TABLE, persons);
    return 3.13 + (persons - 20) * 0.115;
  }
  function calculateAreas(dx, dy, doors) {
    let a1 = 0;
    let a2 = 0;
    const active = (doors || []).filter(door => door && door.active);
    for (const door of active) {
      const info = CABIN_DOOR_TYPES[door.type];
      if (!info) return null;
      const width = num(door.width);
      const dd = num(door.dd);
      if (width === null || dd === null) return null;
      a1 += (dd * width) / 1e6;
      a2 += (info.factor * width) / 1e6;
    }
    const a3 = (dx * dy) / 1e6;
    const total = Math.round((a1 + a2 + a3) * 1000) / 1000;
    return { a1: a1, a2: a2, a3: a3, total: total };
  }
  function cabin(s) {
    s = s || window.AppState || {};
    const lift = s.lift || {};
    const dx = num(lift.dx);
    const dy = num(lift.dy);
    const persons = num(lift.persons);
    const q = num(lift.q);
    const manual = Boolean(lift.manualAreaOn);
    const atotal = num(lift.atotal);
    const missing = [];
    if (dx === null || !(dx > 0)) missing.push('عمق کابین');
    if (dy === null || !(dy > 0)) missing.push('عرض کابین');
    if (persons === null || !(persons > 0)) missing.push('تعداد مسافر');
    if (q === null || !(q > 0)) missing.push('بار نامی');
    if (manual && (atotal === null || !(atotal > 0))) missing.push('مساحت دستی');
    if (missing.length) {
      return incomplete('برخی ورودی‌های محاسبه مساحت کابین کامل نیست: ' + missing.join('، '));
    }
    const autoCalc = calculateAreas(dx, dy, s.doors || []);
    if (!autoCalc) {
      return incomplete('مشخصات درهای فعال کابین برای محاسبه مساحت کامل نیست.');
    }
    const total = manual ? Math.round(atotal * 1000) / 1000 : autoCalc.total;
    const amin = getMinArea(persons);
    const amax = getMaxArea(q);
    const qIsValid = q >= 75 * persons;
    const isOk = total >= amin && total <= amax;
    if (!qIsValid) {
      return result('fail', `بار نامی (${q} kg) کمتر از حداقل مجاز (${75 * persons} kg) است.`);
    }
    if (isOk) {
      return result('ok', `مساحت ${fx(total, 3)} m² در محدوده مجاز ${fx(amin, 2)} تا ${fx(amax, 2)} m² است.`);
    }
    if (total < amin) {
      return result('fail', `مساحت ${fx(total, 3)} m² کمتر از حداقل مجاز (${fx(amin, 2)} m²) است.`);
    }
    return result('fail', `مساحت ${fx(total, 3)} m² بیشتر از حداکثر مجاز (${fx(amax, 2)} m²) است.`);
  }

  // ===== اعتبارسنجی پاراشوت =====
  function safetyGear(attrs, s) {
    attrs = attrs || {};
    s = s || window.AppState || {};
    const lift = s.lift || {};
    const p = num(lift.p);
    const q = num(lift.q);
    const vcar = num(lift.vcar);
    const capacity = num(attrs.safetyCapacity);
    const speed = num(attrs.safetySpeed);
    const checks = [];

    if (p === null || q === null) {
      checks.push({ key: 'safetyCapacity', ok: null, message: 'جرم کابین یا بار نامی برای محاسبه ظرفیت P+Q در دسترس نیست.' });
    } else {
      const sum = p + q;
      const min = sum * 0.925;
      const max = sum * 1.075;
      if (capacity === null) {
        checks.push({ key: 'safetyCapacity', ok: null, message: `ظرفیت وارد نشده است؛ محدوده مجاز ${fx(min, 1)} تا ${fx(max, 1)} kg است.` });
      } else if (capacity >= min - 1e-9 && capacity <= max + 1e-9) {
        checks.push({ key: 'safetyCapacity', ok: true, message: `ظرفیت ${capacity} kg با P+Q=${sum} kg در محدوده مجاز ±۷٫۵٪ (${fx(min, 1)} تا ${fx(max, 1)} kg) است.` });
      } else {
        checks.push({ key: 'safetyCapacity', ok: false, message: `ظرفیت ${capacity} kg خارج از محدوده مجاز ±۷٫۵٪ نسبت به P+Q=${sum} kg (${fx(min, 1)} تا ${fx(max, 1)} kg) است.` });
      }
    }

    if (vcar === null) {
      checks.push({ key: 'safetySpeed', ok: null, message: 'سرعت نامی کابین برای بررسی سرعت درگیری در دسترس نیست.' });
    } else if (speed === null) {
      checks.push({ key: 'safetySpeed', ok: null, message: `سرعت درگیری وارد نشده است؛ باید بیشتر از سرعت نامی ${vcar} m/s باشد.` });
    } else if (speed > vcar) {
      checks.push({ key: 'safetySpeed', ok: true, message: `سرعت درگیری ${speed} m/s از سرعت نامی ${vcar} m/s بیشتر است.` });
    } else {
      checks.push({ key: 'safetySpeed', ok: false, message: `سرعت درگیری (${speed} m/s) باید بیشتر از سرعت نامی (${vcar} m/s) باشد.` });
    }

    const hasFail = checks.some(check => check.ok === false);
    const hasNull = checks.some(check => check.ok === null);
    const status = hasFail ? 'fail' : hasNull ? 'incomplete' : 'ok';
    const issues = checks.filter(check => check.ok === false).map(check => check.message);
    const detail = status === 'ok'
      ? 'ظرفیت و سرعت درگیری پاراشوت با مشخصات محاسبات استاندارد سازگار است.'
      : status === 'incomplete'
        ? checks.filter(check => check.ok === null).map(check => check.message).join(' ')
        : 'مقادیر واردشده با شرایط استاندارد سازگار نیست.';
    return { status: status, label: STATUS_LABELS[status], detail: detail, issues: issues, checks: checks };
  }

  // ===== محاسبه نیروهای کف و سقف چاه =====
  function forces(s) {
    s = s || window.AppState || {};
    const lift = s.lift || {};
    const motorData = s.motor || {};
    const d = deriveFor(s);
    if (d.mSRtotal === null) {
      return result('fail', 'برای نوع و قطر انتخاب‌شدهٔ سیم‌بکسل داده مرجع موجود نیست.');
    }
    const P = num(lift.p);
    const Q = num(lift.q);
    const Mgb = num(motorData.mgb);
    const hookRaw = motorData.hookCapacity;
    const Nhook = num(hookRaw === undefined || hookRaw === null || hookRaw === '' ? 1500 : hookRaw);
    const missing = [];
    if (P === null) missing.push('P');
    if (Q === null) missing.push('Q');
    if (Mgb === null) missing.push('Mgb');
    if (Nhook === null) missing.push('ظرفیت قلاب سقف');
    if (missing.length) {
      return incomplete('برخی ورودی‌های محاسبه نیروهای کف و سقف چاه کامل نیست: ' + missing.join('، '));
    }
    if (Mgb > Nhook) {
      return result(
        'fail',
        `بررسی قلاب سقف نامعتبر است — جرم سیستم محرکه (${Mgb} kg) بیشتر از ظرفیت قلاب سقف (${Nhook} kg) است.`,
        [`بررسی قلاب سقف: Mgb=${Mgb} kg > N_hook=${Nhook} kg`]
      );
    }
    return result('ok', `بررسی قلاب سقف معتبر است (Mgb=${Mgb} kg ≤ N_hook=${Nhook} kg).`);
  }

  // ===== محاسبه زاویه پیچش طناب (α) =====
  function angle(s) {
    s = s || window.AppState || {};
    const motorData = s.motor || {};
    const ropeData = s.rope || {};
    const manual = Boolean(motorData.alphaManual);
    let value;
    if (manual) {
      value = num(ropeData.alpha);
      if (value === null || !(value > 0) || value > 720) {
        return incomplete('مقدار دستی زاویه پیچش طناب وارد نشده یا خارج از محدودهٔ مجاز (۱ تا ۷۲۰ درجه) است.');
      }
    } else {
      value = typeof s.calculateWrapAngle === 'function' ? s.calculateWrapAngle() : null;
      if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return result('fail', 'هندسهٔ چیدمان فلکه‌ها برای محاسبهٔ زاویهٔ پیچش طناب معتبر نیست.', ['هندسهٔ چیدمان فلکه‌ها نامعتبر است']);
      }
      value = Number(value);
    }
    return result('ok', `زاویهٔ پیچش طناب α=${fx(value, 0)}° است.`);
  }

  // ===== وضعیت همهٔ صفحه‌های محاسبات =====
  const PAGE_CHECKS = [
    { page: 'calc',       file: 'cabin-capacity.html',  title: 'محاسبه ظرفیت کابین',       check: cabin },
    { page: 'rail',       file: 'rail-calc.html',       title: 'محاسبات ریل',              check: rail },
    { page: 'rope-angle', file: 'rope-angle-calc.html', title: 'محاسبه زاویه آلفا',        check: angle },
    { page: 'rope',       file: 'rope-calc.html',       title: 'محاسبات سیم بکسل',         check: rope },
    { page: 'forces',     file: 'pit-head-forces.html', title: 'نیروهای کف و سقف چاه',      check: forces },
    { page: 'motor',      file: 'motor-gearbox.html',   title: 'محاسبات موتور و گیربکس',   check: motor }
  ];

  function all(s) {
    s = s || window.AppState || {};
    return PAGE_CHECKS.map(item => Object.assign(
      { page: item.page, file: item.file, title: item.title },
      item.check(s)
    ));
  }

  window.CalcStatus = {
    motor: motor,
    rope: rope,
    rail: rail,
    cabin: cabin,
    safetyGear: safetyGear,
    forces: forces,
    angle: angle,
    all: all,
    ropeInfo: ropeInfo,
    railInfo: railInfo,
    derive: deriveFor,
    labels: STATUS_LABELS
  };
})();
