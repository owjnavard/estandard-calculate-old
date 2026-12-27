// ============================================
// نوار بازگشت به مشخصات آسانسور — برای لینک‌های کوتاه محاسبه از تب مشخصات کالا
// وقتی از وضعیت محاسبات کالاها (موتور، سیم‌بکسل، ریل و کابین) به بخش محاسبه در
// ماژول محاسبات می‌رویم، این نوار در بالای صفحه ظاهر می‌شود تا با یک کلیک،
// تغییرات روی همان آسانسور ذخیره و به همان کارت برگردیم.
// ============================================
(function () {
  'use strict';

  function sectionLabel(category) {
    if (category === 'cabin') return 'مشخصات کالای «کابین آسانسور»';
    if (category === 'motor') return 'مشخصات کالای «موتور و فلکه کشش»';
    if (category === 'rope') return 'مشخصات کالای «سیم بکسل»';
    if (category === 'rail') return 'مشخصات کالای «ریل راهنما»';
    return 'تب مشخصات آسانسور';
  }

  function mountCalcReturnBar() {
    const hub = window.ProjectHub;
    if (!hub || typeof hub.getCalcReturn !== 'function') return;
    const target = hub.getCalcReturn();
    if (!target || !hub.activeElevatorId) return;
    const container = document.getElementById('pageContainer');
    if (!container || container.querySelector('.calc-return-bar')) return;

    const elevator = typeof hub.getElevator === 'function' ? hub.getElevator(hub.activeElevatorId) : null;
    const elevatorName = elevator ? elevator.name : '';
    const bar = document.createElement('div');
    bar.className = 'calc-return-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'بازگشت به مشخصات آسانسور');
    bar.innerHTML =
      '<span class="ic" data-icon="arrow-right" aria-hidden="true"></span>' +
      '<span class="calc-return-text">در حال محاسبه برای آسانسور «' + hub.escapeHtml(elevatorName) + '» — پس از اعمال تغییرات، به ' + sectionLabel(target.category) + ' برگردید، یا بدون ذخیرهٔ تغییرات بازگردید.</span>' +
      '<span class="calc-return-actions">' +
        '<button type="button" class="btn-gold btn-sm" id="calcReturnBtn">' +
          '<span class="ic" data-icon="save" aria-hidden="true"></span>ذخیره و بازگشت' +
        '</button>' +
        '<button type="button" class="btn-ghost btn-sm" id="calcCancelBtn" title="بازگشت به تب مشخصات آسانسور بدون ذخیرهٔ تغییرات">' +
          '<span class="ic" data-icon="arrow-right" aria-hidden="true"></span>بازگشت' +
        '</button>' +
      '</span>';
    container.insertBefore(bar, container.firstChild);
    // صفحه از بخش قبلی (کارت مشخصات کالا) اسکرول‌خورده است؛ بالای بخش محاسبه و نوار بازگشت برگردانده می‌شود.
    window.scrollTo(0, 0);

    const btn = bar.querySelector('#calcReturnBtn');
    btn.addEventListener('click', function () {
      hub.returnToElevatorSection();
    });
    const cancelBtn = bar.querySelector('#calcCancelBtn');
    cancelBtn.addEventListener('click', function () {
      hub.returnToElevatorSection({ discard: true });
    });
  }

  window.mountCalcReturnBar = mountCalcReturnBar;
})();
