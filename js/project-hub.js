// ============================================
// ProjectHub — آسانسورها، پروژه‌ها و قراردادها (ذخیره در مرورگر کاربر)
// ============================================
(function () {
  'use strict';

  const STORAGE_KEY = 'owj.projectHub.v1';

  const hub = {
    data: { elevators: [], projects: [], contracts: [] },
    activeElevatorId: null,
    autoOpen: null,
    _listeners: []
  };

  let defaultSpecs = null;
  let saveSuppressed = 0;
  let saveTimer = null;

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  // ===== گزینه‌ها و الگوهای مبتنی بر فرم استعلام پروژه =====
  const PROJECT_USAGES = [
    ['residential', 'مسکونی'],
    ['commercial', 'اداری، تجاری و هتل'],
    ['hospital', 'بیمارستان'],
    ['industrial', 'صنعتی']
  ];
  const PROVINCES = ['تهران', 'البرز', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی', 'آذربایجان غربی', 'خوزستان', 'قم', 'گیلان', 'مازندران', 'کرمان', 'یزد', 'مرکزی', 'قزوین', 'کرمانشاه', 'همدان', 'گلستان', 'اردبیل', 'زنجان', 'سیستان و بلوچستان', 'هرمزگان', 'بوشهر', 'لرستان', 'کردستان', 'خراسان شمالی', 'خراسان جنوبی', 'چهارمحال و بختیاری', 'سمنان', 'کهگیلویه و بویراحمد', 'ایلام'];
  const DOOR_DIRECTIONS = [
    ['front', 'بازشو جلو'],
    ['rear', 'بازشو روبرو'],
    ['right', 'بازشو راست'],
    ['left', 'بازشو چپ']
  ];
  const LIFT_TYPES = [
    ['مسافری', 'مسافری'],
    ['باری-مسافری', 'باری-مسافری'],
    ['بارگیری با وسیله', 'بارگیری با وسیله']
  ];
  const VCAR_OPTIONS = [0.63, 0.75, 1, 1.25, 1.5, 1.6, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6];
  const numberPairs = (values, suffix) => values.map(value => [String(value), suffix ? value + suffix : String(value)]);
  const GROOVE_TYPES = [['U', 'U شکل'], ['V', 'V شکل']];
  const GAMMA_OPTIONS = numberPairs([25, 30, 35, 36, 38, 40, 42, 45, 50, 55, 60], '°');
  const BETA_OPTIONS = numberPairs([0, 75, 80, 85, 90, 95, 96, 97, 100, 102, 105, 106], '°');
  const ROPE_DIAMETERS = numberPairs([6, 6.5, 8, 9, 10, 11, 12, 13, 16]);
  const ROPE_COUNTS = numberPairs([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const SUSPENSION_FACTORS = [['1', '1:1'], ['2', '2:1']];
  const ropeTypes = ['G-Wolf F819 S-FE', 'G-Wolf F819 W-FE', 'G-Wolf PAWO F3', 'G-Wolf PAWO F7', 'G-Wolf PAWO F7 S', 'DRAKO 8x19 S- FC', 'DRAKO 8x19 W- FC', 'DRAKO 210 TF', 'DRAKO 250 T', 'Other 8x19S-NFC', 'Other 8x19S-PWRC'];
  const ROPE_TYPES = ropeTypes.map(value => [value, value]);
  const railTypes = ['T45/A', 'T50/A', 'T70-1/A', 'T70-70-9/A', 'T82/A-B', 'T89/A-B', 'T90/A-B', 'T114/B', 'T125/B', 'T140-1/B', 'T127-1/B', 'T127-2/B', 'TXX/X'];
  const RAIL_TYPES = railTypes.map(value => [value, value]);
  const SAFETY_GEAR_TYPES = [['تدریجی', 'تدریجی'], ['غلطکی', 'غلطکی'], ['لحظه ای', 'لحظه ای']];
  const GUIDE_SHOE_TYPES = [['لغزشی بی روغن', 'لغزشی بی روغن'], ['لغزشی با روغن', 'لغزشی با روغن'], ['غلطکی', 'غلطکی']];
  const SYSTEM_TYPES = [
    ['traction', 'کششی با موتورخانه'],
    ['mrl', 'کششی بدون موتورخانه (MRL)'],
    ['hydraulic', 'هیدرولیک']
  ];
  const LANDING_DOOR_TYPES = [
    ['auto', 'تمام اتوماتیک'],
    ['semi-auto', 'نیمه اتوماتیک'],
    ['manual', 'دستی (لولایی)']
  ];
  const SUSPENSIONS = [[1, '۱:۱'], [2, '۲:۱'], [4, '۴:۱'], [8, '۸:۱']];
  const GOODS_CATEGORIES = [
    ['package', 'پکیج آسانسور'],
    ['motor', 'موتور و گیربکس'],
    ['tractionSheave', 'فلکه کشش موتور'],
    ['guidePulley', 'فلکه‌های هرزگرد و فاصله‌انداز'],
    ['rope', 'سیم بکسل'],
    ['safetyGear', 'پاراشوت'],
    ['rail', 'ریل راهنما'],
    ['controller', 'تابلو فرمان'],
    ['cabin', 'کابین آسانسور'],
    ['doors', 'درب طبقات و کابین'],
    ['travelCable', 'تراول کابل'],
    ['other', 'سایر تجهیزات']
  ];
  const LEGACY_GOODS_CATEGORIES = {
    'پکیج آسانسور': 'package',
    'سیستم محرکه': 'motor',
    'تابلو فرمان': 'controller',
    'کابین و پلتفرم': 'cabin',
    'درب طبقات و کابین': 'doors',
    'ریل راهنما': 'rail',
    'فلکه کشش و هرزگرد': 'tractionSheave',
    'سایر تجهیزات': 'other'
  };
  // فیلدهای فنی هر دستهٔ کالا؛ مقدارشان با مسیر spec در AppState هم‌گام می‌شود تا محاسبات استاندارد از همان اعداد استفاده کند.
  const GOODS_FIELDS = {
    motor: [
      { key: 'type', label: 'نام سازنده موتور', type: 'text', maxlength: 80, spec: 'motor.type', param: 'Motor Type', wide: true },
      { key: 'wout', label: 'توان خروجی', type: 'number', min: 0, max: 1000, step: 0.1, spec: 'motor.wout', param: 'Wout', unit: 'kW' },
      { key: 'csmax', label: 'بار استاتیکی', type: 'number', min: 0, max: 100000, step: 10, spec: 'motor.csmax', param: 'Csmax', unit: 'kg' }
    ],
    tractionSheave: [
      { key: 'grooveType', label: 'نوع شیار فلکه کشش', type: 'select', options: GROOVE_TYPES, spec: 'motor.grooveType', param: 'Groove Type' },
      { key: 'gamma', label: 'زاویه شیار فلکه کشش', type: 'select', options: GAMMA_OPTIONS, spec: 'motor.gamma', numeric: true, param: 'γ' },
      { key: 'grooveHardened', label: 'سخت‌کاری شیار', type: 'checkbox', spec: 'motor.grooveHardened', param: 'Hardened' },
      { key: 'beta', label: 'زاویه زیر برش', type: 'select', options: BETA_OPTIONS, spec: 'motor.beta', numeric: true, param: 'β' },
      { key: 'dt', label: 'قطر فلکه کشش موتور', type: 'number', min: 100, max: 2000, step: 10, spec: 'motor.dt', param: 'Dt', unit: 'mm' },
      { key: 'dr', label: 'قطر سیم بکسل', type: 'select', options: ROPE_DIAMETERS, spec: 'rope.dr', numeric: true, param: 'dr', unit: 'mm' },
      { key: 'nt', label: 'تعداد طناب‌های تعلیق', type: 'select', options: ROPE_COUNTS, spec: 'rope.nt', numeric: true, param: 'ns' },
      { key: 'r', label: 'ضریب طناب‌بندی', type: 'select', options: SUSPENSION_FACTORS, spec: 'rope.r', numeric: true, param: 'r' }
    ],
    rope: [
      { key: 'ropeType', label: 'نوع سیم بکسل', type: 'select', options: ROPE_TYPES, spec: 'rope.type', param: 'Rope Type', wide: true }
    ],
    rail: [
      { key: 'railType', label: 'نوع ریل راهنما', type: 'select', options: RAIL_TYPES, spec: 'rail.type', param: 'Rail Type', wide: true },
      { key: 'n', label: 'تعداد ریل', type: 'select', options: numberPairs([2, 4]), spec: 'rail.n', numeric: true, param: 'n' }
    ],
    safetyGear: [
      { key: 'safetyGearType', label: 'نوع ترمز ایمنی', type: 'select', options: SAFETY_GEAR_TYPES, spec: 'rail.safetyGearType', param: 'Safety Gear', wide: true }
    ],
    cabin: [
      { key: 'p', label: 'جرم کابین خالی و اجزای متصل به آن', type: 'number', min: 0, max: 10000, step: 10, spec: 'lift.p', param: 'P', unit: 'kg' },
      { key: 'guideShoeType', label: 'نوع کفشک‌های راهنما', type: 'select', options: GUIDE_SHOE_TYPES, spec: 'lift.guideShoeType', param: 'Guide Shoe', wide: true },
      { key: 'h', label: 'فاصله عمودی بین کفشک‌های بالا و پایین کابین', type: 'number', min: 0, max: 5000, step: 10, spec: 'rail.h', param: 'h', unit: 'mm' }
    ],
    travelCable: [
      { key: 'ntc', label: 'تعداد کابل متحرک (تراول کابین)', type: 'select', options: numberPairs([1, 2, 3]), spec: 'rope.ntc', numeric: true, param: 'nt' },
      { key: 'mt', label: 'جرم واحد طول کابل متحرک', type: 'number', min: 0, max: 20, step: 0.01, spec: 'rope.mt', param: 'MT', unit: 'kg/m' }
    ]
  };
  const GOODS_SPEC_ITEMS = [
    { category: 'motor', title: 'موتور آسانسور' },
    { category: 'tractionSheave', title: 'فلکه کشش موتور' },
    { category: 'rope', title: 'سیم بکسل' },
    { category: 'safetyGear', title: 'پاراشوت' },
    { category: 'rail', title: 'ریل راهنما' },
    { category: 'cabin', title: 'کابین آسانسور' },
    { category: 'travelCable', title: 'تراول کابل' }
  ];
  const PULLEY_DEFAULTS = {
    npr: 0,
    list: [
      { location: 'فلکه فاصله انداز سمت کابین (ثابت)', material: 'پلیمری', diameter: 400, count: 1 },
      { location: 'فلکه فاصله انداز سمت وزنه تعادل (ثابت)', material: 'چدنی', diameter: 400, count: 0 },
      { location: 'فلکه هرزگرد متصل به کابین (متحرک)', material: 'پلیمری', diameter: 400, count: 2 },
      { location: 'فلکه هرزگرد روی وزنه تعادل (متحرک)', material: 'پلیمری', diameter: 440, count: 1 }
    ]
  };
  const PULLEY_MATERIALS = ['پلیمری', 'چدنی'];
  const PULLEY_DIAMETERS = [240, 320, 330, 410, 440, 480, 520, 540, 560, 580, 600, 400];
  const PULLEY_COUNTS = [0, 1, 2];
  const DOOR_POSITIONS = ['در اول (جلو)', 'در دوم (راست)', 'در سوم (عقب)', 'در چهارم (چپ)'];
  const DOOR_TYPES = [
    ['bus', 'اتوبوسی'],
    ['telescopic2', 'تلسکوپی ۲ لنگه'],
    ['telescopic3', 'تلسکوپی ۳ لنگه'],
    ['center2', 'سانترال ۲ لنگه'],
    ['center4', 'سانترال ۴ لنگه'],
    ['center6', 'سانترال ۶ لنگه'],
    ['center8', 'سانترال ۸ لنگه']
  ];
  const DOOR_DEFAULTS = [
    { active: true, position: DOOR_POSITIONS[0], type: 'bus', width: 900, dd: 60 },
    { active: false, position: DOOR_POSITIONS[1], type: 'telescopic2', width: 800, dd: 60 },
    { active: false, position: DOOR_POSITIONS[2], type: 'telescopic3', width: 800, dd: 60 },
    { active: false, position: DOOR_POSITIONS[3], type: 'center2', width: 800, dd: 60 }
  ];
  const PROJECT_STAGES = [
    ['survey', 'برداشت و طراحی آسانسور'],
    ['revision', 'ریویزیون / کارگاهی'],
    ['steelwork', 'آهن‌کشی'],
    ['rails', 'ریل‌گذاری'],
    ['doors', 'نصب درب'],
    ['mechanical', 'مکانیکال'],
    ['commissioning', 'راه‌اندازی و استاندارد'],
    ['standard', 'تأییدیه استاندارد و تحویل']
  ];
  const STAGE_STATUS = [
    ['todo', 'در انتظار'],
    ['doing', 'در حال انجام'],
    ['done', 'انجام شده']
  ];

  function buildInquiryRows(stops, oldRows) {
    const rows = [];
    for (let index = 0; index <= stops; index++) {
      const prev = oldRows && oldRows.find(row => row.index === index);
      if (prev) {
        rows.push({ index: index, label: prev.label, height: prev.height, front: !!prev.front, rear: !!prev.rear, right: !!prev.right, left: !!prev.left });
      } else if (index === 0) {
        rows.push({ index: 0, label: '', height: 140, front: false, rear: false, right: false, left: false });
      } else {
        rows.push({ index: index, label: String(index), height: index === stops ? 370 : 320, front: true, rear: false, right: false, left: false });
      }
    }
    return rows;
  }

  const DEFAULT_SPECS = {
    lift: { type: 'مسافری', dx: 1350, dy: 1400, vcar: '1.6', persons: 10, q: 750, stops: 10, height: 28.8, p: 800, guideShoeType: 'لغزشی با روغن', oh: 3700, pitDepth: 1400 },
    motor: { type: 'Wittur/SG8', wout: 11, csmax: 5000, gamma: 25, grooveType: 'U', grooveHardened: false, beta: 97, dt: 400 },
    rail: { type: 'T89/A-B', safetyGearType: 'تدریجی', l: 1800, h: 3200 },
    rope: { type: 'G-Wolf F819 W-FE', dr: 10, nt: 4, r: 2, ntc: 1, mt: 0.45 }
  };

  function readSpecPath(specs, path) {
    return String(path || '').split('.').reduce((acc, key) => (acc === null || acc === undefined ? undefined : acc[key]), specs);
  }

  function defaultGoodsAttrs(category, specs) {
    const attrs = {};
    (GOODS_FIELDS[category] || []).forEach(field => {
      const value = readSpecPath(specs || DEFAULT_SPECS, field.spec);
      if (value !== undefined && value !== null) attrs[field.key] = value;
    });
    return attrs;
  }

  function defaultInquiry(specs) {
    const src = specs || DEFAULT_SPECS;
    const lift = src.lift || DEFAULT_SPECS.lift;
    const rail = src.rail || DEFAULT_SPECS.rail;
    const fallbackSpeed = Number(lift.vcar);
    const persons = Math.max(1, Number(lift.persons) || DEFAULT_SPECS.lift.persons);
    const liftQ = Number(lift.q);
    return {
      liftType: LIFT_TYPES.some(([key]) => key === lift.type) ? lift.type : DEFAULT_SPECS.lift.type,
      width: 150,
      depth: 150,
      stops: 6,
      cabinDepth: Number(lift.dx) || DEFAULT_SPECS.lift.dx,
      cabinWidth: Number(lift.dy) || DEFAULT_SPECS.lift.dy,
      typeMode: 'package',
      persons: persons,
      q: Number.isFinite(liftQ) && liftQ >= persons * 75 ? liftQ : persons * 75,
      speed: VCAR_OPTIONS.includes(fallbackSpeed) ? fallbackSpeed : Number(DEFAULT_SPECS.lift.vcar),
      systemType: 'traction',
      landingDoor: 'auto',
      suspension: 2,
      bracketSpacing: Number(rail.l) || DEFAULT_SPECS.rail.l,
      karaSling: false,
      cwtSafetyGear: false,
      rows: buildInquiryRows(6),
      pulleys: clone(src.pulleys || PULLEY_DEFAULTS),
      doors: clone(src.doors || DOOR_DEFAULTS)
    };
  }

  function defaultGoods(specs) {
    return GOODS_SPEC_ITEMS.map(seed => ({
      id: uid('gd'),
      category: seed.category,
      title: seed.title,
      brand: '',
      qty: 1,
      note: '',
      attrs: defaultGoodsAttrs(seed.category, specs)
    }));
  }

  function defaultCommitments() {
    return [
      { id: uid('cm'), title: 'تأمین برق سه‌فاز تا محل موتورخانه آسانسور', side: 'buyer', stage: 'any', template: true },
      { id: uid('cm'), title: 'آهن‌کشی و آماده‌سازی چاه، ریل‌ها و محل درب‌ها مطابق نقشه', side: 'buyer', stage: 'steelwork', template: true },
      { id: uid('cm'), title: 'تأمین روشنایی و تهویه چاه و موتورخانه', side: 'buyer', stage: 'any', template: true },
      { id: uid('cm'), title: 'تأمین تجهیزات مطابق مشخصات فنی و برندهای مورد توافق', side: 'seller', stage: 'any', template: true },
      { id: uid('cm'), title: 'نصب، راه‌اندازی و تحویل آسانسور', side: 'seller', stage: 'commissioning', template: true },
      { id: uid('cm'), title: 'اخذ تأییدیه استاندارد و تحویل مدارک فنی', side: 'seller', stage: 'standard', template: true }
    ];
  }

  function defaultProjectStages() {
    const map = {};
    PROJECT_STAGES.forEach(([key]) => { map[key] = { status: 'todo', note: '' }; });
    return map;
  }

  function normalizeInquiryPulleys(pulleys) {
    const src = pulleys && typeof pulleys === 'object' ? pulleys : {};
    const list = Array.isArray(src.list) ? src.list : [];
    return {
      npr: Math.max(0, Math.min(6, Math.round(Number(src.npr) || 0))),
      list: PULLEY_DEFAULTS.list.map((fallback, idx) => {
        const row = list[idx] || {};
        const diameter = Number(row.diameter);
        const count = Number(row.count);
        return {
          location: fallback.location,
          material: PULLEY_MATERIALS.includes(row.material) ? row.material : fallback.material,
          diameter: PULLEY_DIAMETERS.includes(diameter) ? diameter : fallback.diameter,
          count: PULLEY_COUNTS.includes(count) ? count : fallback.count
        };
      })
    };
  }

  function normalizeInquiryDoors(doors) {
    const list = Array.isArray(doors) ? doors : [];
    let activeCount = 0;
    return DOOR_DEFAULTS.map((fallback, idx) => {
      const row = list[idx] || {};
      const typeKey = DOOR_TYPES.some(([key]) => key === row.type) ? row.type : fallback.type;
      const width = Number(row.width);
      const dd = Number(row.dd);
      const active = (idx < list.length ? Boolean(row.active) : fallback.active) && activeCount < 3;
      if (active) activeCount++;
      return {
        active: active,
        position: fallback.position,
        type: typeKey,
        width: Number.isFinite(width) && width > 0 ? width : fallback.width,
        dd: row.dd === '' || row.dd === undefined || row.dd === null || !Number.isFinite(dd) ? fallback.dd : dd
      };
    });
  }

  // داده‌های قدیمی: «تعداد دستگاه مشابه» و «ظرفیت انتخابی» حذف شده‌اند؛ کاربری، ابعاد کابین، سرعت نامی و تعداد مسافر
  // و همچنین مشخصات فلکه‌ها و درهای کابین از محاسبات استاندارد خوانده می‌شوند و بازشوی جلو برای همهٔ توقف‌ها پیش‌فرض است.
  function migrateInquiry(inquiry, specs) {
    const src = specs || {};
    const lift = src.lift || {};
    delete inquiry.units;
    delete inquiry.capacityMode;
    if (!LIFT_TYPES.some(([key]) => key === inquiry.liftType)) {
      inquiry.liftType = LIFT_TYPES.some(([key]) => key === lift.type) ? lift.type : 'مسافری';
    }
    if (!Number.isFinite(Number(inquiry.cabinDepth))) inquiry.cabinDepth = Number(lift.dx) || DEFAULT_SPECS.lift.dx;
    if (!Number.isFinite(Number(inquiry.cabinWidth))) inquiry.cabinWidth = Number(lift.dy) || DEFAULT_SPECS.lift.dy;
    if (!Number.isFinite(Number(inquiry.persons)) || Number(inquiry.persons) < 1) {
      inquiry.persons = Number(lift.persons) || DEFAULT_SPECS.lift.persons;
    }
    inquiry.persons = Math.max(1, Math.min(50, Math.round(Number(inquiry.persons) || DEFAULT_SPECS.lift.persons)));
    const minLoad = inquiry.persons * 75;
    if (!Number.isFinite(Number(inquiry.q)) || Number(inquiry.q) < minLoad) {
      inquiry.q = minLoad;
    } else {
      inquiry.q = Math.min(10000, Number(inquiry.q));
    }
    if (!VCAR_OPTIONS.includes(Number(inquiry.speed))) {
      const requested = Number(inquiry.speed);
      if (Number.isFinite(requested) && requested > 0) {
        inquiry.speed = VCAR_OPTIONS.reduce((best, value) => (Math.abs(value - requested) < Math.abs(best - requested) ? value : best), VCAR_OPTIONS[0]);
      } else {
        const fromSpecs = Number(lift.vcar);
        inquiry.speed = VCAR_OPTIONS.includes(fromSpecs) ? fromSpecs : Number(DEFAULT_SPECS.lift.vcar);
      }
    }
    if (!Number.isFinite(Number(inquiry.bracketSpacing))) inquiry.bracketSpacing = Number((src.rail || {}).l) || DEFAULT_SPECS.rail.l;
    inquiry.pulleys = normalizeInquiryPulleys(inquiry.pulleys || src.pulleys);
    inquiry.doors = normalizeInquiryDoors(inquiry.doors || src.doors);
    if (!Array.isArray(inquiry.rows)) return;
    const floors = inquiry.rows.filter(row => row.index > 0);
    const legacyDefaultRows = floors.length > 0 && floors.every(row =>
      !!row.front === (row.index === 1) && !row.rear && !row.right && !row.left);
    if (legacyDefaultRows) floors.forEach(row => { row.front = true; });
  }

  function migrateGoods(elevator) {
    const specs = elevator.specs || DEFAULT_SPECS;
    const validKeys = GOODS_CATEGORIES.map(pair => pair[0]);
    const goods = (Array.isArray(elevator.goods) ? elevator.goods : []).filter(item => item && typeof item === 'object');
    goods.forEach(item => {
      if (!item.id) item.id = uid('gd');
      const legacyKey = LEGACY_GOODS_CATEGORIES[item.category];
      if (legacyKey) item.category = legacyKey;
      else if (!validKeys.includes(item.category)) item.category = 'other';
      if (!item.attrs || typeof item.attrs !== 'object') item.attrs = {};
      (GOODS_FIELDS[item.category] || []).forEach(field => {
        if (item.attrs[field.key] === undefined) {
          const fallback = readSpecPath(specs, field.spec);
          if (fallback !== undefined && fallback !== null) item.attrs[field.key] = fallback;
        }
      });
      if (item.title === undefined || item.title === null) item.title = '';
      if (item.brand === undefined || item.brand === null) item.brand = '';
      if (item.note === undefined || item.note === null) item.note = '';
      item.qty = Math.max(1, Number(item.qty) || 1);
    });
    elevator.goods = goods;
    if (!elevator.goodsV2 || elevator.goodsSeedVersion !== 2) {
      GOODS_SPEC_ITEMS.forEach(seed => {
        if (goods.some(item => item.category === seed.category)) return;
        goods.push({
          id: uid('gd'),
          category: seed.category,
          title: seed.title,
          brand: '',
          qty: 1,
          note: '',
          attrs: defaultGoodsAttrs(seed.category, specs)
        });
      });
      elevator.goodsV2 = true;
      elevator.goodsSeedVersion = 2;
    }
    return goods;
  }

  function withElevatorDefaults(elevator) {
    if (!elevator.specs) elevator.specs = clone(DEFAULT_SPECS);
    if (!elevator.inquiry) elevator.inquiry = defaultInquiry(elevator.specs);
    else migrateInquiry(elevator.inquiry, elevator.specs);
    if (!Array.isArray(elevator.goods)) elevator.goods = [];
    migrateGoods(elevator);
    if (!Array.isArray(elevator.commitments)) elevator.commitments = defaultCommitments();
    if (!elevator.projectStages) elevator.projectStages = defaultProjectStages();
    return elevator;
  }

  hub.options = {
    PROJECT_USAGES: PROJECT_USAGES,
    PROVINCES: PROVINCES,
    DOOR_DIRECTIONS: DOOR_DIRECTIONS,
    LIFT_TYPES: LIFT_TYPES,
    VCAR_OPTIONS: VCAR_OPTIONS,
    GROOVE_TYPES: GROOVE_TYPES,
    GAMMA_OPTIONS: GAMMA_OPTIONS,
    BETA_OPTIONS: BETA_OPTIONS,
    ROPE_DIAMETERS: ROPE_DIAMETERS,
    ROPE_COUNTS: ROPE_COUNTS,
    SUSPENSION_FACTORS: SUSPENSION_FACTORS,
    ROPE_TYPES: ROPE_TYPES,
    RAIL_TYPES: RAIL_TYPES,
    SAFETY_GEAR_TYPES: SAFETY_GEAR_TYPES,
    GUIDE_SHOE_TYPES: GUIDE_SHOE_TYPES,
    SYSTEM_TYPES: SYSTEM_TYPES,
    LANDING_DOOR_TYPES: LANDING_DOOR_TYPES,
    SUSPENSIONS: SUSPENSIONS,
    GOODS_CATEGORIES: GOODS_CATEGORIES,
    GOODS_FIELDS: GOODS_FIELDS,
    PULLEY_MATERIALS: PULLEY_MATERIALS,
    PULLEY_DIAMETERS: PULLEY_DIAMETERS,
    PULLEY_COUNTS: PULLEY_COUNTS,
    DOOR_POSITIONS: DOOR_POSITIONS,
    DOOR_TYPES: DOOR_TYPES,
    PROJECT_STAGES: PROJECT_STAGES,
    STAGE_STATUS: STAGE_STATUS
  };
  hub.labelOf = function (pairs, key) {
    const found = (pairs || []).find(pair => String(pair[0]) === String(key));
    return found ? found[1] : String(key === undefined || key === null ? '' : key);
  };
  hub.buildInquiryRows = buildInquiryRows;
  hub.defaultInquiry = defaultInquiry;
  hub.defaultGoodsAttrs = defaultGoodsAttrs;

  function normalize(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const list = value => (Array.isArray(value) ? value : []);
    return { elevators: list(data.elevators), projects: list(data.projects), contracts: list(data.contracts) };
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      hub.data = normalize(raw ? JSON.parse(raw) : null);
    } catch (err) {
      console.warn('[ProjectHub] خواندن داده‌های ذخیره‌شده ممکن نشد؛ از دادهٔ خالی شروع می‌شود.', err);
      hub.data = normalize(null);
    }
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hub.data));
    } catch (err) {
      console.warn('[ProjectHub] ذخیره‌سازی در مرورگر ممکن نشد.', err);
    }
  }

  function emit(reason) {
    hub._listeners.slice().forEach(fn => {
      try { fn(hub.data, reason); } catch (err) { console.error(err); }
    });
    document.dispatchEvent(new CustomEvent('projecthub:change', { detail: { reason: reason || '' } }));
  }

  // ===== امنیت متن =====
  hub.escapeHtml = function (value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  hub.formatDate = function (value) {
    if (!value) return '—';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    try {
      return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
    } catch (err) {
      return date.toISOString().slice(0, 10);
    }
  };

  // ===== رویدادها =====
  hub.subscribe = function (fn) {
    if (typeof fn === 'function') hub._listeners.push(fn);
    return fn;
  };
  hub.unsubscribe = function (fn) {
    hub._listeners = hub._listeners.filter(listener => listener !== fn);
  };

  // ===== جست‌وجوی ارتباط‌ها =====
  hub.getElevator = function (id) {
    const found = hub.data.elevators.find(item => item.id === id);
    return found ? withElevatorDefaults(found) : null;
  };
  hub.getProject = function (id) {
    const found = hub.data.projects.find(item => item.id === id);
    return found ? withProjectDefaults(found) : null;
  };

  function withProjectDefaults(project) {
    if (!project.usage) project.usage = 'residential';
    if (!project.province) project.province = 'تهران';
    if (project.city === undefined) project.city = '';
    if (!Array.isArray(project.representatives)) project.representatives = [];
    return project;
  }

  hub.saveElevatorData = function (id, mutate, reason) {
    const el = hub.getElevator(id);
    if (!el) return;
    mutate(el);
    el.updatedAt = Date.now();
    persist();
    if (reason) emit(reason);
  };
  hub.getContract = function (id) {
    return hub.data.contracts.find(item => item.id === id) || null;
  };
  hub.projectOfElevator = function (elevatorId) {
    const found = hub.data.projects.find(project => (project.elevatorIds || []).includes(elevatorId));
    return found ? withProjectDefaults(found) : null;
  };
  hub.contractOfProject = function (projectId) {
    return hub.data.contracts.find(contract => (contract.projectIds || []).includes(projectId)) || null;
  };

  hub.summaryForElevator = function (elevator) {
    const lift = (elevator && elevator.specs && elevator.specs.lift) || {};
    const motor = (elevator && elevator.specs && elevator.specs.motor) || {};
    return {
      persons: lift.persons,
      q: lift.q,
      stops: lift.stops,
      vcar: lift.vcar,
      dt: motor.dt
    };
  };

  // ===== آسانسورها =====
  hub.createElevator = function (info) {
    const now = Date.now();
    const specs = clone(defaultSpecs || (typeof AppState !== 'undefined' && AppState.snapshot ? AppState.snapshot() : {}));
    const elevator = {
      id: uid('el'),
      name: (info && info.name) || 'آسانسور بدون نام',
      code: (info && info.code) || '',
      location: (info && info.location) || '',
      note: (info && info.note) || '',
      specs: specs,
      inquiry: defaultInquiry(specs),
      goods: defaultGoods(specs),
      goodsV2: true,
      commitments: defaultCommitments(),
      projectStages: defaultProjectStages(),
      createdAt: now,
      updatedAt: now
    };
    hub.data.elevators.push(elevator);
    persist();
    emit('elevator:create');
    return elevator.id;
  };

  function copyNameFor(sourceName) {
    const base = String(sourceName || 'آسانسور').replace(/\s*\(کپی(?:\s*\d+)?\)\s*$/, '') || 'آسانسور';
    const taken = new Set(hub.data.elevators.map(item => item.name));
    let candidate = base + ' (کپی)';
    let counter = 2;
    while (taken.has(candidate)) {
      candidate = base + ' (کپی ' + counter + ')';
      counter++;
    }
    return candidate;
  }

  // کپی آسانسور: همهٔ تب‌ها (قرارداد نه، پروژه بله) با همان مشخصات؛ آسانسور جدید به همان پروژه اضافه می‌شود.
  hub.copyElevator = function (id) {
    const source = hub.getElevator(id);
    if (!source) return null;
    const now = Date.now();
    const copy = clone(source);
    copy.id = uid('el');
    copy.name = copyNameFor(source.name);
    copy.createdAt = now;
    copy.updatedAt = now;
    (copy.goods || []).forEach(item => { item.id = uid('gd'); });
    (copy.commitments || []).forEach(item => { item.id = uid('cm'); });
    hub.data.elevators.push(copy);
    hub.data.projects.forEach(project => {
      if (!(project.elevatorIds || []).includes(copy.id) && (project.elevatorIds || []).includes(id)) {
        project.elevatorIds.push(copy.id);
        project.updatedAt = now;
      }
    });
    persist();
    emit('elevator:copy');
    return copy.id;
  };

  hub.updateElevatorInfo = function (id, patch) {
    const elevator = hub.getElevator(id);
    if (!elevator) return;
    ['name', 'code', 'location', 'note'].forEach(key => {
      if (patch && patch[key] !== undefined) elevator[key] = patch[key];
    });
    elevator.updatedAt = Date.now();
    persist();
    emit('elevator:info');
  };

  hub.deleteElevator = function (id) {
    hub.data.elevators = hub.data.elevators.filter(item => item.id !== id);
    hub.data.projects.forEach(project => {
      project.elevatorIds = (project.elevatorIds || []).filter(item => item !== id);
    });
    if (hub.activeElevatorId === id) hub.activeElevatorId = null;
    persist();
    emit('elevator:delete');
  };

  // ===== پروژه‌ها =====
  function detachElevators(elevatorIds, exceptProjectId) {
    hub.data.projects.forEach(project => {
      if (project.id === exceptProjectId) return;
      project.elevatorIds = (project.elevatorIds || []).filter(id => !elevatorIds.includes(id));
    });
  }

  hub.createProject = function (info) {
    const now = Date.now();
    const elevatorIds = Array.isArray(info && info.elevatorIds) ? info.elevatorIds.slice() : [];
    detachElevators(elevatorIds, null);
    const project = {
      id: uid('pr'),
      name: (info && info.name) || 'پروژه بدون نام',
      code: (info && info.code) || '',
      client: (info && info.client) || '',
      address: (info && info.address) || '',
      note: (info && info.note) || '',
      usage: (info && info.usage) || 'residential',
      province: (info && info.province) || 'تهران',
      city: (info && info.city) || '',
      representatives: Array.isArray(info && info.representatives) ? info.representatives : [],
      elevatorIds: elevatorIds,
      createdAt: now,
      updatedAt: now
    };
    hub.data.projects.push(project);
    persist();
    emit('project:create');
    return project.id;
  };

  hub.updateProject = function (id, patch) {
    const project = hub.getProject(id);
    if (!project) return;
    ['name', 'code', 'client', 'address', 'note', 'usage', 'province', 'city'].forEach(key => {
      if (patch && patch[key] !== undefined) project[key] = patch[key];
    });
    if (patch && Array.isArray(patch.representatives)) {
      project.representatives = patch.representatives.map(rep => ({
        name: String((rep && rep.name) || '').trim(),
        phone: String((rep && rep.phone) || '').trim(),
        role: String((rep && rep.role) || '').trim()
      })).filter(rep => rep.name || rep.phone);
    }
    if (patch && Array.isArray(patch.elevatorIds)) {
      detachElevators(patch.elevatorIds, project.id);
      project.elevatorIds = patch.elevatorIds.slice();
    }
    project.updatedAt = Date.now();
    persist();
    emit('project:update');
  };

  hub.deleteProject = function (id) {
    hub.data.projects = hub.data.projects.filter(item => item.id !== id);
    hub.data.contracts.forEach(contract => {
      contract.projectIds = (contract.projectIds || []).filter(item => item !== id);
    });
    persist();
    emit('project:delete');
  };

  // ===== قراردادها =====
  function detachProjects(projectIds, exceptContractId) {
    hub.data.contracts.forEach(contract => {
      if (contract.id === exceptContractId) return;
      contract.projectIds = (contract.projectIds || []).filter(id => !projectIds.includes(id));
    });
  }

  hub.createContract = function (info) {
    const now = Date.now();
    const projectIds = Array.isArray(info && info.projectIds) ? info.projectIds.slice() : [];
    detachProjects(projectIds, null);
    const contract = {
      id: uid('ct'),
      title: (info && info.title) || 'قرارداد بدون عنوان',
      number: (info && info.number) || '',
      employer: (info && info.employer) || '',
      employerPhone: (info && info.employerPhone) || '',
      location: (info && info.location) || '',
      startDate: (info && info.startDate) || '',
      endDate: (info && info.endDate) || '',
      duration: (info && info.duration) || '',
      note: (info && info.note) || '',
      projectIds: projectIds,
      createdAt: now,
      updatedAt: now
    };
    hub.data.contracts.push(contract);
    persist();
    emit('contract:create');
    return contract.id;
  };

  hub.updateContract = function (id, patch) {
    const contract = hub.getContract(id);
    if (!contract) return;
    ['title', 'number', 'employer', 'employerPhone', 'location', 'startDate', 'endDate', 'duration', 'note']
      .forEach(key => {
        if (patch && patch[key] !== undefined) contract[key] = patch[key];
      });
    if (patch && Array.isArray(patch.projectIds)) {
      detachProjects(patch.projectIds, contract.id);
      contract.projectIds = patch.projectIds.slice();
    }
    contract.updatedAt = Date.now();
    persist();
    emit('contract:update');
  };

  hub.deleteContract = function (id) {
    hub.data.contracts = hub.data.contracts.filter(item => item.id !== id);
    persist();
    emit('contract:delete');
  };

  // ===== اتصال به AppState =====
  hub.runSilently = function (fn) {
    saveSuppressed++;
    try { return fn(); } catch (err) { console.error(err); return undefined; } finally { saveSuppressed--; }
  };

  hub.runSilentlyAsync = async function (fn) {
    saveSuppressed++;
    try { return await fn(); } finally { saveSuppressed--; }
  };

  hub.saveActiveElevator = function () {
    if (!hub.activeElevatorId) return;
    const elevator = hub.getElevator(hub.activeElevatorId);
    if (!elevator || typeof AppState === 'undefined' || !AppState.snapshot) return;
    elevator.specs = AppState.snapshot();
    elevator.updatedAt = Date.now();
    persist();
    emit('elevator:specs');
  };

  hub.activateElevator = function (id) {
    const elevator = hub.getElevator(id);
    if (!elevator) return null;
    hub.activeElevatorId = id;
    if (typeof AppState !== 'undefined' && AppState.restore) {
      hub.runSilently(() => AppState.restore(elevator.specs || defaultSpecs));
    }
    emit('elevator:activate');
    return elevator;
  };

  hub.openElevator = function (id) {
    const elevator = hub.activateElevator(id);
    if (!elevator) return;
    if (typeof window.loadPage === 'function') window.loadPage('elevator-detail');
  };

  hub.go = function (pageId, autoOpen) {
    if (autoOpen) hub.autoOpen = autoOpen;
    if (typeof window.loadPage === 'function') window.loadPage(pageId);
  };

  // ===== شروع =====
  load();

  if (typeof AppState !== 'undefined') {
    if (AppState.snapshot) {
      defaultSpecs = AppState.snapshot();
    }
    if (AppState.subscribe) {
      AppState.subscribe('*', () => {
        if (saveSuppressed || !hub.activeElevatorId) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(hub.saveActiveElevator, 400);
      });
    }
  }

  window.ProjectHub = hub;
})();
