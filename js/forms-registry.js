// ============================================
// رجیستری فرم‌های بازرسی و استاندارد آسانسور
// داده‌های فرم‌ها در سه بخش بارگذاری می‌شود:
//   forms-registry-a.js : درخواست بازرسی + مشخصات فنی
//   forms-registry-b.js : یافته‌های بازرسی + پرسشنامه (بخش ۱ تا ۷)
//   forms-registry-c.js : ادامهٔ پرسشنامه + چک‌لیست + اجزا + عدم مهر فروش + ناظر + کنترل پرونده + مدارک
// ============================================
(function () {
  const forms = []
    .concat(window.FORMS_GROUP_A || [])
    .concat(window.FORMS_GROUP_B || [])
    .concat(window.FORMS_Q_BASE ? [window.FORMS_Q_BASE] : [])
    .concat(window.FORMS_GROUP_C || []);

  window.FORMS_REGISTRY = forms;
  window.FORMS_BY_ID = forms.reduce((map, form) => { map[form.id] = form; return map; }, {});
})();
