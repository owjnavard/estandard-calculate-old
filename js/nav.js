// ============================================
// ناوبری بین صفحات — محاسبات کابین آسانسور
// ============================================

const Nav = {
  // نقشهٔ صفحات
  pages: {
    'project':   'pages/project-specs.html',
    'calc':      'pages/cabin-capacity.html',
    'capacity':  'pages/cabin-capacity.html#capacity',
    'doors':     'pages/cabin-capacity.html#doors',
    'rail':      'pages/rail-calc.html',
    'rope':      'pages/rope-calc.html',
    'rope-angle':'pages/rope-angle-calc.html',
    'forces':    'pages/pit-head-forces.html',
    'motor':     'pages/motor-gearbox.html'
  },

  // رفتن به صفحه
  go(pageId) {
    const url = this.pages[pageId];
    if (!url) return;
    window.location.href = url;
  },

  // فعال کردن آیتم فعال در سایدبار
  setActive(pageId) {
    document.querySelectorAll('.sidebar-item, .sidebar-subitem').forEach(el => {
      el.classList.toggle('active', el.dataset.page === pageId);
    });
  }
};

// در فاز نهایی، رویداد کلیک سایدبار در index.html به Nav.go متصل می‌شود
if (typeof window !== 'undefined') {
  window.Nav = Nav;
}