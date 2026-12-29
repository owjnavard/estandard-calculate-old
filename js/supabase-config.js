// ============================================
// پیکربندی عمومی Supabase برای سمت کاربر
// کلید Publishable برای استفاده در مرورگر طراحی شده است؛
// محافظت واقعی داده‌ها با سیاست‌های Row Level Security انجام می‌شود.
// ============================================
(function () {
  const SUPABASE_URL = 'https://dqxmfdjaexsjyvwylemr.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_R9nkDGkLtJgbi8EH2v7VIA_JRG5rFQa';

  window.SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
    storageKey: 'owjnavard-auth'
  };
})();
