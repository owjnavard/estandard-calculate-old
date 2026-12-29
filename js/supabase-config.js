// ============================================
// پیکربندی عمومی Supabase برای سمت کاربر
// کلید Publishable برای استفاده در مرورگر طراحی شده است؛
// محافظت واقعی داده‌ها با سیاست‌های Row Level Security انجام می‌شود.
// ============================================
(function () {
  const SUPABASE_URL = 'https://nfkkndvoqevrxmxjgaas.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_xW7t9y9gOHuUITZlwf5tzg_064dB1FB';
  // آدرس واسط v0 برای بازگشت از پیوندهای ایمیلی در پیش‌نمایش v0.build
  const DEV_REDIRECT_URL = 'https://v0.app/chat/api/supabase/redirect/mmLZdHCRvc1';

  window.SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
    devRedirectUrl: DEV_REDIRECT_URL,
    storageKey: 'owjnavard-auth'
  };
})();
