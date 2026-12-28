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
    btn.innerHTML = '<span class="ic" data-icon="arrow-right" aria-hidden="true"></span><span class="calc-error-back-label">بازگشت به ورودی‌ها</span>';
    btn.addEventListener('click', goBack);
    host.appendChild(btn);
    scheduleDockSync();
  }

  // ============================================
  // جمع‌شدن و کم‌رنگ‌شدن کنترل‌های شناور در انتهای صفحه
  // وقتی کاربر تا پایان صفحه اسکرول می‌کند، نوار خطاها و دکمهٔ بازگشت به شکل یک
  // آیکون کوچک و کم‌رنگ جمع می‌شوند تا روی آخرین خط محتوا نیفتند؛ با هاور، فوکوس
  // یا لمس دوباره کامل باز می‌شوند.
  // ============================================
  const DOCK_SELECTOR = '.calc-error-back, .calc-msg';
  const DOCK_COMPACT = 'is-dock-compact';
  const DOCK_REVEALED = 'is-dock-revealed';
  const PAGE_END_GAP = 96;
  let dockFrame = 0;

  function atPageEnd() {
    const doc = document.scrollingElement || document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) return true;
    return window.scrollY >= maxScroll - PAGE_END_GAP;
  }

  function syncDockState() {
    dockFrame = 0;
    const compact = atPageEnd();
    document.querySelectorAll(DOCK_SELECTOR).forEach(function (el) {
      if (el.hidden) return;
      if (el.classList.contains(DOCK_COMPACT) !== compact) el.classList.toggle(DOCK_COMPACT, compact);
      if (!compact && el.classList.contains(DOCK_REVEALED)) el.classList.remove(DOCK_REVEALED);
    });
  }

  function scheduleDockSync() {
    if (dockFrame) return;
    dockFrame = window.requestAnimationFrame(syncDockState);
  }

  function dismissRevealed(keep) {
    document.querySelectorAll('.calc-msg.' + DOCK_REVEALED).forEach(function (el) {
      if (el !== keep) el.classList.remove(DOCK_REVEALED);
    });
  }

  function initDockFade() {
    if (window.__calcDockFadeReady) return;
    window.__calcDockFadeReady = true;

    window.addEventListener('scroll', scheduleDockSync, { passive: true });
    window.addEventListener('resize', scheduleDockSync);
    document.addEventListener('scroll', scheduleDockSync, true);

    if (typeof MutationObserver === 'function' && document.body) {
      new MutationObserver(scheduleDockSync).observe(document.body, { childList: true, subtree: true });
    }

    // روی صفحه‌های لمسی، لمس اول نوار جمع‌شده را باز می‌کند و لمس بعدی روی لینک می‌نشیند.
    document.addEventListener('click', function (event) {
      const target = event.target;
      const bar = target && target.closest ? target.closest('.calc-msg') : null;
      if (bar && bar.classList.contains(DOCK_COMPACT) && !bar.classList.contains(DOCK_REVEALED)) {
        event.preventDefault();
        event.stopPropagation();
        bar.classList.add(DOCK_REVEALED);
        dismissRevealed(bar);
        return;
      }
      dismissRevealed(bar);
    }, true);

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') dismissRevealed(null);
    });

    syncDockState();
  }

  window.setCalcErrorReturn = setCalcErrorReturn;
  window.clearCalcErrorReturn = clearCalcErrorReturn;
  window.syncCalcErrorReturn = syncCalcErrorReturn;
  window.mountCalcErrorBackButton = mountCalcErrorBackButton;
  window.syncDockState = syncDockState;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDockFade);
  } else {
    initDockFade();
  }
})();
