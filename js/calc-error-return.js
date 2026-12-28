// ============================================
// دکمهٔ «بازگشت به ورودی‌ها» — فقط برای صفحه‌هایی که با کلیک روی خطای
// صفحهٔ ورودی‌ها باز شده‌اند. با رفتن به هر صفحهٔ دیگر، نشانه پاک می‌شود
// تا دکمه در مسیرهای عادی ظاهر نشود.
// ============================================
(function () {
  'use strict';

  const STORAGE_KEY = 'owj.calcErrorReturn';
  const BACK_PAGE_ID = 'project';
  const BACK_FILE = 'project-specs.html';

  function readTarget() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const target = JSON.parse(raw);
      return target && target.page ? target : null;
    } catch (err) {
      return null;
    }
  }

  function writeTarget(target) {
    try {
      if (target) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(target));
      else window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // دسترسی به sessionStorage در برخی مرورگرها مسدود است؛ در آن حالت دکمه نمایش داده نمی‌شود.
    }
  }

  function inShell() {
    return Boolean(document.querySelector('.app-shell'));
  }

  function isCurrentPage(target) {
    const hub = window.ProjectHub;
    if (inShell() && hub && hub.currentPageId) return hub.currentPageId === target.page;
    if (!target.file) return false;
    const path = window.location.pathname;
    return path.endsWith('/' + target.file) || path.endsWith(target.file);
  }

  function setCalcErrorReturn(page, file) {
    if (!page) return;
    writeTarget({ page: String(page), file: file ? String(file) : '' });
  }

  function clearCalcErrorReturn() {
    writeTarget(null);
  }

  // در پوستهٔ برنامه هنگام تعویض صفحه صدا زده می‌شود؛ اگر مقصد همان صفحهٔ خطا نباشد نشانه پاک می‌شود.
  function syncCalcErrorReturn(pageId) {
    const target = readTarget();
    if (target && target.page !== pageId) clearCalcErrorReturn();
  }

  function goBack() {
    clearCalcErrorReturn();
    if (inShell() && typeof window.loadPage === 'function') {
      window.loadPage(BACK_PAGE_ID);
      return;
    }
    window.location.href = BACK_FILE;
  }

  function mountCalcErrorBackButton() {
    const target = readTarget();
    if (!target || !isCurrentPage(target)) return;
    const host = inShell() ? (document.getElementById('pageContainer') || document.body) : document.body;
    if (!host || host.querySelector('.calc-error-back')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calc-error-back' + (inShell() ? ' in-shell' : '');
    btn.innerHTML = '<span class="ic" data-icon="arrow-right" aria-hidden="true"></span><span>بازگشت به ورودی‌ها</span>';
    btn.addEventListener('click', goBack);
    host.appendChild(btn);
  }

  window.setCalcErrorReturn = setCalcErrorReturn;
  window.clearCalcErrorReturn = clearCalcErrorReturn;
  window.syncCalcErrorReturn = syncCalcErrorReturn;
  window.mountCalcErrorBackButton = mountCalcErrorBackButton;
})();
