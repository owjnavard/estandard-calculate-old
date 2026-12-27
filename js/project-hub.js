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
    return hub.data.elevators.find(item => item.id === id) || null;
  };
  hub.getProject = function (id) {
    return hub.data.projects.find(item => item.id === id) || null;
  };
  hub.getContract = function (id) {
    return hub.data.contracts.find(item => item.id === id) || null;
  };
  hub.projectOfElevator = function (elevatorId) {
    return hub.data.projects.find(project => (project.elevatorIds || []).includes(elevatorId)) || null;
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
    ['name', 'code', 'client', 'address', 'note'].forEach(key => {
      if (patch && patch[key] !== undefined) project[key] = patch[key];
    });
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
      consultant: (info && info.consultant) || '',
      contractor: (info && info.contractor) || '',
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
    ['title', 'number', 'employer', 'consultant', 'contractor', 'location', 'startDate', 'endDate', 'duration', 'note']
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
