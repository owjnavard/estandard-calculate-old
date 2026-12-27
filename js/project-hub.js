// ============================================
// ProjectHub — آسانسورها، پروژه‌ها و قراردادها (ذخیره در مرورگر کاربر)
// ============================================
(function () {
  'use strict';

  const STORAGE_KEY = 'owj.projectHub.v1';

  const hub = {
    data: { elevators: [], projects: [], contracts: [], activeProjectId: null, ui: { goodsView: 'card' } },
    activeElevatorId: null,
    activeProjectId: null,
    currentPageId: null,
    // پیش‌نویس محاسبات: تا دکمهٔ ذخیرهٔ پایان محاسبات زده نشود، اطلاعی به پروژه منتقل نمی‌شود.
    // elevatorLinked یعنی ماژول محاسبات از داخل تب مشخصات همان آسانسور باز شده و آسانسور فعال حفظ می‌شود.
    calcDraft: { active: false, ready: true, dirty: false, baseline: null, elevatorLinked: false },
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
    ['geared', 'کششی گیربکس'],
    ['gearless', 'کششی گیرلس'],
    ['hydraulicIndirect', 'هیدرولیک غیر مستقیم (به زودی)', true],
    ['hydraulicDirect', 'هیدرولیک مستقیم (به زودی)', true]
  ];
  const SYSTEM_TYPE_KEYS = ['geared', 'gearless'];
  const LANDING_DOOR_TYPES = [
    ['auto', 'اتوماتیک'],
    ['hinged', 'لولایی'],
    ['combo', 'ترکیبی']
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
    ['doors', 'درب طبقات'],
    ['travelCable', 'تراول کابل'],
    ['counterweight', 'وزنه تعادل'],
    ['buffers', 'ضربه‌گیرهای ته چاه'],
    ['governor', 'گاورنر سرعت'],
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
  // فیلدهای بدون spec فقط اطلاعاتی‌اند و از صفحهٔ «مشخصات فنی» به اینجا منتقل شده‌اند.
  // مشخصات فلکه کشش جزئی از کالای «موتور» است؛ group عنوان زیرگروه را در کارت مشخص می‌کند.
  const GOODS_FIELDS = {
    motor: [
      { key: 'type', label: 'نام سازنده موتور', type: 'text', maxlength: 80, spec: 'motor.type' },
      { key: 'wout', label: 'توان خروجی', type: 'number', min: 0, max: 1000, step: 0.1, spec: 'motor.wout', unit: 'kW' },
      { key: 'csmax', label: 'بار استاتیکی', type: 'number', min: 0, max: 100000, step: 10, spec: 'motor.csmax', unit: 'kg' },
      { key: 'etaG', label: 'راندمان گیربکس', type: 'number', min: 0, max: 100, step: 0.1, spec: 'motor.etaG', unit: '%' },
      { key: 'grooveType', group: 'مشخصات فلکه کشش', label: 'نوع شیار فلکه کشش', type: 'select', options: GROOVE_TYPES, spec: 'motor.grooveType' },
      { key: 'gamma', label: 'زاویه شیار فلکه کشش', type: 'select', options: GAMMA_OPTIONS, spec: 'motor.gamma', numeric: true, unit: '°' },
      { key: 'grooveHardened', label: 'سخت‌کاری شیار', type: 'checkbox', spec: 'motor.grooveHardened' },
      { key: 'beta', label: 'زاویه زیر برش', type: 'select', options: BETA_OPTIONS, spec: 'motor.beta', numeric: true, unit: '°' },
      { key: 'dt', label: 'قطر فلکه کشش موتور', type: 'number', min: 100, max: 2000, step: 10, spec: 'motor.dt', unit: 'mm' },
      { key: 'dr', label: 'قطر سیم بکسل', type: 'select', options: ROPE_DIAMETERS, spec: 'rope.dr', numeric: true, unit: 'mm' },
      { key: 'nt', label: 'تعداد طناب‌های تعلیق', type: 'select', options: ROPE_COUNTS, spec: 'rope.nt', numeric: true },
      { key: 'r', label: 'ضریب طناب‌بندی', type: 'select', options: SUSPENSION_FACTORS, spec: 'rope.r', numeric: true },
      { key: 'speed', label: 'سرعت نامی کابین آسانسور', type: 'select', options: VCAR_OPTIONS.map(v => [String(v), String(v)]), spec: 'lift.vcar', numeric: true, unit: 'متر بر ثانیه' },
      { key: 'motorSerial', group: 'مدارک سیستم محرکه', label: 'شماره سریال موتور', type: 'text', maxlength: 60 },
      { key: 'motorKind', label: 'نوع موتور', type: 'text', maxlength: 60 },
      { key: 'motorBrand', label: 'علامت تجاری موتور', type: 'text', maxlength: 60 },
      { key: 'startsPerHour', label: 'استارت در ساعت', type: 'number', min: 0, max: 1000, step: 1 },
      { key: 'voltage', label: 'ولتاژ نامی', type: 'number', min: 0, max: 10000, step: 1, unit: 'V' },
      { key: 'current', label: 'جریان نامی', type: 'number', min: 0, max: 1000, step: 0.1, unit: 'A' },
      { key: 'rpmFast', label: 'سرعت دور تند', type: 'number', min: 0, max: 5000, step: 1, unit: 'rpm' },
      { key: 'rpmSlow', label: 'سرعت دور کند', type: 'number', min: 0, max: 5000, step: 1, unit: 'rpm' },
      { key: 'gearboxType', label: 'نوع گیربکس', type: 'text', maxlength: 60 },
      { key: 'gearboxMaker', label: 'سازنده گیربکس', type: 'text', maxlength: 60 },
      { key: 'gearboxRatio', label: 'نسبت تبدیل گیربکس', type: 'text', maxlength: 40 },
      { key: 'brakeType', label: 'نوع ترمز', type: 'text', maxlength: 60 },
      { key: 'sheaveMaterial', group: 'مدارک فلکه کشش', label: 'جنس فلکه کشش', type: 'text', maxlength: 40 },
      { key: 'sheaveGrooves', label: 'تعداد شیار فلکه کشش', type: 'number', min: 0, max: 40, step: 1 },
      { key: 'sheaveMaker', label: 'تولیدکننده فلکه کشش', type: 'text', maxlength: 60 },
      { key: 'sheaveBrand', label: 'علامت تجاری فلکه کشش', type: 'text', maxlength: 60 },
      { key: 'sheaveSerial', label: 'شماره سریال فلکه کشش', type: 'text', maxlength: 60 }
    ],
    rope: [
      { key: 'ropeType', label: 'نوع سیم بکسل', type: 'select', options: ROPE_TYPES, spec: 'rope.type' },
      { key: 'ropeCount', label: 'تعداد', type: 'number', min: 0, max: 50, step: 1, readonly: true },
      { key: 'ropeDiameter', label: 'قطر', type: 'number', min: 0, max: 100, step: 0.5, readonly: true, unit: 'mm' },
      { key: 'ropeStructure', group: 'مشخصات سیم بکسل', label: 'بافت', type: 'text', maxlength: 80, readonly: true },
      { key: 'ropeMass', label: 'وزن واحد طول', type: 'number', min: 0, max: 100000, step: 0.1, unit: 'gr/m' },
      { key: 'ropeMaker', group: 'مدارک سیم بکسل', label: 'تولیدکننده', type: 'text', maxlength: 60 }
    ],
    rail: [
      { key: 'railType', label: 'نوع ریل راهنما', type: 'select', options: RAIL_TYPES, spec: 'rail.type' },
      { key: 'railMaker', group: 'سایر مشخصات ریل', label: 'تولیدکننده', type: 'text', maxlength: 60 },
      { key: 'railLube', label: 'نوع روغن‌کاری', type: 'text', maxlength: 60 },
      { key: 'railCabinSize', label: 'اندازه ریل راهنمای کابین', type: 'text', maxlength: 40, unit: 'mm', readonly: true },
      { key: 'railCabinBlade', label: 'ضخامت تیغه ریل کابین', type: 'number', min: 0, max: 100, step: 1, unit: 'mm', readonly: true },
      { key: 'railCwtSize', label: 'اندازه ریل راهنمای وزنه تعادل', type: 'text', maxlength: 40, unit: 'mm' },
      { key: 'railCwtBlade', label: 'ضخامت تیغه ریل وزنه تعادل', type: 'number', min: 0, max: 100, step: 1, unit: 'mm' }
    ],
    safetyGear: [
      { key: 'safetyGearType', label: 'نوع ترمز ایمنی', type: 'select', options: SAFETY_GEAR_TYPES, spec: 'rail.safetyGearType' },
      { key: 'safetyMaker', group: 'مدارک پاراشوت', label: 'نام تولیدکننده', type: 'text', maxlength: 60 },
      { key: 'safetyBrand', label: 'علامت تجاری', type: 'text', maxlength: 60 },
      { key: 'safetyCapacity', label: 'ظرفیت (P+Q)', type: 'number', min: 0, max: 100000, step: 10, unit: 'kg' },
      { key: 'safetySpeed', label: 'سرعت درگیری', type: 'number', min: 0, max: 20, step: 0.05, unit: 'm/s' },
      { key: 'safetySerial', label: 'شماره سریال', type: 'text', maxlength: 60 },
      { key: 'safetyPosition', label: 'موقعیت نصب در کابین', type: 'text', maxlength: 80 }
    ],
    cabin: [
      { key: 'cabinWidth', label: 'عرض کابین', type: 'number', min: 500, max: 5000, step: 10, spec: 'lift.dy', unit: 'mm' },
      { key: 'cabinDepth', label: 'عمق کابین', type: 'number', min: 500, max: 5000, step: 10, spec: 'lift.dx', unit: 'mm' },
      { key: 'persons', label: 'ظرفیت تعداد مسافر', type: 'number', min: 1, max: 50, step: 1, spec: 'lift.persons', unit: 'نفر' },
      { key: 'q', label: 'ظرفیت بار نامی', type: 'number', min: 75, max: 10000, step: 5, spec: 'lift.q', unit: 'kg' },
      { key: 'p', label: 'جرم کابین خالی و اجزای متصل به آن', type: 'number', min: 0, max: 10000, step: 10, spec: 'lift.p', unit: 'kg' },
      { key: 'guideShoeType', label: 'نوع کفشک‌های راهنما', type: 'select', options: GUIDE_SHOE_TYPES, spec: 'lift.guideShoeType' },
      { key: 'h', label: 'فاصله عمودی بین کفشک‌های بالا و پایین کابین', type: 'number', min: 0, max: 5000, step: 10, spec: 'rail.h', unit: 'mm' },
      { key: 'karaSling', label: 'سیستم کاراسلینگ دار (ریل معکوس)', type: 'checkbox', spec: 'lift.karaSling' },
      { key: 'cwtSafetyGear', label: 'کادر وزنه پاراشوت دار (چاه معلق)', type: 'checkbox', spec: 'lift.cwtSafetyGear' },
      { key: 'cabinHeight', group: 'مشخصات کابین (اتاقک)', label: 'ارتفاع کابین', type: 'number', min: 0, max: 6000, step: 10, unit: 'mm' },
      { key: 'cabinDoorType', label: 'نوع درب کابین', type: 'text', maxlength: 40, readonly: true },
      { key: 'cabinDoorWidth', label: 'پهنای مفید درب کابین', type: 'number', min: 0, max: 4000, step: 10, unit: 'mm', readonly: true },
      { key: 'cabinDoorHeight', label: 'ارتفاع مفید درب کابین', type: 'number', min: 0, max: 4000, step: 10, unit: 'mm' },
      { key: 'shoeCabMaker', group: 'کفشک‌های راهنمای کابین', label: 'سازنده', type: 'text', maxlength: 60 },
      { key: 'shoeCabBody', label: 'جنس کفشک', type: 'text', maxlength: 40 },
      { key: 'shoeCabLining', label: 'جنس لنت', type: 'text', maxlength: 40 },
      { key: 'shoeCabLiningLen', label: 'طول لنت', type: 'number', min: 0, max: 500, step: 1, unit: 'mm' },
      { key: 'shoeCwtType', group: 'کفشک‌های راهنمای وزنه تعادل', label: 'نوع', type: 'text', maxlength: 60 },
      { key: 'shoeCwtMaker', label: 'سازنده', type: 'text', maxlength: 60 },
      { key: 'shoeCwtBody', label: 'جنس کفشک', type: 'text', maxlength: 40 },
      { key: 'shoeCwtLining', label: 'جنس لنت', type: 'text', maxlength: 40 },
      { key: 'shoeCwtLiningLen', label: 'طول لنت', type: 'number', min: 0, max: 500, step: 1, unit: 'mm' }
    ],
    travelCable: [
      { key: 'ntc', label: 'تعداد کابل متحرک (تراول کابین)', type: 'select', options: numberPairs([1, 2, 3]), spec: 'rope.ntc', numeric: true },
      { key: 'mt', label: 'جرم واحد طول کابل متحرک', type: 'number', min: 0, max: 20, step: 0.01, spec: 'rope.mt', unit: 'kg/m' },
      { key: 'cableMaker', group: 'مدارک تراول کابل', label: 'تولیدکننده', type: 'text', maxlength: 60 },
      { key: 'cableType', label: 'نوع', type: 'text', maxlength: 60 },
      { key: 'cableStrands', label: 'تعداد رشته‌ها', type: 'number', min: 0, max: 200, step: 1 },
      { key: 'cableStrandSize', label: 'اندازه رشته‌ها', type: 'text', maxlength: 40 }
    ],
    controller: [
      { key: 'controllerSystem', label: 'نوع سیستم', type: 'select', options: SYSTEM_TYPES.filter(pair => !pair[2]).map(pair => [pair[0], pair[1]]), spec: 'lift.systemType' },
      { key: 'controllerType', label: 'نوع تابلو فرمان', type: 'text', maxlength: 60 },
      { key: 'controllerSerial', label: 'شماره سریال تابلو', type: 'text', maxlength: 60 },
      { key: 'controllerBrand', label: 'علامت تجاری', type: 'text', maxlength: 60 },
      { key: 'controllerMaker', label: 'تولیدکننده', type: 'text', maxlength: 60 }
    ],
    doors: [
      { key: 'landingDoorType', label: 'نوع درب طبقات', type: 'select', options: LANDING_DOOR_TYPES, spec: 'lift.landingDoor' },
      { key: 'landingDoorWidth', label: 'پهنای درب طبقات', type: 'number', min: 0, max: 5000, step: 10, unit: 'mm' },
      { key: 'landingDoorHeight', label: 'ارتفاع مفید درب طبقات', type: 'number', min: 0, max: 4000, step: 10, unit: 'mm' },
      { key: 'landingDoorLock', label: 'قفل مکانیکی درب', type: 'text', maxlength: 60 }
    ],
    counterweight: [
      { key: 'qBalance', label: 'ضریب تعادل وزنه (بالانس)', type: 'number', min: 40, max: 55, step: 0.5, spec: 'rail.qBalance', unit: '%' },
      { key: 'cwtFrameSize', label: 'ابعاد قاب (ارتفاع×طول)', type: 'text', maxlength: 60, unit: 'mm' },
      { key: 'cwtChannel', label: 'اندازه ناودانی', type: 'text', maxlength: 60 },
      { key: 'cwtBlocks', label: 'تعداد وزنه', type: 'number', min: 0, max: 500, step: 1 },
      { key: 'cwtBlockSize', label: 'ابعاد وزنه', type: 'text', maxlength: 60, unit: 'mm' },
      { key: 'cwtBlockWeight', label: 'وزن هر عدد', type: 'number', min: 0, max: 500, step: 0.1, unit: 'kg' },
      { key: 'cwtFrameWeight', label: 'وزن قاب وزنه', type: 'number', min: 0, max: 5000, step: 1, unit: 'kg' },
      { key: 'cwtTotalWeight', label: 'وزن کل', type: 'number', min: 0, max: 50000, step: 1, unit: 'kg' }
    ],
    buffers: [
      { key: 'bufCarMaker', label: 'نام تولیدکننده ضربه‌گیر کابین', type: 'text', maxlength: 60 },
      { key: 'bufCarType', label: 'نوع ضربه‌گیر کابین', type: 'text', maxlength: 60 },
      { key: 'bufCarCount', label: 'تعداد ضربه‌گیر کابین', type: 'number', min: 0, max: 20, step: 1 },
      { key: 'bufCarCapacity', label: 'ظرفیت ضربه‌گیر کابین', type: 'number', min: 0, max: 50000, step: 10, unit: 'kg' },
      { key: 'bufCarSerial', label: 'شماره سریال ضربه‌گیر کابین', type: 'text', maxlength: 60 },
      { key: 'bufCwtMaker', group: 'ضربه‌گیر وزنه تعادل', label: 'نام تولیدکننده', type: 'text', maxlength: 60 },
      { key: 'bufCwtType', label: 'نوع', type: 'text', maxlength: 60 },
      { key: 'bufCwtCount', label: 'تعداد', type: 'number', min: 0, max: 20, step: 1 },
      { key: 'bufCwtCapacity', label: 'ظرفیت', type: 'number', min: 0, max: 50000, step: 10, unit: 'kg' },
      { key: 'bufCwtSerial', label: 'شماره سریال', type: 'text', maxlength: 60 }
    ],
    governor: [
      { key: 'govMaker', label: 'نام تولیدکننده', type: 'text', maxlength: 60 },
      { key: 'govBrand', label: 'علامت تجاری', type: 'text', maxlength: 60 },
      { key: 'govSerial', label: 'شماره سریال', type: 'text', maxlength: 60 },
      { key: 'govSpeed', label: 'سرعت عملکرد مکانیکی', type: 'number', min: 0, max: 20, step: 0.05, unit: 'm/s' }
    ],
    // فقط برای سازگاری با دادهٔ قدیمی؛ در نسخهٔ جدید مشخصات فلکه کشش داخل کالای «موتور» ادغام شده است.
    tractionSheave: []
  };
  // قاعدهٔ ظرفیت کابین: ظرفیت بار نامی حداقل ۷۵ برابر ظرفیت تعداد مسافر است و تغییر هر فیلد، فیلد دیگر را هم‌گام می‌کند.
  const CAPACITY_MIN_PER_PERSON = 75;
  const CAPACITY_MAX_PERSONS = 50;
  const CAPACITY_MAX_LOAD = 10000;

  function capacityNumber(value) {
    if (value === '' || value === null || value === undefined) return NaN;
    return Number(value);
  }

  function clampCapacityPersons(value, fallback) {
    const n = capacityNumber(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(1, Math.min(CAPACITY_MAX_PERSONS, Math.round(n)));
  }

  // حداقل بار نامی را برقرار می‌کند بدون اینکه بار بزرگ‌تر از حداقل را کم کند.
  function normalizeCabinCapacity(attrs) {
    const target = attrs && typeof attrs === 'object' ? attrs : {};
    const persons = clampCapacityPersons(target.persons, 1);
    const minLoad = persons * CAPACITY_MIN_PER_PERSON;
    const storedLoad = capacityNumber(target.q);
    const load = Number.isFinite(storedLoad)
      ? Math.max(minLoad, Math.min(CAPACITY_MAX_LOAD, Math.round(storedLoad)))
      : minLoad;
    target.persons = persons;
    target.q = load;
    return target;
  }

  // changedKey='persons': بار نامی = ۷۵ × مسافر | changedKey='q': مسافر = floor(بار نامی ÷ ۷۵)
  function syncCabinCapacity(attrs, changedKey) {
    const target = attrs && typeof attrs === 'object' ? attrs : {};
    const personsBefore = clampCapacityPersons(target.persons, 1);
    if (changedKey === 'q') {
      const storedLoad = capacityNumber(target.q);
      const load = Number.isFinite(storedLoad)
        ? Math.max(CAPACITY_MIN_PER_PERSON, Math.min(CAPACITY_MAX_LOAD, Math.round(storedLoad)))
        : personsBefore * CAPACITY_MIN_PER_PERSON;
      const persons = Math.max(1, Math.min(CAPACITY_MAX_PERSONS, Math.floor(load / CAPACITY_MIN_PER_PERSON)));
      target.persons = persons;
      target.q = load;
      return { persons: persons, q: load, personsBefore: personsBefore, personsChanged: persons !== personsBefore };
    }
    const load = Math.min(CAPACITY_MAX_LOAD, personsBefore * CAPACITY_MIN_PER_PERSON);
    target.persons = personsBefore;
    target.q = load;
    return { persons: personsBefore, q: load, personsBefore: personsBefore, personsChanged: false };
  }
  const GOODS_SPEC_ITEMS = [
    { category: 'motor', title: 'موتور و فلکه کشش' },
    { category: 'rope', title: 'سیم بکسل' },
    { category: 'safetyGear', title: 'پاراشوت' },
    { category: 'rail', title: 'ریل راهنما' },
    { category: 'cabin', title: 'کابین آسانسور' },
    { category: 'travelCable', title: 'تراول کابل' },
    { category: 'controller', title: 'تابلو فرمان' },
    { category: 'doors', title: 'درب طبقات' },
    { category: 'counterweight', title: 'وزنه تعادل' },
    { category: 'buffers', title: 'ضربه‌گیرهای ته چاه' },
    { category: 'governor', title: 'گاورنر سرعت' }
  ];
  const REQUIRED_GOODS_CATEGORIES = GOODS_SPEC_ITEMS.map(item => item.category);
  const GOODS_SEED_TITLE_RENAMES = { motor: 'موتور آسانسور' };
  // همهٔ ابعاد تب «مشخصات آسانسور» میلی‌متر است (جز کورس حرکت که متر است) و بدون تبدیل به AppState می‌رود.
  // نسخهٔ ۲ سانتی‌متر بود؛ نسخهٔ ۳ میلی‌متر است و داده‌های قدیمی خودکار ×۱۰ می‌شوند.
  const INQUIRY_UNIT_VERSION = 3;
  const PULLEY_DEFAULTS = {
    npr: 0,
    list: [
      { location: 'فلکه فاصله انداز سمت کابین (ثابت)', material: 'چدنی', diameter: 320, count: 0 },
      { location: 'فلکه فاصله انداز سمت وزنه تعادل (ثابت)', material: 'چدنی', diameter: 320, count: 0 },
      { location: 'فلکه هرزگرد متصل به کابین (متحرک)', material: 'چدنی', diameter: 320, count: 0 },
      { location: 'فلکه هرزگرد روی وزنه تعادل (متحرک)', material: 'چدنی', diameter: 320, count: 0 }
    ]
  };
  const PULLEY_MATERIALS = ['پلیمری', 'چدنی'];
  const PULLEY_DIAMETERS = [240, 320, 330, 400, 410, 440, 480, 520, 540, 560, 580, 600];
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
    { active: true, position: DOOR_POSITIONS[0], type: 'telescopic2', width: 900, dd: 60 },
    { active: false, position: DOOR_POSITIONS[1], type: 'telescopic2', width: 900, dd: 60 },
    { active: false, position: DOOR_POSITIONS[2], type: 'telescopic2', width: 900, dd: 60 },
    { active: false, position: DOOR_POSITIONS[3], type: 'telescopic2', width: 900, dd: 60 }
  ];
  // جهت بازشو در جدول توقف‌ها ↔ درب کابین متناظر آن
  const DOOR_DIRECTION_INDEX = { front: 0, right: 1, rear: 2, left: 3 };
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
        rows.push({ index: 0, label: '', height: 1400, front: false, rear: false, right: false, left: false });
      } else {
        rows.push({ index: index, label: String(index), height: index === stops ? 3700 : 3200, front: true, rear: false, right: false, left: false });
      }
    }
    return rows;
  }

  const DEFAULT_SPECS = {
    lift: { type: 'مسافری', dx: 1350, dy: 1400, vcar: '1.6', persons: 10, q: 750, stops: 10, height: 28.8, p: 800, guideShoeType: 'لغزشی با روغن', oh: 3700, pitDepth: 1400, karaSling: false, cwtSafetyGear: false },
    motor: { type: 'Wittur/SG8', wout: 11, csmax: 5000, gamma: 25, grooveType: 'U', grooveHardened: false, beta: 97, dt: 400, etaG: 100, alphaManual: false },
    rail: { type: 'T89/A-B', safetyGearType: 'تدریجی', l: 1800, h: 3200, qBalance: 42 },
    rope: { type: 'G-Wolf F819 W-FE', dr: 10, nt: 4, r: 2, ntc: 1, mt: 0.45, alpha: 159 }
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
    if (category === 'cabin') normalizeCabinCapacity(attrs);
    return attrs;
  }

  // همهٔ ابعاد AppState میلی‌متر است و تب «مشخصات آسانسور» هم میلی‌متر نمایش می‌دهد؛ تبدیلی لازم نیست.
  const mm = value => Math.round(Number(value) || 0);

  function pulleysToInquiry(pulleys, fromCm) {
    const src = pulleys && typeof pulleys === 'object' ? pulleys : {};
    const list = Array.isArray(src.list) ? src.list : [];
    return normalizeInquiryPulleys({
      npr: src.npr,
      list: list.map(row => ({
        material: row.material,
        diameter: row.diameter,
        count: row.count
      }))
    }, fromCm);
  }

  function doorsToInquiry(doors, fromCm) {
    if (!Array.isArray(doors) || !doors.length) return normalizeInquiryDoors(DOOR_DEFAULTS);
    return normalizeInquiryDoors(doors.map(row => ({
      active: row.active,
      type: row.type,
      width: row.width,
      dd: row.dd
    })), fromCm);
  }

  function defaultInquiry(specs) {
    const src = specs || DEFAULT_SPECS;
    const lift = src.lift || DEFAULT_SPECS.lift;
    const rail = src.rail || DEFAULT_SPECS.rail;
    const fallbackSpeed = Number(lift.vcar);
    const rope = src.rope || DEFAULT_SPECS.rope;
    const suspensionFactor = Number(rope.r);
    const persons = Math.max(1, Number(lift.persons) || DEFAULT_SPECS.lift.persons);
    const liftQ = Number(lift.q);
    const stops = Math.max(2, Math.min(50, Math.round(Number(lift.stops) || 6)));
    const inquiry = {
      liftType: LIFT_TYPES.some(([key]) => key === lift.type) ? lift.type : DEFAULT_SPECS.lift.type,
      width: 1500,
      depth: 1500,
      stops: stops,
      cabinDepth: mm(Number(lift.dx) || DEFAULT_SPECS.lift.dx),
      cabinWidth: mm(Number(lift.dy) || DEFAULT_SPECS.lift.dy),
      typeMode: 'custom',
      persons: persons,
      q: Number.isFinite(liftQ) && liftQ >= persons * 75 ? liftQ : persons * 75,
      speed: VCAR_OPTIONS.includes(fallbackSpeed) ? fallbackSpeed : Number(DEFAULT_SPECS.lift.vcar),
      systemType: 'geared',
      landingDoor: 'auto',
      suspension: [1, 2, 4, 8].includes(suspensionFactor) ? suspensionFactor : 2,
      bracketSpacing: mm(Number(rail.l) || DEFAULT_SPECS.rail.l),
      machineRoom: true,
      rows: buildInquiryRows(stops),
      pulleys: pulleysToInquiry(src.pulleys),
      doors: doorsToInquiry(src.doors),
      unitVersion: INQUIRY_UNIT_VERSION
    };
    syncInquiryDoors(inquiry);
    return inquiry;
  }

  function defaultGoods(specs) {
    return GOODS_SPEC_ITEMS.map(seed => ({
      id: uid('gd'),
      category: seed.category,
      title: seed.title,
      brand: '',
      qty: 1,
      note: '',
      locked: true,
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

  const nearestPulleyDiameter = value => PULLEY_DIAMETERS.reduce(
    (best, option) => (Math.abs(option - value) < Math.abs(best - value) ? option : best),
    PULLEY_DIAMETERS[0]
  );

  function normalizeInquiryPulleys(pulleys, fromCm) {
    const src = pulleys && typeof pulleys === 'object' ? pulleys : {};
    const list = Array.isArray(src.list) ? src.list : [];
    return {
      npr: Math.max(0, Math.min(6, Math.round(Number(src.npr) || 0))),
      list: PULLEY_DEFAULTS.list.map((fallback, idx) => {
        const row = list[idx] || {};
        let diameter = Number(row.diameter);
        if (Number.isFinite(diameter) && diameter > 0) {
          if (fromCm || diameter < 100) diameter = Math.round(diameter * 10);
          if (!PULLEY_DIAMETERS.includes(diameter)) diameter = nearestPulleyDiameter(diameter);
        } else {
          diameter = fallback.diameter;
        }
        const count = Number(row.count);
        return {
          location: fallback.location,
          material: PULLEY_MATERIALS.includes(row.material) ? row.material : fallback.material,
          diameter: diameter,
          count: PULLEY_COUNTS.includes(count) ? count : fallback.count
        };
      })
    };
  }

  function normalizeInquiryDoors(doors, fromCm) {
    const list = Array.isArray(doors) ? doors : [];
    let activeCount = 0;
    return DOOR_DEFAULTS.map((fallback, idx) => {
      const row = list[idx] || {};
      const typeKey = DOOR_TYPES.some(([key]) => key === row.type) ? row.type : fallback.type;
      let width = Number(row.width);
      let dd = Number(row.dd);
      if (Number.isFinite(width) && width > 0) {
        if (fromCm || width < 400) width = Math.round(width * 10);
      } else {
        width = fallback.width;
      }
      if (row.dd === '' || row.dd === undefined || row.dd === null || !Number.isFinite(dd)) {
        dd = fallback.dd;
      } else if (fromCm || (dd > 0 && dd < 25)) {
        dd = Math.round(dd * 10);
      }
      const active = (idx < list.length ? Boolean(row.active) : fallback.active) && activeCount < 3;
      if (active) activeCount++;
      return {
        active: active,
        position: fallback.position,
        type: typeKey,
        width: width,
        dd: dd
      };
    });
  }

  // درهای کابین از روی جهت‌های بازشوی جدول توقف‌ها تیک می‌خورند:
  // بازشو جلو → در اول، بازشو راست → در دوم، بازشو روبرو → در سوم، بازشو چپ → در چهارم؛ حداکثر سه درب فعال.
  function syncInquiryDoors(inquiry) {
    if (!inquiry) return false;
    const used = { front: false, right: false, rear: false, left: false };
    (inquiry.rows || []).forEach(row => {
      if (!row || row.index === 0) return;
      Object.keys(used).forEach(key => { if (row[key]) used[key] = true; });
    });
    const doors = normalizeInquiryDoors(inquiry.doors);
    let activeCount = 0;
    let changed = false;
    const next = doors.map((door, idx) => {
      const direction = Object.keys(DOOR_DIRECTION_INDEX).find(key => DOOR_DIRECTION_INDEX[key] === idx);
      const active = Boolean(used[direction]) && activeCount < 3;
      if (active) activeCount++;
      if (active !== door.active) changed = true;
      return Object.assign({}, door, { active: active });
    });
    inquiry.doors = next;
    return changed;
  }

  // داده‌های قدیمی: «تعداد دستگاه مشابه» و «ظرفیت انتخابی» حذف شده‌اند؛ کاربری، ابعاد کابین، سرعت نامی و تعداد مسافر
  // و همچنین مشخصات فلکه‌ها و درهای کابین از محاسبات استاندارد خوانده می‌شوند و بازشوی جلو برای همهٔ توقف‌ها پیش‌فرض است.
  // نسخهٔ ۳ همهٔ ابعاد را میلی‌متر ذخیره می‌کند؛ داده‌های نسخهٔ ۲ سانتی‌متری بودند و اینجا ×۱۰ می‌شوند.
  function migrateInquiry(inquiry, specs) {
    const src = specs || {};
    const lift = src.lift || {};
    delete inquiry.units;
    delete inquiry.capacityMode;
    const fromCm = Number(inquiry.unitVersion) === 2;
    const toMm = (value, fallback) => {
      const n = Number(value);
      if (!Number.isFinite(n) || n <= 0) return fallback;
      return fromCm ? Math.round(n * 10) : Math.round(n);
    };
    if (!LIFT_TYPES.some(([key]) => key === inquiry.liftType)) {
      inquiry.liftType = LIFT_TYPES.some(([key]) => key === lift.type) ? lift.type : 'مسافری';
    }
    const legacySystems = { traction: 'geared', mrl: 'gearless', hydraulic: 'geared' };
    if (legacySystems[inquiry.systemType]) inquiry.systemType = legacySystems[inquiry.systemType];
    if (!SYSTEM_TYPE_KEYS.includes(inquiry.systemType)) inquiry.systemType = 'geared';
    const legacyDoors = { 'semi-auto': 'auto', manual: 'hinged' };
    if (legacyDoors[inquiry.landingDoor]) inquiry.landingDoor = legacyDoors[inquiry.landingDoor];
    if (!LANDING_DOOR_TYPES.some(([key]) => key === inquiry.landingDoor)) inquiry.landingDoor = 'auto';
    if (inquiry.typeMode !== 'package' && inquiry.typeMode !== 'custom') inquiry.typeMode = 'custom';
    if (typeof inquiry.machineRoom !== 'boolean') inquiry.machineRoom = true;

    inquiry.width = toMm(inquiry.width, 1500);
    inquiry.depth = toMm(inquiry.depth, 1500);
    inquiry.cabinDepth = toMm(inquiry.cabinDepth, mm(Number(lift.dx) || DEFAULT_SPECS.lift.dx));
    inquiry.cabinWidth = toMm(inquiry.cabinWidth, mm(Number(lift.dy) || DEFAULT_SPECS.lift.dy));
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
    inquiry.bracketSpacing = toMm(inquiry.bracketSpacing, mm(Number((src.rail || {}).l) || DEFAULT_SPECS.rail.l));

    const doorsFromSpecs = !Array.isArray(inquiry.doors);
    inquiry.doors = doorsToInquiry(inquiry.doors || src.doors, fromCm);
    const pulleysFromSpecs = !inquiry.pulleys || !Array.isArray(inquiry.pulleys.list);
    inquiry.pulleys = pulleysToInquiry(inquiry.pulleys || src.pulleys, fromCm);
    inquiry.unitVersion = INQUIRY_UNIT_VERSION;

    if (!Array.isArray(inquiry.rows)) {
      inquiry.rows = buildInquiryRows(Math.max(2, Math.min(50, Math.round(Number(inquiry.stops) || 6))));
      syncInquiryDoors(inquiry);
      return;
    }
    if (fromCm) {
      inquiry.rows.forEach(row => {
        const height = Number(row.height);
        if (Number.isFinite(height) && height > 0) row.height = Math.round(height * 10);
      });
    }
    const floors = inquiry.rows.filter(row => row.index > 0);
    const legacyDefaultRows = floors.length > 0 && floors.every(row =>
      !!row.front === (row.index === 1) && !row.rear && !row.right && !row.left);
    if (legacyDefaultRows) floors.forEach(row => { row.front = true; });
    if (fromCm) syncInquiryDoors(inquiry);
  }

  function migrateGoods(elevator) {
    const specs = elevator.specs || DEFAULT_SPECS;
    const inquiry = elevator.inquiry || {};
    const lift = specs.lift || {};
    const validKeys = GOODS_CATEGORIES.map(pair => pair[0]);
    let goods = (Array.isArray(elevator.goods) ? elevator.goods : []).filter(item => item && typeof item === 'object');

    // دادهٔ قدیمی: مشخصات فلکه کشش کالای جداگانه بود؛ اکنون داخل کالای «موتور» ادغام می‌شود.
    const sheaveItems = goods.filter(item => item.category === 'tractionSheave');
    if (sheaveItems.length) {
      let motorItem = goods.find(item => item.category === 'motor');
      if (!motorItem) {
        motorItem = { id: uid('gd'), category: 'motor', title: 'موتور و فلکه کشش', brand: '', qty: 1, note: '', attrs: {} };
        goods.unshift(motorItem);
      }
      motorItem.attrs = motorItem.attrs || {};
      sheaveItems.forEach(sheave => {
        Object.keys(sheave.attrs || {}).forEach(key => {
          if (motorItem.attrs[key] === undefined || motorItem.attrs[key] === '') motorItem.attrs[key] = sheave.attrs[key];
        });
      });
      goods = goods.filter(item => item.category !== 'tractionSheave');
    }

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
      if (item.category === 'cabin') {
        if (item.attrs.karaSling === undefined) item.attrs.karaSling = Boolean(inquiry.karaSling !== undefined ? inquiry.karaSling : lift.karaSling);
        if (item.attrs.cwtSafetyGear === undefined) item.attrs.cwtSafetyGear = Boolean(inquiry.cwtSafetyGear !== undefined ? inquiry.cwtSafetyGear : lift.cwtSafetyGear);
        normalizeCabinCapacity(item.attrs);
      }
      if (item.title === undefined || item.title === null) item.title = '';
      if (item.brand === undefined || item.brand === null) item.brand = '';
      if (item.note === undefined || item.note === null) item.note = '';
      item.qty = Math.max(1, Number(item.qty) || 1);
    });

    // کالاهای دارای فیلد محاسبهٔ استاندارد همیشه باید موجود و غیرقابل حذف باشند.
    GOODS_SPEC_ITEMS.forEach(seed => {
      let item = goods.find(good => good.category === seed.category && good.locked);
      if (!item) item = goods.find(good => good.category === seed.category);
      if (!item) {
        item = {
          id: uid('gd'),
          category: seed.category,
          title: seed.title,
          brand: '',
          qty: 1,
          note: '',
          attrs: defaultGoodsAttrs(seed.category, specs)
        };
        if (seed.category === 'cabin') {
          if (item.attrs.karaSling === undefined) item.attrs.karaSling = Boolean(inquiry.karaSling !== undefined ? inquiry.karaSling : lift.karaSling);
          if (item.attrs.cwtSafetyGear === undefined) item.attrs.cwtSafetyGear = Boolean(inquiry.cwtSafetyGear !== undefined ? inquiry.cwtSafetyGear : lift.cwtSafetyGear);
        }
        goods.push(item);
      }
      item.locked = true;
      const oldTitle = GOODS_SEED_TITLE_RENAMES[seed.category];
      if (!item.title || (oldTitle && item.title === oldTitle)) item.title = seed.title;
    });

    elevator.goods = goods;
    elevator.goodsV2 = true;
    elevator.goodsSeedVersion = 3;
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
    GOODS_SPEC_ITEMS: GOODS_SPEC_ITEMS,
    REQUIRED_GOODS_CATEGORIES: REQUIRED_GOODS_CATEGORIES,
    SYSTEM_TYPE_KEYS: SYSTEM_TYPE_KEYS,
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
  // گزینه‌ها با پرچم true در خانهٔ سوم غیرفعال (به‌زودی) نمایش داده می‌شوند.
  hub.optionsHtml = function (pairs, value) {
    return (pairs || []).map(pair => {
      const selected = String(pair[0]) === String(value) ? ' selected' : '';
      const disabled = pair[2] === true ? ' disabled' : '';
      return `<option value="${hub.escapeHtml(pair[0])}"${selected}${disabled}>${hub.escapeHtml(pair[1])}</option>`;
    }).join('');
  };
  hub.buildInquiryRows = buildInquiryRows;
  hub.defaultInquiry = defaultInquiry;
  hub.defaultGoodsAttrs = defaultGoodsAttrs;
  hub.syncInquiryDoors = syncInquiryDoors;
  hub.normalizeCabinCapacity = normalizeCabinCapacity;
  hub.syncCabinCapacity = syncCabinCapacity;

  function normalize(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const list = value => (Array.isArray(value) ? value : []);
    return {
      elevators: list(data.elevators),
      projects: list(data.projects),
      contracts: list(data.contracts),
      activeProjectId: typeof data.activeProjectId === 'string' ? data.activeProjectId : null,
      ui: { goodsView: data.ui && data.ui.goodsView === 'list' ? 'list' : 'card' }
    };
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

  hub.getGoodsView = function () {
    return hub.data.ui && hub.data.ui.goodsView === 'list' ? 'list' : 'card';
  };

  hub.setGoodsView = function (view) {
    hub.data.ui = hub.data.ui || {};
    hub.data.ui.goodsView = view === 'list' ? 'list' : 'card';
    persist();
  };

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
  function setElevatorProject(elevatorId, projectId) {
    hub.data.projects.forEach(project => {
      if (project.id === projectId) {
        if (!(project.elevatorIds || []).includes(elevatorId)) {
          project.elevatorIds = (project.elevatorIds || []).concat(elevatorId);
          project.updatedAt = Date.now();
        }
      } else if (Array.isArray(project.elevatorIds)) {
        project.elevatorIds = project.elevatorIds.filter(id => id !== elevatorId);
      }
    });
  }

  hub.assignElevatorToProject = function (id, projectId) {
    if (!hub.getElevator(id)) return;
    setElevatorProject(id, projectId || null);
    persist();
    emit('elevator:project');
  };

  // اتصال یک پروژه به قرارداد (هر پروژه فقط عضو یک قرارداد است)؛ contractId خالی یعنی بدون قرارداد.
  hub.setProjectContract = function (projectId, contractId) {
    if (!hub.getProject(projectId)) return;
    detachProjects([projectId], contractId || null);
    if (contractId) {
      const contract = hub.getContract(contractId);
      if (contract) {
        contract.projectIds = (contract.projectIds || []).filter(id => id !== projectId).concat(projectId);
        contract.updatedAt = Date.now();
      }
    }
    persist();
    emit('contract:update');
  };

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
      goodsSeedVersion: 3,
      commitments: defaultCommitments(),
      projectStages: defaultProjectStages(),
      createdAt: now,
      updatedAt: now
    };
    hub.data.elevators.push(elevator);
    if (info && info.projectId) setElevatorProject(elevator.id, info.projectId);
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
  hub.copyNameFor = copyNameFor;

  // کپی آسانسور: همهٔ تب‌ها و مشخصات با همان مقادیر کپی می‌شود؛ در صورت ارسال info
  // (نام، کد، موقعیت، توضیحات و پروژهٔ مقصد) مقادیر فرم اطلاعات آسانسور روی نسخه اعمال می‌شود.
  hub.copyElevator = function (id, info) {
    const source = hub.getElevator(id);
    if (!source) return null;
    const now = Date.now();
    const copy = clone(source);
    copy.id = uid('el');
    copy.name = (info && String(info.name || '').trim()) || copyNameFor(source.name);
    ['code', 'location', 'note'].forEach(key => {
      if (info && info[key] !== undefined) copy[key] = info[key];
    });
    copy.createdAt = now;
    copy.updatedAt = now;
    (copy.goods || []).forEach(item => { item.id = uid('gd'); });
    (copy.commitments || []).forEach(item => { item.id = uid('cm'); });
    hub.data.elevators.push(copy);
    if (info && info.projectId !== undefined) {
      setElevatorProject(copy.id, info.projectId || null);
    } else {
      hub.data.projects.forEach(project => {
        if (!(project.elevatorIds || []).includes(copy.id) && (project.elevatorIds || []).includes(id)) {
          project.elevatorIds.push(copy.id);
          project.updatedAt = now;
        }
      });
    }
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
    if (patch && patch.projectId !== undefined) setElevatorProject(id, patch.projectId || null);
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

  hub.setActiveProject = function (projectId) {
    const next = projectId || null;
    if (hub.activeProjectId === next) return;
    hub.activeProjectId = next;
    hub.data.activeProjectId = next;
    persist();
    emit('project:activate');
  };

  hub.activateElevator = function (id) {
    const elevator = hub.getElevator(id);
    if (!elevator) return null;
    hub.activeElevatorId = id;
    const project = hub.projectOfElevator(id);
    hub.setActiveProject(project ? project.id : null);
    if (typeof AppState !== 'undefined' && AppState.restore) {
      hub.runSilently(() => AppState.restore(elevator.specs || defaultSpecs));
    }
    hub.calcDraft.dirty = false;
    hub.calcDraft.elevatorLinked = false;
    hub.syncCalcBaseline();
    emit('elevator:activate');
    return elevator;
  };

  // آسانسور فعال فقط تا وقتی داخل صفحهٔ همان آسانسور یا ماژول محاسباتِ متصل به آن هستیم فعال می‌ماند.
  hub.deactivateElevator = function () {
    hub.calcDraft.elevatorLinked = false;
    if (!hub.activeElevatorId) return;
    hub.activeElevatorId = null;
    hub.calcDraft.active = false;
    emit('elevator:deactivate');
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

  // ===== پیش‌نویس محاسبات =====
  // تا دکمهٔ ذخیرهٔ پایان محاسبات زده نشود، تغییرات در AppState فقط «پیش‌نویس» است و
  // به آسانسور یا پروژه منتقل نمی‌شود؛ کاربر با هشدار بالای صفحه از این وضعیت باخبر می‌شود.
  const CALC_PAGES = ['project', 'tech-specs', 'calc', 'capacity', 'doors', 'rail', 'rope', 'rope-angle', 'forces', 'motor', 'final-report', 'neq-table', 'pulley-table', 'rope-table', 'rail-table', 'omega-table'];

  hub.isCalcContext = function () {
    return hub.calcDraft.active || CALC_PAGES.indexOf(hub.currentPageId || '') >= 0;
  };

  hub.isCalcPage = function (pageId) {
    return CALC_PAGES.indexOf(pageId || '') >= 0;
  };

  // ورود به ماژول محاسبات از داخل تب مشخصات آسانسور: آسانسور فعال حفظ می‌شود تا ذخیره روی همان آسانسور سینک شود.
  hub.linkCalcToElevator = function () {
    if (!hub.activeElevatorId || !hub.getElevator(hub.activeElevatorId)) return false;
    hub.calcDraft.elevatorLinked = true;
    hub.calcDraft.active = true;
    hub.syncCalcBaseline();
    return true;
  };

  // ===== لینک کوتاه محاسبه از مشخصات کالای تب «مشخصات آسانسور» =====
  // مقصد بازگشت پس از تغییرات در ماژول محاسبات: { category: 'motor' | 'cabin' }
  hub.calcReturn = null;

  hub.setCalcReturn = function (target) {
    hub.calcReturn = target && typeof target === 'object'
      ? { category: String(target.category || '') }
      : null;
  };

  hub.getCalcReturn = function () {
    return hub.calcReturn;
  };

  hub.clearCalcReturn = function () {
    hub.calcReturn = null;
  };

  // تغییرات ماژول محاسبات را روی آسانسور فعال می‌نویسد (بدون ساخت پروژهٔ جدید)
  // تا با بازگشت به تب مشخصات آسانسور، مقادیر به‌روز در همان بخش دیده شوند.
  hub.saveActiveElevatorFromCalc = function () {
    if (!hub.activeElevatorId || typeof AppState === 'undefined' || !AppState.snapshot) return null;
    const elevator = hub.getElevator(hub.activeElevatorId);
    if (!elevator) return null;
    const snapshot = AppState.snapshot();
    elevator.specs = snapshot;
    applySpecsToInquiry(elevator);
    syncGoodsFromSpecs(elevator, snapshot);
    elevator.updatedAt = Date.now();
    hub.calcDraft.dirty = false;
    hub.calcDraft.elevatorLinked = true;
    hub.calcDraft.active = true;
    hub.calcDraft.baseline = JSON.stringify(snapshot);
    persist();
    emit('elevator:specs');
    return elevator;
  };

  // بازگشت به تب مشخصات آسانسور؛ با { discard: true } تغییرات پیش‌نویس ذخیره نمی‌شوند و
  // وضعیت به آخرین مشخصات ذخیره‌شدهٔ آسانسور برمی‌گردد.
  hub.returnToElevatorSection = function (options) {
    if (!hub.activeElevatorId) return false;
    if (options && options.discard) {
      const elevator = hub.getElevator(hub.activeElevatorId);
      if (elevator && typeof AppState !== 'undefined' && AppState.restore) {
        hub.runSilently(() => AppState.restore(elevator.specs || defaultSpecs));
      }
      hub.calcDraft.dirty = false;
      hub.syncCalcBaseline();
      emit('calc:dirty');
    } else {
      hub.saveActiveElevatorFromCalc();
    }
    if (typeof window.loadPage === 'function') window.loadPage('elevator-detail', { keepElevator: true });
    return true;
  };

  hub.beginCalcDraft = function () {
    hub.calcDraft.ready = false;
    // مقداردهی اولیهٔ فرم‌ها نباید «تغییر ذخیره‌نشده» شمرده شود.
    setTimeout(() => { hub.calcDraft.ready = true; }, 0);
  };

  // فقط وقتی تب «محاسبات استاندارد» یک آسانسور باز است یا در صفحه‌های ماژول محاسبات هستیم،
  // تغییرات پیش‌نویس شمرده می‌شود و تا زدن دکمهٔ ذخیره منتقل نمی‌شود.
  hub.setCalcDraftActive = function (active) {
    const next = Boolean(active);
    if (hub.calcDraft.active === next) return;
    hub.calcDraft.active = next;
    if (next) hub.syncCalcBaseline();
    emit('calc:context');
  };

  // مبنای مقایسه: هر تغییر AppState با آخرین وضعیت ذخیره‌شده مقایسه می‌شود تا فقط
  // تغییر واقعی «ذخیره‌نشده» شمرده شود، نه مقداردهی اولیهٔ صفحه‌ها.
  hub.syncCalcBaseline = function () {
    if (hub.calcDraft.dirty) return;
    if (typeof AppState === 'undefined' || !AppState.snapshot) return;
    hub.calcDraft.baseline = JSON.stringify(AppState.snapshot());
  };

  hub.refreshCalcDirty = function () {
    if (typeof AppState === 'undefined' || !AppState.snapshot) return;
    if (!hub.calcDraft.baseline) hub.calcDraft.baseline = JSON.stringify(AppState.snapshot());
    const dirty = JSON.stringify(AppState.snapshot()) !== hub.calcDraft.baseline;
    if (dirty === hub.calcDraft.dirty) return;
    hub.calcDraft.dirty = dirty;
    emit('calc:dirty');
  };

  // همگام‌سازی فرم «مشخصات آسانسور» با مشخصات ذخیره‌شدهٔ محاسبات (همه بر حسب میلی‌متر)
  function applySpecsToInquiry(elevator) {
    const specs = elevator.specs || {};
    const lift = specs.lift || {};
    const rail = specs.rail || {};
    const inquiry = elevator.inquiry || defaultInquiry(specs);
    if (LIFT_TYPES.some(([key]) => key === lift.type)) inquiry.liftType = lift.type;
    const stops = Math.max(2, Math.min(50, Math.round(Number(lift.stops) || Number(inquiry.stops) || 6)));
    if (stops !== Number(inquiry.stops) || !Array.isArray(inquiry.rows)) {
      inquiry.stops = stops;
      inquiry.rows = buildInquiryRows(stops, inquiry.rows);
    }
    inquiry.cabinDepth = mm(Number(lift.dx) || inquiry.cabinDepth) || inquiry.cabinDepth;
    inquiry.cabinWidth = mm(Number(lift.dy) || inquiry.cabinWidth) || inquiry.cabinWidth;
    if (Number.isFinite(Number(lift.persons)) && Number(lift.persons) >= 1) {
      inquiry.persons = Math.max(1, Math.min(CAPACITY_MAX_PERSONS, Math.round(Number(lift.persons))));
    }
    const minInquiryLoad = Math.max(1, Number(inquiry.persons) || 1) * CAPACITY_MIN_PER_PERSON;
    if (Number.isFinite(Number(lift.q)) && Number(lift.q) >= 75) {
      inquiry.q = Math.min(CAPACITY_MAX_LOAD, Math.max(Math.round(Number(lift.q)), minInquiryLoad));
    } else {
      inquiry.q = Math.min(CAPACITY_MAX_LOAD, Math.max(Number(inquiry.q) || minInquiryLoad, minInquiryLoad));
    }
    const speed = Number(lift.vcar);
    if (VCAR_OPTIONS.includes(speed)) inquiry.speed = speed;
    if (typeof lift.machineRoom === 'boolean') inquiry.machineRoom = lift.machineRoom;
    if (SYSTEM_TYPE_KEYS.includes(lift.systemType)) inquiry.systemType = lift.systemType;
    if (LANDING_DOOR_TYPES.some(([key]) => key === lift.landingDoor)) inquiry.landingDoor = lift.landingDoor;
    inquiry.bracketSpacing = mm(Number(rail.l) || inquiry.bracketSpacing) || inquiry.bracketSpacing;
    inquiry.pulleys = pulleysToInquiry(specs.pulleys);
    inquiry.doors = doorsToInquiry(specs.doors);
    syncInquiryDoors(inquiry);
    inquiry.unitVersion = INQUIRY_UNIT_VERSION;
    elevator.inquiry = inquiry;
    return inquiry;
  }

  function nextElevatorName() {
    const taken = new Set(hub.data.elevators.map(item => item.name));
    let counter = hub.data.elevators.length + 1;
    let name = 'آسانسور ' + counter;
    while (taken.has(name)) {
      counter++;
      name = 'آسانسور ' + counter;
    }
    return name;
  }
  hub.nextElevatorName = nextElevatorName;

  // مقادیر مشخصات فنی ذخیره‌شده در محاسبات روی کالاهای تب «مشخصات آسانسور» هم نوشته می‌شود
  // تا هنگام باز کردن آن تب، مقادیر قدیمی کالا روی محاسبات تازه بازنویسی نشود.
  function syncGoodsFromSpecs(elevator, snapshot) {
    const specs = snapshot || {};
    (elevator.goods || []).forEach(item => {
      const fields = GOODS_FIELDS[item.category] || [];
      if (!fields.length) return;
      if (!item.attrs || typeof item.attrs !== 'object') item.attrs = {};
      fields.forEach(field => {
        const value = readSpecPath(specs, field.spec);
        if (value !== undefined && value !== null) item.attrs[field.key] = value;
      });
      if (item.category === 'cabin') normalizeCabinCapacity(item.attrs);
    });
  }

  function createProjectFromSnapshot(elevator, projectInfo, now) {
    const fileNo = String(projectInfo.fileNo || '').trim();
    const address = String(projectInfo.address || '').trim();
    const noteParts = [];
    if (projectInfo.nationalId) noteParts.push('شناسه ملی آسانسور: ' + projectInfo.nationalId);
    if (projectInfo.inspectionCompany) noteParts.push('شرکت بازرسی: ' + projectInfo.inspectionCompany);
    const projectId = hub.createProject({
      name: fileNo ? ('پروژه ' + fileNo) : (address || ('پروژه ' + elevator.name)),
      code: fileNo,
      address: address,
      note: noteParts.join(' · '),
      elevatorIds: [elevator.id]
    });
    const project = hub.getProject(projectId);
    if (project) project.updatedAt = now;
    return project;
  }

  // دکمهٔ «ذخیره» پایان محاسبات:
  // - اگر ماژول محاسبات از داخل تب مشخصات آسانسور باز شده باشد (آسانسور فعال)، اطلاعات در همان
  //   آسانسور و پروژهٔ آن ذخیره و با تب مشخصات آسانسور سینک می‌شود.
  // - اگر ماژول مستقیم باز شده باشد، بدون اطلاعات آسانسور جدید چیزی ساخته نمی‌شود و نتیجه
  //   needsNewElevator برمی‌گردد تا فرم آسانسور جدید نمایش داده شود؛ سپس آسانسور تازه ساخته می‌شود.
  hub.commitCalcDraft = function (options) {
    if (typeof AppState === 'undefined' || !AppState.snapshot) return null;
    const snapshot = AppState.snapshot();
    const projectInfo = snapshot.project || {};
    const now = Date.now();
    const info = options && options.newElevator ? options.newElevator : null;

    let elevator = hub.activeElevatorId ? hub.getElevator(hub.activeElevatorId) : null;
    if (!elevator && !info) return { needsNewElevator: true };

    let elevatorCreated = false;
    if (!elevator) {
      const newId = hub.createElevator({
        name: String(info.name || '').trim() || nextElevatorName(),
        code: String(info.code || '').trim(),
        location: String(info.location || '').trim(),
        note: String(info.note || '').trim()
      });
      elevator = hub.getElevator(newId);
      elevatorCreated = true;
    }
    if (!elevator) return null;

    elevator.specs = snapshot;
    applySpecsToInquiry(elevator);
    syncGoodsFromSpecs(elevator, snapshot);
    elevator.updatedAt = now;

    let project = null;
    let projectCreated = false;
    if (elevatorCreated) {
      const requestedId = info && info.projectId ? String(info.projectId) : '';
      if (requestedId === '__new__') {
        project = createProjectFromSnapshot(elevator, projectInfo, now);
        projectCreated = Boolean(project);
      } else if (requestedId) {
        project = hub.getProject(requestedId);
        if (project) {
          setElevatorProject(elevator.id, project.id);
          project.updatedAt = now;
        }
      }
    } else {
      project = hub.activeProjectId ? hub.getProject(hub.activeProjectId) : null;
      if (!project) project = hub.projectOfElevator(elevator.id);
      if (!project) {
        project = createProjectFromSnapshot(elevator, projectInfo, now);
        projectCreated = Boolean(project);
      } else if ((project.elevatorIds || []).indexOf(elevator.id) < 0) {
        setElevatorProject(elevator.id, project.id);
        project.updatedAt = now;
      }
    }

    hub.activeElevatorId = elevator.id;
    hub.calcDraft.elevatorLinked = true;
    hub.calcDraft.active = true;
    hub.activeProjectId = project ? project.id : null;
    hub.data.activeProjectId = hub.activeProjectId;
    hub.calcDraft.dirty = false;
    hub.calcDraft.baseline = JSON.stringify(snapshot);
    persist();
    emit('calc:commit');
    return {
      elevatorId: elevator.id,
      elevatorName: elevator.name,
      projectId: project ? project.id : null,
      projectName: project ? project.name : '',
      elevatorCreated: elevatorCreated,
      projectCreated: projectCreated
    };
  };

  // ===== شروع =====
  load();
  hub.activeProjectId = hub.data.activeProjectId && hub.data.projects.some(project => project.id === hub.data.activeProjectId)
    ? hub.data.activeProjectId
    : null;

  if (typeof AppState !== 'undefined') {
    if (AppState.snapshot) {
      defaultSpecs = AppState.snapshot();
    }
    if (AppState.subscribe) {
      AppState.subscribe('*', () => {
        if (saveSuppressed) return;
        if (hub.isCalcContext()) {
          if (hub.calcDraft.ready) hub.refreshCalcDirty();
          return;
        }
        if (!hub.activeElevatorId) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(hub.saveActiveElevator, 400);
      });
    }
  }

  window.ProjectHub = hub;
})();
