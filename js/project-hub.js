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
  const CAPACITY_MODES = [
    ['maximum', 'حداکثر ظرفیت'],
    ['wheelchair', 'ویلچر بر'],
    ['stretcher', 'برانکاردبر'],
    ['bed', 'تخت بر'],
    ['manual', 'انتخابی']
  ];
  const SPEED_OPTIONS = [0.5, 0.63, 1, 1.6, 2, 2.5];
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
  const GOODS_CATEGORIES = ['پکیج آسانسور', 'سیستم محرکه', 'تابلو فرمان', 'کابین و پلتفرم', 'درب طبقات و کابین', 'ریل راهنما', 'فلکه کشش و هرزگرد', 'سایر تجهیزات'];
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

  function defaultInquiry() {
    return {
      units: 1,
      width: 150,
      depth: 150,
      stops: 6,
      typeMode: 'package',
      capacityMode: 'maximum',
      persons: 6,
      speed: 1,
      systemType: 'traction',
      landingDoor: 'auto',
      suspension: 2,
      karaSling: false,
      cwtSafetyGear: false,
      rows: buildInquiryRows(6)
    };
  }

  function defaultGoods() {
    return [
      { id: uid('gd'), category: 'پکیج آسانسور', title: 'سیستم کامل آسانسور', brand: '', qty: 1, note: '' }
    ];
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

  // داده‌های قدیمی: گزینهٔ «پیشنهادی» حذف شده و بازشوی جلو در حالت پیش‌فرض برای همهٔ توقف‌ها فعال است.
  function migrateInquiry(inquiry) {
    if (!inquiry.capacityMode || inquiry.capacityMode === 'recommended') inquiry.capacityMode = 'maximum';
    if (!Array.isArray(inquiry.rows)) return;
    const floors = inquiry.rows.filter(row => row.index > 0);
    const legacyDefaultRows = floors.length > 0 && floors.every(row =>
      !!row.front === (row.index === 1) && !row.rear && !row.right && !row.left);
    if (legacyDefaultRows) floors.forEach(row => { row.front = true; });
  }

  function withElevatorDefaults(elevator) {
    if (!elevator.inquiry) elevator.inquiry = defaultInquiry();
    else migrateInquiry(elevator.inquiry);
    if (!Array.isArray(elevator.goods)) elevator.goods = defaultGoods();
    if (!Array.isArray(elevator.commitments)) elevator.commitments = defaultCommitments();
    if (!elevator.projectStages) elevator.projectStages = defaultProjectStages();
    return elevator;
  }

  hub.options = {
    PROJECT_USAGES: PROJECT_USAGES,
    PROVINCES: PROVINCES,
    DOOR_DIRECTIONS: DOOR_DIRECTIONS,
    CAPACITY_MODES: CAPACITY_MODES,
    SPEED_OPTIONS: SPEED_OPTIONS,
    SYSTEM_TYPES: SYSTEM_TYPES,
    LANDING_DOOR_TYPES: LANDING_DOOR_TYPES,
    SUSPENSIONS: SUSPENSIONS,
    GOODS_CATEGORIES: GOODS_CATEGORIES,
    PROJECT_STAGES: PROJECT_STAGES,
    STAGE_STATUS: STAGE_STATUS
  };
  hub.labelOf = function (pairs, key) {
    const found = (pairs || []).find(pair => String(pair[0]) === String(key));
    return found ? found[1] : String(key === undefined || key === null ? '' : key);
  };
  hub.buildInquiryRows = buildInquiryRows;
  hub.defaultInquiry = defaultInquiry;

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
    const elevator = {
      id: uid('el'),
      name: (info && info.name) || 'آسانسور بدون نام',
      code: (info && info.code) || '',
      location: (info && info.location) || '',
      note: (info && info.note) || '',
      specs: clone(defaultSpecs || (typeof AppState !== 'undefined' && AppState.snapshot ? AppState.snapshot() : {})),
      inquiry: defaultInquiry(),
      goods: defaultGoods(),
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
