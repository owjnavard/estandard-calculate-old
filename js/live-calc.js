// محاسبهٔ زنده: با هر تغییر در فیلدهای ورودی، محاسبه بدون نیاز به دکمه انجام می‌شود.
(function () {
  var currentHandler = null;

  function bindLiveCalc(calculate, delay) {
    if (typeof calculate !== 'function') return;
    if (currentHandler) {
      document.removeEventListener('input', currentHandler, true);
      document.removeEventListener('change', currentHandler, true);
    }
    var timer = null;
    var schedule = function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        calculate();
      }, typeof delay === 'number' ? delay : 150);
    };
    var handler = function (event) {
      var target = event.target;
      if (!target || typeof target.matches !== 'function') return;
      if (!target.matches('input, select, textarea')) return;
      if (target.type === 'checkbox' || target.type === 'radio') {
        if (event.type !== 'change') return;
      } else if (typeof target.value === 'string' && target.value.trim() === '') {
        return;
      }
      schedule();
    };
    currentHandler = handler;
    document.addEventListener('input', handler, true);
    document.addEventListener('change', handler, true);
  }
  window.bindLiveCalc = bindLiveCalc;
})();
