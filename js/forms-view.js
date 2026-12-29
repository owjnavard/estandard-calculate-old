// ============================================
// نمایش و مدیریت فرم‌های بازرسی و استاندارد
// رندر بر اساس رجیستری، ذخیرهٔ خودکار در مرورگر، چاپ و پیش‌پرکردن از پروفایل/آسانسور فعال
// ============================================
(function () {
  const esc = value => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');

  const STORAGE_PREFIX = 'owj.forms.v1.';
  const RESULT_OPTIONS = ['بلی', 'خیر', 'N/A'];

  const faDate = () => {
    try {
      return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (err) {
      return '';
    }
  };

  function fillValue(token) {
    if (!token) return '';
    if (token === 'today') return faDate();
    const auth = window.Auth;
    const profile = (auth && auth.currentProfile) || null;
    const hub = window.ProjectHub;
    const elevator = hub && hub.activeElevatorId ? hub.getElevator(hub.activeElevatorId) : null;
    const specs = (elevator && elevator.specs) || {};
    const lift = specs.lift || {};
    const project = specs.project || {};
    const transfer = (elevator && elevator.inspectorTransfer) || {};
    if (token === 'profile.name') return profile ? (profile.first_name || '') : '';
    if (token === 'profile.company') return profile ? (profile.company || '') : '';
    if (token === 'profile.mobile') return profile ? (profile.mobile || '') : '';
    if (!elevator) return '';
    if (token === 'elevator.name') return elevator.name || '';
    if (token === 'elevator.companyName') return transfer.companyName || '';
    if (token === 'elevator.fileNo') return project.fileNo || '';
    if (token === 'elevator.nationalId') return project.nationalId || transfer.nationalId || '';
    if (token === 'elevator.company') return project.inspectionCompany || transfer.inspectionCompany || transfer.companyName || '';
    if (token === 'elevator.address') return project.address || transfer.projectName || '';
    if (token === 'elevator.capacity') return lift.q != null ? String(lift.q) : '';
    if (token === 'elevator.persons') return lift.persons != null ? String(lift.persons) : '';
    if (token === 'elevator.stops') return lift.stops != null ? String(lift.stops) : '';
    if (token === 'elevator.speed') return lift.vcar != null ? String(lift.vcar) : '';
    if (token === 'elevator.travel') return lift.height != null ? String(lift.height) : '';
    return '';
  }

  function storageKey(formId) {
    const auth = window.Auth;
    const uid = (auth && auth.currentUser && auth.currentUser.id) || 'guest';
    return STORAGE_PREFIX + uid + '.' + formId;
  }

  function loadData(formId) {
    try {
      const raw = window.localStorage.getItem(storageKey(formId));
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function saveData(formId, data) {
    try {
      window.localStorage.setItem(storageKey(formId), JSON.stringify(data));
      return true;
    } catch (err) {
      return false;
    }
  }

  // ===== رندر فیلدها =====
  function fieldHtml(field, value) {
    const type = field[0];
    const key = field[1];
    const label = field[2] || '';
    const opts = field[3] || {};
    const id = 'fv_' + key;
    const dirAttr = opts.dir ? ` dir="${opts.dir}"` : '';
    const val = value == null ? '' : String(value);

    if (type === 'note') return '';

    if (type === 'k') {
      return `<label class="fv-check" for="${id}">
        <input type="checkbox" id="${id}" data-key="${esc(key)}" data-kind="check" ${val === '1' ? 'checked' : ''}>
        <span>${esc(label)}</span>
      </label>`;
    }
    if (type === 'c') {
      const options = opts.options || [];
      const items = options.map((opt, i) => `
        <label class="fv-opt">
          <input type="radio" name="${esc(key)}" value="${esc(opt)}" data-key="${esc(key)}" data-kind="radio" ${val === opt ? 'checked' : ''}>
          <span>${esc(opt)}</span>
        </label>`).join('');
      return `<div class="fv-field fv-field-wide fv-choice">
        <span class="fv-label">${esc(label)}</span>
        <div class="fv-options">${items}</div>
      </div>`;
    }
    if (type === 's') {
      const options = (opts.options || []).map(opt => `<option value="${esc(opt)}" ${val === opt ? 'selected' : ''}>${esc(opt)}</option>`).join('');
      return `<div class="fv-field">
        <label class="fv-label" for="${id}">${esc(label)}</label>
        <select class="fv-input" id="${id}" data-key="${esc(key)}" data-kind="select"><option value="">— انتخاب کنید —</option>${options}</select>
      </div>`;
    }
    if (type === 'a') {
      return `<div class="fv-field fv-field-wide">
        <label class="fv-label" for="${id}">${esc(label)}</label>
        <textarea class="fv-input" id="${id}" rows="3" data-key="${esc(key)}" data-kind="text">${esc(val)}</textarea>
      </div>`;
    }
    const inputType = type === 'n' ? 'number' : 'text';
    const mode = type === 'n' ? ' inputmode="decimal" step="any"' : '';
    return `<div class="fv-field">
      <label class="fv-label" for="${id}">${esc(label)}</label>
      <input class="fv-input" type="${inputType}" id="${id}"${mode}${dirAttr} data-key="${esc(key)}" data-kind="text" value="${esc(val)}" autocomplete="off">
    </div>`;
  }

  function splitRowText(text) {
    const index = text.indexOf(' — ');
    if (index === -1) return { question: text, hint: '' };
    return { question: text.slice(0, index), hint: text.slice(index + 3) };
  }

  function figureHtml(images) {
    return images.map(image => {
      if (!image || !image.src) return '';
      return `<figure class="fv-figure" data-src="${esc(image.src)}" data-alt="${esc(image.alt || image.caption || 'تصویر فرم')}">
        ${image.caption ? `<figcaption>${esc(image.caption)}</figcaption>` : ''}
      </figure>`;
    }).join('');
  }

  // تصاویر SVG به‌صورت درون‌خطی در صفحه قرار می‌گیرند تا فونت و استایل صفحه روی آن‌ها اعمال شود.
  function hydrateFigures(root) {
    if (!root) return;
    root.querySelectorAll('.fv-figure[data-src]').forEach(async figure => {
      const src = figure.dataset.src;
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const markup = await res.text();
        if (!/<svg[\s>]/i.test(markup)) throw new Error('not svg');
        figure.insertAdjacentHTML('afterbegin', markup);
        figure.classList.add('fv-figure-inline');
      } catch (err) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = figure.dataset.alt || 'تصویر فرم';
        img.loading = 'lazy';
        figure.insertAdjacentElement('afterbegin', img);
      }
    });
  }

  function rowsHtml(section, data, sectionIndex) {
    const options = section.rowOptions === undefined ? RESULT_OPTIONS : section.rowOptions;
    return section.rows.map((row, index) => {
      const key = Array.isArray(row) ? row[0] : ('a' + sectionIndex + '_' + index);
      const text = Array.isArray(row) ? (row[1] || '') : String(row || '');
      const value = data[key];
      const { question, hint } = splitRowText(text);
      const hintHtml = hint ? `<span class="fv-row-hint">${esc(hint).replace(/\n/g, '<br>')}</span>` : '';
      let controls;
      if (options === null) {
        controls = `<label class="fv-row-check"><input type="checkbox" data-key="${esc(key)}" data-kind="rowcheck" ${value === '1' ? 'checked' : ''}><span class="sr-only">${esc(question)}</span></label>`;
      } else {
        controls = options.map(opt => `<label class="fv-opt fv-opt-sm">
            <input type="radio" name="${esc(key)}" value="${esc(opt)}" data-key="${esc(key)}" data-kind="radio" ${value === opt ? 'checked' : ''}>
            <span>${esc(opt)}</span>
          </label>`).join('');
      }
      const num = section.rowNumbers === true ? ((section.startAt || 0) + index) : (index + 1);
      return `<div class="fv-row">
        <span class="fv-row-no">${esc(num.toLocaleString('fa-IR'))}</span>
        <span class="fv-row-text"><span class="fv-row-q">${esc(question)}</span>${hintHtml}</span>
        <span class="fv-row-opts">${controls}</span>
      </div>`;
    }).join('');
  }

  function sectionHtml(section, data, sectionIndex) {
    const parts = [];
    if (section.title) parts.push(`<h2 class="fv-section-title">${esc(section.title)}</h2>`);
    if (section.intro) parts.push(`<p class="fv-note">${esc(section.intro)}</p>`);
    if (section.note) parts.push(`<p class="fv-note">${esc(section.note)}</p>`);
    if (Array.isArray(section.fields) && section.fields.length) {
      const visible = section.fields.filter(f => f[0] !== 'note');
      parts.push(`<div class="fv-grid">${visible.map(f => fieldHtml(f, data[f[1]])).join('')}</div>`);
    }
    if (Array.isArray(section.rows) && section.rows.length) {
      parts.push(`<div class="fv-rows">${rowsHtml(section, data, sectionIndex)}</div>`);
    }
    if (section.image) parts.push(figureHtml([section.image]));
    if (Array.isArray(section.images) && section.images.length) parts.push(figureHtml(section.images));
    return `<section class="fv-section">${parts.join('')}</section>`;
  }

  function findingsInput(data, key, label, unit, type) {
    const value = data[key] == null ? '' : String(data[key]);
    const inputType = type === 'number' ? 'number' : 'text';
    const attrs = type === 'number' ? ' inputmode="decimal" step="any"' : '';
    return `<div class="ff-row"><label for="ff_${esc(key)}">${esc(label)}</label><div class="ff-control"><input id="ff_${esc(key)}" class="ff-input" type="${inputType}"${attrs} data-key="${esc(key)}" data-kind="text" value="${esc(value)}" placeholder="ورود مقدار" autocomplete="off">${unit ? `<span class="ff-unit">${esc(unit)}</span>` : ''}</div></div>`;
  }

  function findingsChoice(data, key, label, options) {
    const value = data[key] == null ? '' : String(data[key]);
    const controls = options.map(option => `<label class="ff-choice"><input type="radio" name="ff_${esc(key)}" value="${esc(option)}" data-key="${esc(key)}" data-kind="radio" ${value === option ? 'checked' : ''}><span class="ff-box" aria-hidden="true"></span><span>${esc(option)}</span></label>`).join('');
    return `<div class="ff-row ff-choice-row"><span class="ff-label">${esc(label)}</span><div class="ff-choices">${controls}</div></div>`;
  }

  function findingsCheck(data, key, label) {
    return `<label class="ff-check"><input type="checkbox" data-key="${esc(key)}" data-kind="check" ${data[key] === '1' ? 'checked' : ''}><span class="ff-box" aria-hidden="true"></span><span>${esc(label)}</span></label>`;
  }

  function findingsCell(title, content) {
    return `<section class="ff-cell"><h2>${esc(title)}</h2>${content}</section>`;
  }

  function findingsPaperHtml(form, data) {
    const top = [
      findingsInput(data, 'inspectionCompany', 'شرکت بازرسی'),
      findingsInput(data, 'inspectDate', 'تاریخ بازرسی (اول)'),
      findingsInput(data, 'fileNo', 'شماره پرونده'),
      findingsInput(data, 'capacityKg', 'ظرفیت (*)', 'کیلوگرم', 'number'),
      findingsInput(data, 'persons', 'ظرفیت', 'نفر', 'number'),
      findingsInput(data, 'stops', 'تعداد توقف', 'توقف', 'number'),
      findingsInput(data, 'speed', 'سرعت کابین', 'متر بر ثانیه', 'number'),
      findingsInput(data, 'ropeFactor', 'ضریب فلکه‌بندی')
    ].join('');
    const shaft = [
      findingsChoice(data, 'cwtPosition', 'محل قاب وزنه', ['راست', 'پشت', 'چپ']),
      findingsInput(data, 'shaftWidth', 'عرض چاه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'shaftDepth', 'عمق چاه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'shaftHeight', 'ارتفاع چاه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'pitDepth', 'عمق چاهک', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carFloorLevel', 'ارتفاع سکوی کابین', 'سانتی‌متر', 'number'),
      findingsInput(data, 'cwtFloorLevel', 'ارتفاع سکوی قاب وزنه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'twoSillsGap', 'فاصله بین دو سکو', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carRailGap', 'دهنه ریل کابین', 'سانتی‌متر', 'number'),
      findingsInput(data, 'cwtRailGap', 'دهنه ریل قاب وزنه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'maxBracketGap', 'حداکثر فاصله بین براکت‌های ریل کابین', 'سانتی‌متر', 'number'),
      findingsInput(data, 'overhead', 'ارتفاع بالاسری', 'سانتی‌متر', 'number'),
      findingsInput(data, 'ropeSuspendedLength', 'طول سیم بکسل معلق', 'متر', 'number'),
      findingsInput(data, 'carRailLength', 'طول ریل کابین', 'متر', 'number'),
      findingsInput(data, 'travelLength', 'طول حرکت کابین', 'متر', 'number'),
      findingsCheck(data, 'suspendedShaftNA', 'در صورت اجرای چاه معلق — N/A'),
      findingsInput(data, 'cwtPedestalHeight', 'ارتفاع ستون صلب زیر سکوی قاب وزنه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'cwtSafetyGearType', 'نوع ترمز ایمنی قاب وزنه')
    ].join('');
    const cabin = [
      findingsChoice(data, 'landingDoorType', 'درب طبقه', ['لولایی', 'اتوماتیک']),
      findingsInput(data, 'landingDoorWidth', 'عرض درب طبقه', 'سانتی‌متر', 'number'),
      findingsInput(data, 'landingDoorHeight', 'ارتفاع درب طبقه', 'سانتی‌متر', 'number'),
      findingsChoice(data, 'carDoorOpening', 'نوع بازشو', ['راست', 'وسط', 'چپ']),
      findingsInput(data, 'carEntrances', 'تعداد ورودی‌های کابین', 'ورودی', 'number'),
      findingsInput(data, 'carDoorWidth', 'عرض درب کابین', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carDoorHeight', 'ارتفاع درب کابین', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carWidth', 'عرض کابین (*)', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carDepth', 'عمق کابین (*)', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carHeight', 'ارتفاع مفید کابین', 'سانتی‌متر', 'number'),
      findingsInput(data, 'carRailType', 'نوع ریل کابین'),
      findingsInput(data, 'cwtRailType', 'نوع ریل قاب وزنه')
    ].join('');
    const machine = [
      findingsInput(data, 'ropeCount', 'تعداد طناب فولادی', 'عدد', 'number'),
      findingsInput(data, 'ropeDiameter', 'قطر طناب فولادی', 'میلی‌متر', 'number'),
      findingsInput(data, 'cwtCountType', 'تعداد وزنه‌ها و نوع آن'),
      findingsInput(data, 'tractionPulleyDiameter', 'قطر فلکه کشش', 'سانتی‌متر', 'number'),
      findingsInput(data, 'idlerPulleyDiameter', 'قطر فلکه هرزگرد', 'سانتی‌متر', 'number'),
      findingsInput(data, 'idlerCount', 'تعداد فلکه هرزگرد', 'عدد', 'number'),
      findingsInput(data, 'hDim', 'فاصله H', 'سانتی‌متر', 'number'),
      findingsInput(data, 'vDim', 'فاصله V', 'سانتی‌متر', 'number'),
      findingsInput(data, 'alphaExec', 'زاویه آلفا اجرا شده', 'درجه', 'number'),
      findingsChoice(data, 'grooveKind', 'نوع شیار', ['U', 'V']),
      findingsInput(data, 'betaAngle', 'زاویه زیر برش (بتا)', 'درجه', 'number'),
      findingsCheck(data, 'betaNA', 'N/A — مندرج در مشخصات فنی'),
      findingsInput(data, 'gammaAngle', 'زاویه شیار (گاما)', 'درجه', 'number'),
      findingsChoice(data, 'governorPosition', 'محل گاورنر', ['راست', 'پشت', 'چپ'])
    ].join('');
    return `<article class="fv-paper ff-paper" id="fvPaper">
      <header class="ff-header">
        <div class="ff-header-mark" aria-hidden="true">ISIRI</div>
        <div class="ff-header-meta"><div>شماره تجدید نظر: <b>۰۱</b></div><div>تاریخ تجدید نظر: <b>۱۳۹۴/۰۳/۲۰</b></div></div>
        <div class="ff-heading"><div class="ff-org">سازمان ملی استاندارد</div><div class="ff-suborg">(دفتر نظارت بر اجرای استاندارد صنایع فلزی)</div><h1>فرم یافته‌های بازرسی - آسانسورهای برقی</h1></div>
      </header>
      <div class="ff-top">${top}</div>
      <div class="ff-columns">${findingsCell('چاه و چاهک', shaft)}${findingsCell('کابین', cabin)}${findingsCell('موتورخانه', machine)}</div>
      <div class="ff-footnote">(*) توضیح: تعیین ظرفیت با محاسبه مساحت مفید کابین و طبق جداول ۱ و ۲ و ردیف ۵۲ پرسشنامه انجام می‌شود.</div>
      <div class="ff-plan-title">جهت ورودی و فواصل تعیین‌شده در نقشه زیر تکمیل شود:</div>
      <figure class="fv-figure ff-plan" data-src="assets/forms/findings-plan.svg" data-alt="نقشه راهنمای یافته‌های بازرسی"></figure>
      <footer class="ff-signature"><div>نام و نام خانوادگی بازرس: ${findingsInput(data, 'inspectorName', '', '')}</div><div>تاریخ: ${findingsInput(data, 'signDate', '', '')}</div><div>امضاء: ${findingsInput(data, 'inspectorSign', '', '')}</div></footer>
      <div class="fv-foot"><span>OWJNAVARD — فرم‌های بازرسی و استاندارد</span><span>${esc(form.title)}</span></div>
    </article>`;
  }

  // ===== پیش‌پرکردن خودکار از پروفایل/آسانسور فعال =====
  function autoDefaults(form, data) {
    form.sections.forEach(section => {
      (section.fields || []).forEach(field => {
        const opts = field[3] || {};
        if (!opts.fill) return;
        const key = field[1];
        if (data[key] != null && String(data[key]).trim() !== '') return;
        const val = fillValue(opts.fill);
        if (val !== '' && val != null) data[key] = val;
      });
    });
    return data;
  }

  function renderIndex(root) {
    const forms = window.FORMS_REGISTRY || [];
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h2><span class="ic" data-icon="clipboard-check" aria-hidden="true"></span>فرم‌های بازرسی و استاندارد</h2>
          <div class="subtitle">فرم‌های بازرسی، کنترل پرونده، مشخصات فنی و خوداظهاری آسانسورهای برقی</div>
        </div>
        <span class="badge">OWJNAVARD</span>
      </div>
      <div class="fv-home-note">
        <span class="ic" data-icon="info" aria-hidden="true"></span>
        <span>فرم‌ها قابل تکمیل، ذخیره و چاپ هستند؛ اطلاعات پروفایل و آسانسور فعال به‌صورت خودکار در فیلدهای مرتبط قرار می‌گیرد.</span>
      </div>
      <div class="fv-cards">
        ${forms.map(form => `
          <article class="fv-card" data-form="${esc(form.id)}">
            <div class="fv-card-head">
              <span class="ic" data-icon="${esc(form.icon || 'clipboard-list')}" aria-hidden="true"></span>
              <h3>${esc(form.title)}</h3>
            </div>
            <p class="fv-card-org">${esc(form.org || '')}</p>
            <p class="fv-card-desc">${esc(form.desc || '')}</p>
            <div class="fv-card-actions">
              <button type="button" class="btn-gold btn-sm" data-open="${esc(form.id)}">
                <span class="ic" data-icon="file-text" aria-hidden="true"></span>باز کردن فرم
              </button>
            </div>
          </article>`).join('')}
      </div>`;

    root.querySelectorAll('[data-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof window.loadPage === 'function') window.loadPage(btn.dataset.open);
      });
    });
    if (window.Icons && window.Icons.render) window.Icons.render(root);
  }

  function renderForm(root, formId) {
    const form = (window.FORMS_BY_ID || {})[formId];
    if (!form) {
      root.innerHTML = '<div class="hub-empty">فرم موردنظر پیدا نشد.</div>';
      return;
    }

    const data = autoDefaults(form, loadData(formId));
    const paperHtml = form.layout === 'findings' ? findingsPaperHtml(form, data) : `<article class="fv-paper" id="fvPaper">
        <header class="fv-head">
          <div class="fv-org">${esc(form.org || '')}</div>
          <h1 class="fv-title">${esc(form.title)}</h1>
          ${form.ref ? `<div class="fv-meta">${esc(form.ref)}</div>` : ''}
        </header>
        ${form.sections.map((section, index) => sectionHtml(section, data, index)).join('')}
        <footer class="fv-foot">
          <span>OWJNAVARD — فرم‌های بازرسی و استاندارد</span>
          <span>${esc(form.title)}</span>
        </footer>
      </article>`;

    root.innerHTML = `
      <div class="fv-toolbar">
        <button type="button" class="btn-ghost btn-sm" id="fvBack">
          <span class="ic" data-icon="arrow-right" aria-hidden="true"></span>بازگشت به فهرست فرم‌ها
        </button>
        <div class="fv-toolbar-actions">
          <span class="fv-state" id="fvState" role="status" aria-live="polite"></span>
          <button type="button" class="btn-ghost btn-sm" id="fvSave"><span class="ic" data-icon="save" aria-hidden="true"></span>ذخیره</button>
          <button type="button" class="btn-gold btn-sm" id="fvPrint"><span class="ic" data-icon="printer" aria-hidden="true"></span>چاپ فرم</button>
          <button type="button" class="btn-danger-ghost" id="fvReset"><span class="ic" data-icon="trash-2" aria-hidden="true"></span>پاک کردن</button>
        </div>
      </div>
      ${paperHtml}`

    const paper = root.querySelector('#fvPaper');
    const stateEl = root.querySelector('#fvState');
    let saveTimer = null;
    hydrateFigures(root);

    const flash = (text) => {
      if (!stateEl) return;
      stateEl.textContent = text;
      clearTimeout(flash._timer);
      flash._timer = setTimeout(() => { stateEl.textContent = ''; }, 2200);
    };

    const persist = (showMessage) => {
      const ok = saveData(formId, data);
      if (showMessage) flash(ok ? 'ذخیره شد.' : 'ذخیره‌سازی ممکن نشد.');
    };

    const applyChange = (target) => {
      const key = target.dataset.key;
      if (!key) return;
      const kind = target.dataset.kind;
      if (kind === 'check' || kind === 'rowcheck') {
        data[key] = target.checked ? '1' : '';
      } else {
        data[key] = target.value;
      }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => persist(false), 350);
    };

    paper.addEventListener('input', event => {
      const target = event.target;
      if (!target || !target.dataset || !target.dataset.key) return;
      if (target.type === 'radio' || target.type === 'checkbox') return;
      applyChange(target);
    });
    paper.addEventListener('change', event => {
      const target = event.target;
      if (!target || !target.dataset || !target.dataset.key) return;
      applyChange(target);
    });

    root.querySelector('#fvBack').addEventListener('click', () => {
      if (typeof window.loadPage === 'function') window.loadPage('forms');
    });
    root.querySelector('#fvSave').addEventListener('click', () => { clearTimeout(saveTimer); persist(true); });
    root.querySelector('#fvPrint').addEventListener('click', () => { persist(false); window.print(); });
    root.querySelector('#fvReset').addEventListener('click', () => {
      if (!window.confirm('همهٔ مقادیر واردشده در این فرم پاک شود؟')) return;
      try { window.localStorage.removeItem(storageKey(formId)); } catch (err) {}
      renderForm(root, formId);
    });

    if (window.Icons && window.Icons.render) window.Icons.render(root);
  }

  window.FormsView = { renderIndex, renderForm };
})();
