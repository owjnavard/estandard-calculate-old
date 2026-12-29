// ============================================
// احراز هویت و پروفایل کاربر (ورود با موبایل و رمز عبور)
// ساخته‌شده روی Supabase Auth و جدول public.profiles
// Supabase Auth ایمیل می‌خواهد؛ موبایل کاربر به ایمیل ثابت
// «<موبایل>@owjnavard.ir» نگاشت می‌شود و کاربر هیچ‌وقت آن را نمی‌بیند.
// ============================================
(function () {
  const cfg = window.SUPABASE_CONFIG || {};
  const MOBILE_EMAIL_DOMAIN = 'owjnavard.ir';
  const PROFILE_COLUMNS = 'id, first_name, mobile, user_type, role, status, national_id, job_title, company, phone, created_at, updated_at';
  const PROFILE_LIMITS = { first_name: 60, national_id: 11, job_title: 80, company: 100, phone: 20 };
  const PHONE_PATTERN = /^[0-9+\-() ]*$/;
  const MOBILE_PATTERN = /^09\d{9}$/;
  const NATIONAL_ID_PATTERN = /^\d{10,11}$/;
  const USER_TYPES = {
    company: 'شرکت طراحی و مونتاژ آسانسور',
    inspector: 'بازرس استاندارد',
    admin: 'مدیر سامانه'
  };
  const ACCOUNT_STATUS = {
    pending: 'در انتظار تایید مدیر',
    approved: 'تایید شده',
    rejected: 'رد شده'
  };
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

  function toLatinDigits(value) {
    return String(value || '')
      .replace(/[۰-۹]/g, d => String(PERSIAN_DIGITS.indexOf(d)))
      .replace(/[٠-٩]/g, d => String(ARABIC_DIGITS.indexOf(d)));
  }

  function normalizeMobile(value) {
    let digits = toLatinDigits(value).replace(/[^0-9]/g, '');
    if (digits.startsWith('0098')) digits = '0' + digits.slice(4);
    else if (digits.startsWith('98') && digits.length === 12) digits = '0' + digits.slice(2);
    else if (digits.startsWith('9') && digits.length === 10) digits = '0' + digits;
    return digits;
  }

  function isValidMobile(mobile) {
    return MOBILE_PATTERN.test(String(mobile || ''));
  }

  function mobileToEmail(mobile) {
    return normalizeMobile(mobile) + '@' + MOBILE_EMAIL_DOMAIN;
  }

  function normalizeNationalId(value) {
    return toLatinDigits(value).replace(/[^0-9]/g, '');
  }

  function userTypeLabel(profile) {
    return USER_TYPES[(profile && profile.user_type) || ''] || '';
  }

  const RPC_ERRORS = [
    'not_authorized', 'not_company', 'invalid_national_id', 'invalid_inspector_name',
    'invalid_elevator', 'inspector_not_found', 'invalid_status', 'cannot_change_admin', 'user_not_found'
  ];

  function rpcErrorCode(error) {
    const message = String(error && error.message ? error.message : '').trim();
    const found = RPC_ERRORS.find(code => message.includes(code));
    return found || (error && error.code ? String(error.code) : 'unknown');
  }

  function translateError(error) {
    if (!error) return '';
    const code = String(error.code || '');
    const message = String(error.message || '').toLowerCase();
    const byCode = {
      invalid_credentials: 'شماره موبایل یا رمز عبور نادرست است.',
      user_already_exists: 'این شماره موبایل قبلاً ثبت شده است؛ از بخش «ورود» وارد شوید.',
      email_exists: 'این شماره موبایل قبلاً ثبت شده است؛ از بخش «ورود» وارد شوید.',
      weak_password: 'رمز عبور انتخابی ضعیف است؛ رمز قوی‌تری انتخاب کنید.',
      over_request_rate_limit: 'تعداد تلاش‌ها زیاد بود؛ کمی بعد دوباره امتحان کنید.',
      validation_failed: 'اطلاعات واردشده معتبر نیست.',
      session_not_found: 'نشست شما منقضی شده است؛ دوباره وارد شوید.',
      not_authenticated: 'ابتدا وارد حساب کاربری خود شوید.',
      unavailable: 'سرویس حساب کاربری در دسترس نیست؛ صفحه را دوباره بارگذاری کنید.',
      invalid_mobile: 'شماره موبایل معتبر نیست؛ نمونه: ۰۹۱۲۳۴۵۶۷۸۹',
      invalid_name: 'نام را وارد کنید.',
      invalid_password: 'رمز عبور را وارد کنید.',
      account_pending: 'حساب شما هنوز توسط مدیر تایید نشده است؛ پس از تایید می‌توانید وارد شوید.',
      account_rejected: 'حساب شما توسط مدیر رد شده است.',
      account_not_found: 'حساب کاربری یافت نشد؛ ابتدا ثبت‌نام کنید.',
      not_authorized: 'شما اجازهٔ این عملیات را ندارید.',
      not_company: 'فقط کاربران شرکت می‌توانند آسانسور را به بازرس منتقل کنند.',
      invalid_national_id: 'شناسه ملی باید ۱۰ یا ۱۱ رقم باشد.',
      invalid_inspector_name: 'نام بازرس را وارد کنید.',
      invalid_elevator: 'اطلاعات آسانسور کامل نیست.',
      inspector_not_found: 'بازرس تاییدشده‌ای با این نام پیدا نشد.',
      invalid_status: 'وضعیت انتخابی معتبر نیست.',
      cannot_change_admin: 'وضعیت حساب مدیر قابل تغییر نیست.',
      user_not_found: 'کاربر موردنظر پیدا نشد.',
      profile_invalid_phone: 'شماره تماس فقط می‌تواند شامل رقم، +، خط تیره و پرانتز باشد.',
      profile_invalid_national_id: 'شناسه ملی باید ۱۰ یا ۱۱ رقم باشد.',
      profile_too_long: 'متن واردشده از حد مجاز طولانی‌تر است.'
    };
    if (byCode[code]) return byCode[code];
    const rpcCode = rpcErrorCode(error);
    if (byCode[rpcCode]) return byCode[rpcCode];
    if (message.includes('invalid login credentials')) return byCode.invalid_credentials;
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
    return read.data || null;
  }

  let sessionSeq = 0;
  async function applySession(session, knownProfile) {
    const seq = ++sessionSeq;
    const user = session ? session.user : null;
    state.session = session || null;
    state.user = user;
    state.profile = null;

    const profile = user ? (knownProfile !== undefined ? knownProfile : await fetchProfile(user)) : null;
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

  async function signIn(mobile, password) {
    if (!client) return { error: { code: 'unavailable' } };
    const normalized = normalizeMobile(mobile);
    if (!isValidMobile(normalized)) return { error: { code: 'invalid_mobile' } };
    const pass = String(password || '');
    if (!pass) return { error: { code: 'invalid_password' } };

    const result = await client.auth.signInWithPassword({
      email: mobileToEmail(normalized),
      password: pass
    });
    if (result.error) {
      console.error('[auth] signIn failed', result.error.code || result.error.message);
      return { error: result.error };
    }

    const profile = await fetchProfile(result.data.user);
    let error = null;
    if (!profile) error = { code: 'account_not_found' };
    else if (profile.status === 'rejected') error = { code: 'account_rejected' };
    else if (profile.status !== 'approved') error = { code: 'account_pending' };

    if (error) {
      await client.auth.signOut({ scope: 'local' });
      await applySession(null);
      return { error };
    }
    await applySession(result.data.session, profile);
    return { error: null, session: result.data.session, profile };
  }

  async function signUp(input) {
    if (!client) return { error: { code: 'unavailable' } };
    const mobile = normalizeMobile(input && input.mobile);
    if (!isValidMobile(mobile)) return { error: { code: 'invalid_mobile' } };
    const firstName = String((input && input.firstName) || '').trim();
    if (!firstName) return { error: { code: 'invalid_name' } };
    const password = String((input && input.password) || '');
    if (password.length < 8) return { error: { code: 'weak_password' } };
    const userType = input && input.userType === 'inspector' ? 'inspector' : 'company';

    const result = await client.auth.signUp({
      email: mobileToEmail(mobile),
      password,
      options: {
        data: {
          first_name: firstName.slice(0, PROFILE_LIMITS.first_name),
          mobile,
          user_type: userType
        }
      }
    });
    if (result.error) {
      console.error('[auth] signUp failed', result.error.code || result.error.message);
      return { error: result.error };
    }
    const user = result.data ? result.data.user : null;
    if (user && Array.isArray(user.identities) && user.identities.length === 0) {
      return { error: { code: 'user_already_exists' } };
    }
    // حساب تازه «در انتظار تایید» است؛ نشست موقتِ ایجادشده بسته می‌شود.
    if (result.data && result.data.session) {
      await client.auth.signOut({ scope: 'local' });
      await applySession(null);
    }
    return { error: null, user };
  }

  async function signOut() {
    if (!client) return { error: { code: 'unavailable' } };
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) console.error('[auth] signOut failed', error.code || error.message);
    await applySession(null);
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

  // ===== مدیریت کاربران (فقط ادمین) =====
  function isAdmin() {
    return Boolean(state.profile && state.profile.role === 'admin' && state.profile.status === 'approved');
  }

  async function listUsers() {
    if (!client) return { error: { code: 'unavailable' }, users: [] };
    const { data, error } = await client
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('[auth] listUsers failed', error.code || error.message);
      return { error, users: [] };
    }
    return { error: null, users: data || [] };
  }

  async function setUserStatus(userId, status) {
    if (!client) return { error: { code: 'unavailable' } };
    if (!['pending', 'approved', 'rejected'].includes(status)) return { error: { code: 'invalid_status' } };
    const { data, error } = await client.rpc('admin_set_user_status', {
      p_user_id: userId,
      p_status: status
    });
    if (error) {
      console.error('[auth] setUserStatus failed', error.code || error.message);
      return { error: { code: rpcErrorCode(error), message: error.message } };
    }
    return { error: null, profile: data };
  }

  async function createUser(input) {
    if (!client) return { error: { code: 'unavailable' } };
    if (!isAdmin()) return { error: { code: 'not_authorized' } };
    const mobile = normalizeMobile(input && input.mobile);
    if (!isValidMobile(mobile)) return { error: { code: 'invalid_mobile' } };
    const firstName = String((input && input.firstName) || '').trim();
    if (!firstName) return { error: { code: 'invalid_name' } };
    const password = String((input && input.password) || '');
    if (password.length < 8) return { error: { code: 'weak_password' } };
    const userType = input && input.userType === 'inspector' ? 'inspector' : 'company';

    // کلاینت موقت: ساخت کاربر نباید نشست ادمین را تغییر دهد.
    const tempClient = window.supabase.createClient(cfg.url, cfg.publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: 'owjnavard-auth-admin-temp'
      }
    });
    const created = await tempClient.auth.signUp({
      email: mobileToEmail(mobile),
      password,
      options: {
        data: {
          first_name: firstName.slice(0, PROFILE_LIMITS.first_name),
          mobile,
          user_type: userType
        }
      }
    });
    if (created.error) {
      console.error('[auth] createUser signUp failed', created.error.code || created.error.message);
      return { error: created.error };
    }
    const newUser = created.data ? created.data.user : null;
    if (!newUser) return { error: { code: 'create_failed' } };
    if (Array.isArray(newUser.identities) && newUser.identities.length === 0) {
      return { error: { code: 'user_already_exists' } };
    }
    if (created.data && created.data.session) {
      await tempClient.auth.signOut({ scope: 'local' });
    }

    const approved = await client.rpc('admin_set_user_status', {
      p_user_id: newUser.id,
      p_status: 'approved'
    });
    if (approved.error) {
      console.error('[auth] createUser approve failed', approved.error.code || approved.error.message);
      return { error: { code: rpcErrorCode(approved.error), message: approved.error.message } };
    }
    return { error: null, profile: approved.data };
  }

  // ===== انتقال آسانسور به بازرس =====
  async function listInspectors() {
    if (!client) return { error: { code: 'unavailable' }, inspectors: [] };
    const { data, error } = await client.rpc('list_inspectors');
    if (error) {
      console.error('[auth] listInspectors failed', error.code || error.message);
      return { error, inspectors: [] };
    }
    return { error: null, inspectors: data || [] };
  }

  async function transferElevator(payload) {
    if (!client || !state.user) return { error: { code: 'not_authenticated' } };
    const input = payload || {};
    const { data, error } = await client.rpc('transfer_elevator', {
      p_national_id: normalizeNationalId(input.nationalId),
      p_inspector_name: String(input.inspectorName || '').trim(),
      p_elevator_name: String(input.elevatorName || '').trim(),
      p_elevator_code: input.elevatorCode ? String(input.elevatorCode).trim() : null,
      p_project_name: input.projectName ? String(input.projectName).trim() : null
    });
    if (error) {
      console.error('[auth] transferElevator failed', error.code || error.message);
      return { error: { code: rpcErrorCode(error), message: error.message } };
    }
    return { error: null, transfer: data };
  }

  async function listTransfers() {
    if (!client) return { error: { code: 'unavailable' }, transfers: [] };
    const { data, error } = await client
      .from('elevator_transfers')
      .select('id, company_id, company_name, inspector_id, national_id, elevator_name, elevator_code, project_name, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('[auth] listTransfers failed', error.code || error.message);
      return { error, transfers: [] };
    }
    return { error: null, transfers: data || [] };
  }

  // ===== پروفایل =====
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
      if (key === 'national_id') {
        value = normalizeNationalId(value);
        if (value && !NATIONAL_ID_PATTERN.test(value)) return { error: { code: 'profile_invalid_national_id' } };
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
    if (!sanitized.values.first_name) return { error: { code: 'invalid_name' } };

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
    state.profile = updated.data || state.profile;
    emit();
    return { error: null, profile: state.profile };
  }

  // ===== کارت حساب کاربری در نوار کناری =====
  function displayNameOf(user, profile) {
    const first = profile && profile.first_name ? profile.first_name.trim() : '';
    if (first) return first;
    const mobile = profile && profile.mobile ? profile.mobile : '';
    if (mobile) return mobile;
    if (user && user.email) return String(user.email).split('@')[0];
    return '';
  }

  function initialsOf(user, profile) {
    const first = profile && profile.first_name ? profile.first_name.trim() : '';
    const source = first || (profile && profile.mobile) || '';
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
    const typeLabel = userTypeLabel(state.profile);
    if (subEl) subEl.textContent = typeLabel || (state.profile && state.profile.mobile) || '';
    card.setAttribute('aria-label', 'پروفایل کاربری ' + name);
  }

  const Auth = {
    client,
    get currentUser() { return state.user; },
    get currentProfile() { return state.profile; },
    get currentSession() { return state.session; },
    isAdmin,
    isApproved() { return Boolean(state.profile && state.profile.status === 'approved'); },
    USER_TYPES,
    ACCOUNT_STATUS,
    normalizeMobile,
    isValidMobile,
    normalizeNationalId,
    userTypeLabel,
    displayNameOf,
    initialsOf,
    translateError,
    signIn,
    signUp,
    signOut,
    changePassword,
    setNewPassword,
    updateProfile,
    listUsers,
    setUserStatus,
    createUser,
    listInspectors,
    transferElevator,
    listTransfers,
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
    // همیشه آخرین نشست ذخیره‌شده خوانده می‌شود تا رویداد قدیمی، نشستِ بسته‌شده را زنده نکند.
    client.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      setTimeout(async () => {
        try {
          const { data } = await client.auth.getSession();
          await applySession(data ? data.session : null);
        } catch (err) {
          console.error('[auth] session sync failed', err);
        }
      }, 0);
    });
  }

  window.Auth = Auth;
})();
