// ============================================
// احراز هویت و پروفایل کاربر
// ساخته‌شده روی Supabase Auth و جدول public.profiles
// ============================================
(function () {
  const cfg = window.SUPABASE_CONFIG || {};
  const PROFILE_COLUMNS = 'id, first_name, last_name, job_title, company, phone, created_at, updated_at';
  const PROFILE_LIMITS = { first_name: 60, last_name: 60, job_title: 80, company: 100, phone: 20 };
  const PHONE_PATTERN = /^[0-9+\-() ]*$/;
  const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

  const listeners = new Set();
  const state = { session: null, user: null, profile: null };

  const client = window.supabase && cfg.url && cfg.publishableKey
    ? window.supabase.createClient(cfg.url, cfg.publishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: cfg.storageKey || 'owjnavard-auth'
        }
      })
    : null;

  if (!client) console.error('[auth] Supabase client unavailable — check js/supabase-config.js');

  function resolveRedirectUrl() {
    const origin = window.location.origin;
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin + '/auth/callback';
    if (/\.v0\.build$/.test(window.location.hostname) && cfg.devRedirectUrl) return cfg.devRedirectUrl;
    return origin + '/auth/callback';
  }

  function toLatinDigits(value) {
    return String(value || '')
      .replace(/[۰-۹]/g, d => String(PERSIAN_DIGITS.indexOf(d)))
      .replace(/[٠-٩]/g, d => String(ARABIC_DIGITS.indexOf(d)));
  }

  function translateError(error) {
    if (!error) return '';
    const code = String(error.code || '');
    const message = String(error.message || '').toLowerCase();
    const byCode = {
      invalid_credentials: 'ایمیل یا رمز عبور نادرست است.',
      email_not_confirmed: 'ایمیل شما هنوز تأیید نشده است؛ پیوند تأیید را در صندوق ایمیل خود باز کنید.',
      user_already_exists: 'این ایمیل قبلاً ثبت شده است؛ از بخش «ورود» وارد شوید.',
      email_exists: 'این ایمیل قبلاً ثبت شده است؛ از بخش «ورود» وارد شوید.',
      weak_password: 'رمز عبور انتخابی ضعیف است؛ رمز قوی‌تری انتخاب کنید.',
      email_address_invalid: 'آدرس ایمیل معتبر نیست.',
      email_address_not_authorized: 'ارسال پیوند به این نشانی در حال حاضر ممکن نیست.',
      over_request_rate_limit: 'تعداد تلاش‌ها زیاد بود؛ کمی بعد دوباره امتحان کنید.',
      over_email_send_rate_limit: 'تعداد درخواست‌های ارسال ایمیل زیاد بود؛ چند دقیقه بعد دوباره امتحان کنید.',
      validation_failed: 'اطلاعات واردشده معتبر نیست.',
      otp_expired: 'پیوند منقضی شده است؛ دوباره درخواست دهید.',
      same_password: 'رمز عبور جدید باید با رمز فعلی متفاوت باشد.',
      session_not_found: 'نشست شما منقضی شده است؛ دوباره وارد شوید.',
      not_authenticated: 'ابتدا وارد حساب کاربری خود شوید.',
      unavailable: 'سرویس حساب کاربری در دسترس نیست؛ صفحه را دوباره بارگذاری کنید.',
      profile_invalid_phone: 'شماره تماس فقط می‌تواند شامل رقم، +، خط تیره و پرانتز باشد.',
      profile_too_long: 'متن واردشده از حد مجاز طولانی‌تر است.'
    };
    if (byCode[code]) return byCode[code];
    if (message.includes('invalid login credentials')) return byCode.invalid_credentials;
    if (message.includes('email not confirmed')) return byCode.email_not_confirmed;
    if (message.includes('failed to fetch') || message.includes('network')) {
      return 'ارتباط با سرور برقرار نشد؛ اتصال اینترنت خود را بررسی کنید.';
    }
    return 'خطایی رخ داد؛ لطفاً دوباره تلاش کنید.';
  }

  async function fetchProfile(user) {
    if (!client || !user) return null;
    const read = await client
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', user.id)
      .maybeSingle();
    if (read.error) {
      console.error('[auth] profile read failed', read.error.code || read.error.message);
      return null;
    }
    if (read.data) return read.data;

    const meta = user.user_metadata || {};
    const created = await client
      .from('profiles')
      .insert({
        id: user.id,
        first_name: String(meta.first_name || '').trim().slice(0, PROFILE_LIMITS.first_name),
        last_name: String(meta.last_name || '').trim().slice(0, PROFILE_LIMITS.last_name)
      })
      .select(PROFILE_COLUMNS)
      .maybeSingle();
    if (created.error) {
      console.error('[auth] profile create failed', created.error.code || created.error.message);
      return null;
    }
    return created.data;
  }

  let sessionSeq = 0;
  async function applySession(session) {
    const seq = ++sessionSeq;
    const user = session ? session.user : null;
    state.session = session || null;
    state.user = user;
    state.profile = null;

    const profile = user ? await fetchProfile(user) : null;
    if (seq !== sessionSeq) return;
    state.profile = profile;
    emit();
  }

  function emit() {
    renderSidebarUser();
    listeners.forEach(fn => {
      try { fn({ user: state.user, profile: state.profile }); }
      catch (err) { console.error('[auth] listener failed', err); }
    });
  }

  async function signIn(email, password) {
    if (!client) return { error: { code: 'unavailable' } };
    const result = await client.auth.signInWithPassword({
      email: String(email || '').trim(),
      password: String(password || '')
    });
    if (result.error) {
      console.error('[auth] signIn failed', result.error.code || result.error.message);
      return { error: result.error };
    }
    await applySession(result.data.session);
    return { error: null, session: result.data.session };
  }

  async function signUp(input) {
    if (!client) return { error: { code: 'unavailable' } };
    const email = String(input.email || '').trim();
    const result = await client.auth.signUp({
      email,
      password: String(input.password || ''),
      options: {
        emailRedirectTo: resolveRedirectUrl(),
        data: {
          first_name: String(input.firstName || '').trim().slice(0, PROFILE_LIMITS.first_name),
          last_name: String(input.lastName || '').trim().slice(0, PROFILE_LIMITS.last_name)
        }
      }
    });
    if (result.error) {
      console.error('[auth] signUp failed', result.error.code || result.error.message);
      return { error: result.error };
    }
    const session = result.data ? result.data.session : null;
    if (session) await applySession(session);
    return { error: null, session, user: result.data ? result.data.user : null };
  }

  async function signOut() {
    if (!client) return { error: { code: 'unavailable' } };
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) console.error('[auth] signOut failed', error.code || error.message);
    await applySession(null);
    return { error: error || null };
  }

  async function requestPasswordReset(email) {
    if (!client) return { error: { code: 'unavailable' } };
    const { error } = await client.auth.resetPasswordForEmail(String(email || '').trim(), {
      redirectTo: resolveRedirectUrl()
    });
    if (error) console.error('[auth] resetPasswordForEmail failed', error.code || error.message);
    return { error: error || null };
  }

  async function setNewPassword(newPassword) {
    if (!client || !state.user) return { error: { code: 'not_authenticated' } };
    const { error } = await client.auth.updateUser({ password: String(newPassword || '') });
    if (error) {
      console.error('[auth] updateUser password failed', error.code || error.message);
      return { error };
    }
    return { error: null };
  }

  async function changePassword(currentPassword, newPassword) {
    if (!client || !state.user || !state.user.email) return { error: { code: 'not_authenticated' } };
    const verify = await client.auth.signInWithPassword({
      email: state.user.email,
      password: String(currentPassword || '')
    });
    if (verify.error) {
      console.error('[auth] current password verification failed', verify.error.code || verify.error.message);
      return { error: verify.error };
    }
    return setNewPassword(newPassword);
  }

  function sanitizeProfileInput(fields) {
    const values = {};
    const source = fields || {};
    for (const key of Object.keys(PROFILE_LIMITS)) {
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
      let value = String(source[key] == null ? '' : source[key]).trim();
      if (key === 'phone') {
        value = toLatinDigits(value).replace(/\s+/g, ' ');
        if (!PHONE_PATTERN.test(value)) return { error: { code: 'profile_invalid_phone' } };
      }
      if (value.length > PROFILE_LIMITS[key]) return { error: { code: 'profile_too_long' } };
      values[key] = value;
    }
    return { values };
  }

  async function updateProfile(fields) {
    if (!client || !state.user) return { error: { code: 'not_authenticated' } };
    const sanitized = sanitizeProfileInput(fields);
    if (sanitized.error) return { error: sanitized.error };

    const updated = await client
      .from('profiles')
      .update(sanitized.values)
      .eq('id', state.user.id)
      .select(PROFILE_COLUMNS)
      .maybeSingle();
    if (updated.error) {
      console.error('[auth] profile update failed', updated.error.code || updated.error.message);
      return { error: updated.error };
    }
    if (updated.data) {
      state.profile = updated.data;
      emit();
      return { error: null, profile: updated.data };
    }

    const inserted = await client
      .from('profiles')
      .insert(Object.assign({ id: state.user.id }, sanitized.values))
      .select(PROFILE_COLUMNS)
      .maybeSingle();
    if (inserted.error) {
      console.error('[auth] profile insert failed', inserted.error.code || inserted.error.message);
      return { error: inserted.error };
    }
    state.profile = inserted.data || null;
    emit();
    return { error: null, profile: state.profile };
  }

  // ===== کارت حساب کاربری در نوار کناری =====
  function displayNameOf(user, profile) {
    const first = profile && profile.first_name ? profile.first_name.trim() : '';
    const last = profile && profile.last_name ? profile.last_name.trim() : '';
    const full = (first + ' ' + last).trim();
    if (full) return full;
    if (user && user.email) return user.email.split('@')[0];
    return '';
  }

  function initialsOf(user, profile) {
    const first = profile && profile.first_name ? profile.first_name.trim() : '';
    const last = profile && profile.last_name ? profile.last_name.trim() : '';
    const source = (first + ' ' + last).trim() || (user && user.email ? user.email.split('@')[0] : '');
    const words = source.split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    return words.slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  }

  function renderSidebarUser() {
    const card = document.getElementById('sidebarUser');
    if (!card) return;
    const avatar = document.getElementById('sidebarUserAvatar');
    const nameEl = document.getElementById('sidebarUserName');
    const subEl = document.getElementById('sidebarUserSub');
    const signedIn = Boolean(state.user);
    card.classList.toggle('signed-in', signedIn);

    if (!signedIn) {
      if (avatar) {
        avatar.textContent = '';
        const icon = document.createElement('span');
        icon.className = 'ic';
        icon.setAttribute('data-icon', 'user-round');
        icon.setAttribute('aria-hidden', 'true');
        avatar.appendChild(icon);
        if (window.Icons && window.Icons.render) window.Icons.render(avatar);
      }
      if (nameEl) nameEl.textContent = 'ورود به حساب کاربری';
      if (subEl) subEl.textContent = 'ثبت‌نام و پروفایل کاربری';
      card.setAttribute('aria-label', 'ورود به حساب کاربری');
      return;
    }

    const name = displayNameOf(state.user, state.profile);
    if (avatar) avatar.textContent = initialsOf(state.user, state.profile) || '؟';
    if (nameEl) nameEl.textContent = name;
    if (subEl) subEl.textContent = state.user.email || '';
    card.setAttribute('aria-label', 'پروفایل کاربری ' + name);
  }

  const Auth = {
    client,
    get currentUser() { return state.user; },
    get currentProfile() { return state.profile; },
    get currentSession() { return state.session; },
    displayNameOf,
    initialsOf,
    resolveRedirectUrl,
    translateError,
    signIn,
    signUp,
    signOut,
    requestPasswordReset,
    changePassword,
    setNewPassword,
    updateProfile,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    ready: Promise.resolve()
  };

  if (client) {
    Auth.ready = client.auth.getSession()
      .then(({ data, error }) => {
        if (error) console.error('[auth] getSession failed', error.code || error.message);
        return applySession(data ? data.session : null);
      })
      .catch(err => { console.error('[auth] init failed', err); });

    // callback درون onAuthStateChange نباید مستقیماً با کلاینت کار کند؛ در تیک بعدی اجرا می‌شود.
    client.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      setTimeout(() => { applySession(session); }, 0);
    });
  }

  window.Auth = Auth;
})();
