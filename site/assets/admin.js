/* 招生资源库 · 管理后台逻辑
 * 认证：jerrykc.online 统一会话（仅管理员可进入 /admin/，接口由 KC Worker 校验 admin 角色）
 * 数据：KC Worker /api/kc-admin/rest/*（D1 kc_state / kc_media，素材文件存 KV）
 */
(function () {
  'use strict';

  var cloud = null;
  var state = {
    session: null,
    isAdmin: false,
    categories: [],
    resources: [],
    keyword: '',
    catFilter: 'all',
    selected: {},
    settings: {},
    token: ''
  };

  var el = {
    authView: document.getElementById('authView'),
    setupView: document.getElementById('setupView'),
    claimView: document.getElementById('claimView'),
    adminView: document.getElementById('adminView'),
    loginForm: document.getElementById('loginForm'),
    loginAccount: document.getElementById('loginAccount'),
    loginPassword: document.getElementById('loginPassword'),
    showSetupBtn: document.getElementById('showSetupBtn'),
    setupForm: document.getElementById('setupForm'),
    setupAccount: document.getElementById('setupAccount'),
    setupCode: document.getElementById('setupCode'),
    setupPassword: document.getElementById('setupPassword'),
    sendCodeBtn: document.getElementById('sendCodeBtn'),
    setupCancel: document.getElementById('setupCancel'),
    setupError: document.getElementById('setupError'),
    authError: document.getElementById('authError'),
    logoutBtn: document.getElementById('logoutBtn'),
    claimForm: document.getElementById('claimForm'),
    claimCode: document.getElementById('claimCode'),
    claimError: document.getElementById('claimError'),
    claimCancel: document.getElementById('claimCancel'),
    adminStats: document.getElementById('adminStats'),
    tabs: document.querySelectorAll('.tab'),
    panels: {
      resources: document.getElementById('panel-resources'),
      categories: document.getElementById('panel-categories'),
      media: document.getElementById('panel-media'),
      settings: document.getElementById('panel-settings'),
      admins: document.getElementById('panel-admins')
    },
    adminResourceList: document.getElementById('adminResourceList'),
    adminCategoryList: document.getElementById('adminCategoryList'),
    adminList: document.getElementById('adminList'),
    adminSearch: document.getElementById('adminSearch'),
    adminCatFilter: document.getElementById('adminCatFilter'),
    addResourceBtn: document.getElementById('addResourceBtn'),
    addCategoryBtn: document.getElementById('addCategoryBtn'),
    resourceModal: document.getElementById('resourceModal'),
    resourceForm: document.getElementById('resourceForm'),
    resourceModalTitle: document.getElementById('resourceModalTitle'),
    resourceModalClose: document.getElementById('resourceModalClose'),
    resourceCancel: document.getElementById('resourceCancel'),
    resId: document.getElementById('resId'),
    resTitle: document.getElementById('resTitle'),
    resSubtitle: document.getElementById('resSubtitle'),
    resCategory: document.getElementById('resCategory'),
    resParent: document.getElementById('resParent'),
    resTarget: document.getElementById('resTarget'),
    resTag: document.getElementById('resTag'),
    tagOptions: document.getElementById('tagOptions'),
    tagSuggest: document.getElementById('tagSuggest'),
    tagSuggestList: document.getElementById('tagSuggestList'),
    resHideBadge: document.getElementById('resHideBadge'),
    resImage: document.getElementById('resImage'),
    resFullUploadBox: document.getElementById('resFullUploadBox'),
    resFullOnlyInput: document.getElementById('resFullOnlyInput'),
    resFullOnlyBtn: document.getElementById('resFullOnlyBtn'),
    resFullUploadHint: document.getElementById('resFullUploadHint'),
    resFullEditBtn: document.getElementById('resFullOnlyEditBtn'),
    resFullImage: document.getElementById('resFullImage'),
    resGalleryBox: document.getElementById('resGalleryBox'),
    resGalleryInput: document.getElementById('resGalleryInput'),
    resGalleryBtn: document.getElementById('resGalleryBtn'),
    resGalleryHint: document.getElementById('resGalleryHint'),
    resGalleryList: document.getElementById('resGalleryList'),
    resTheme: document.getElementById('resTheme'),
    resThemeSwatches: document.getElementById('resThemeSwatches'),
    resThemeColor: document.getElementById('resThemeColor'),
    resThemeHex: document.getElementById('resThemeHex'),
    resCoverKind: document.getElementById('resCoverKind'),
    resCoverArt: document.getElementById('resCoverArt'),
    resArtBox: document.getElementById('resArtBox'),
    resArtPreview: document.getElementById('resArtPreview'),
    resArtLibrary: document.getElementById('resArtLibrary'),
    resArtUploadBox: document.getElementById('resArtUploadBox'),
    resArtFileInput: document.getElementById('resArtFileInput'),
    resArtUploadBtn: document.getElementById('resArtUploadBtn'),
    resArtClearBtn: document.getElementById('resArtClearBtn'),
    resArtUploadHint: document.getElementById('resArtUploadHint'),
    resArtEditBtn: document.getElementById('resArtEditBtn'),
    resPublished: document.getElementById('resPublished'),
    resPreview: document.getElementById('resPreview'),
    resError: document.getElementById('resError'),
    categoryModal: document.getElementById('categoryModal'),
    categoryForm: document.getElementById('categoryForm'),
    categoryModalTitle: document.getElementById('categoryModalTitle'),
    categoryModalClose: document.getElementById('categoryModalClose'),
    categoryCancel: document.getElementById('categoryCancel'),
    catId: document.getElementById('catId'),
    catName: document.getElementById('catName'),
    catSlug: document.getElementById('catSlug'),
    catIcon: document.getElementById('catIcon'),
    catIconPreview: document.getElementById('catIconPreview'),
    catIconLibrary: document.getElementById('catIconLibrary'),
    catIconUploadBox: document.getElementById('catIconUploadBox'),
    catIconFileInput: document.getElementById('catIconFileInput'),
    catIconUploadBtn: document.getElementById('catIconUploadBtn'),
    catIconClearBtn: document.getElementById('catIconClearBtn'),
    catIconUploadHint: document.getElementById('catIconUploadHint'),
    catIconEditBtn: document.getElementById('catIconEditBtn'),
    resEmoji: document.getElementById('resEmoji'),
    resIconPreview: document.getElementById('resIconPreview'),
    resIconLibrary: document.getElementById('resIconLibrary'),
    resIconUploadBox: document.getElementById('resIconUploadBox'),
    resIconFileInput: document.getElementById('resIconFileInput'),
    resIconUploadBtn: document.getElementById('resIconUploadBtn'),
    resIconClearBtn: document.getElementById('resIconClearBtn'),
    resIconUploadHint: document.getElementById('resIconUploadHint'),
    resIconEditBtn: document.getElementById('resIconEditBtn'),
    catDesc: document.getElementById('catDesc'),
    catOrder: document.getElementById('catOrder'),
    catTheme: document.getElementById('catTheme'),
    catThemeSwatches: document.getElementById('catThemeSwatches'),
    catThemeColor: document.getElementById('catThemeColor'),
    catThemeHex: document.getElementById('catThemeHex'),
    catThemePreview: document.getElementById('catThemePreview'),
    catPreviewRow: document.getElementById('catPreviewRow'),
    catPreviewIcon: document.getElementById('catPreviewIcon'),
    catPreviewName: document.getElementById('catPreviewName'),
    catPreviewCount: document.getElementById('catPreviewCount'),
    catPreviewBar: document.getElementById('catPreviewBar'),
    catPreviewBadge: document.getElementById('catPreviewBadge'),
    catPreviewText: document.getElementById('catPreviewText'),
    catPublished: document.getElementById('catPublished'),
    catError: document.getElementById('catError'),
    catDropZones: document.getElementById('catDropZones'),
    mediaGrid: document.getElementById('mediaGrid'),
    mediaSearch: document.getElementById('mediaSearch'),
    mediaFilter: document.getElementById('mediaFilter'),
    mediaUploadBtn: document.getElementById('mediaUploadBtn'),
    mediaThumbBtn: document.getElementById('mediaThumbBtn'),
    mediaFileInput: document.getElementById('mediaFileInput'),
    mediaDropBox: document.getElementById('mediaDropBox'),
    mediaUploadHint: document.getElementById('mediaUploadHint'),
    mediaCleanBtn: document.getElementById('mediaCleanBtn'),
    catColorPop: document.getElementById('catColorPop'),
    catColorPopTitle: document.getElementById('catColorPopTitle'),
    catColorPopName: document.getElementById('catColorPopName'),
    catColorPopSwatches: document.getElementById('catColorPopSwatches'),
    catColorPopColor: document.getElementById('catColorPopColor'),
    catColorPopHex: document.getElementById('catColorPopHex'),
    catColorPopHint: document.getElementById('catColorPopHint'),
    catColorPopSave: document.getElementById('catColorPopSave'),
    catColorPopCancel: document.getElementById('catColorPopCancel'),
    catColorPopClose: document.getElementById('catColorPopClose'),
    sideAddCategory: document.getElementById('sideAddCategory'),
    genInviteBtn: document.getElementById('genInviteBtn'),
    inviteCode: document.getElementById('inviteCode'),
    inviteError: document.getElementById('inviteError'),
    batchBar: document.getElementById('batchBar'),
    batchCount: document.getElementById('batchCount'),
    batchPublishBtn: document.getElementById('batchPublishBtn'),
    batchHideBtn: document.getElementById('batchHideBtn'),
    batchCategoryBtn: document.getElementById('batchCategoryBtn'),
    batchDeleteBtn: document.getElementById('batchDeleteBtn'),
    batchCancelBtn: document.getElementById('batchCancelBtn'),
    batchCategoryModal: document.getElementById('batchCategoryModal'),
    batchCategoryForm: document.getElementById('batchCategoryForm'),
    batchCategorySelect: document.getElementById('batchCategorySelect'),
    batchCategoryDesc: document.getElementById('batchCategoryDesc'),
    batchCategoryClose: document.getElementById('batchCategoryClose'),
    batchCategoryCancel: document.getElementById('batchCategoryCancel'),
    batchCategoryError: document.getElementById('batchCategoryError'),
    settingsForm: document.getElementById('settingsForm'),
    setTitle: document.getElementById('setTitle'),
    setSubtitle: document.getElementById('setSubtitle'),
    setBanner: document.getElementById('setBanner'),
    bannerPreview: document.getElementById('bannerPreview'),
    bannerEditBtn: document.getElementById('bannerEditBtn'),
    bannerPreviewImg: document.getElementById('bannerPreviewImg'),
    bannerUploadHint: document.getElementById('bannerUploadHint'),
    bannerClearBtn: document.getElementById('bannerClearBtn'),
    setLogo: document.getElementById('setLogo'),
    setLogoPreview: document.getElementById('setLogoPreview'),
    setLogoLibrary: document.getElementById('setLogoLibrary'),
    setLogoUploadBox: document.getElementById('logoUploadBox'),
    setLogoFileInput: document.getElementById('logoFileInput'),
    setLogoUploadBtn: document.getElementById('logoUploadBtn'),
    setLogoClearBtn: document.getElementById('logoClearBtn'),
    setLogoUploadHint: document.getElementById('logoUploadHint'),
    setLogoEditBtn: document.getElementById('logoEditBtn'),
    setAllChip: document.getElementById('setAllChip'),
    setAllChipPreview: document.getElementById('setAllChipPreview'),
    setAllChipLibrary: document.getElementById('setAllChipLibrary'),
    setAllChipUploadBox: document.getElementById('allChipUploadBox'),
    setAllChipFileInput: document.getElementById('allChipFileInput'),
    setAllChipUploadBtn: document.getElementById('allChipUploadBtn'),
    setAllChipClearBtn: document.getElementById('allChipClearBtn'),
    setAllChipUploadHint: document.getElementById('allChipUploadHint'),
    setAllChipEditBtn: document.getElementById('allChipEditBtn'),
    setFooter: document.getElementById('setFooter'),
    settingsError: document.getElementById('settingsError'),
    toast: document.getElementById('toast')
  };

  /* ── 工具 ─────────────────────────────────────────── */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.hidden = true; }, 2600);
  }

  function showError(node, message) {
    node.textContent = message;
    node.hidden = false;
  }

  function hideError(node) {
    node.hidden = true;
    node.textContent = '';
  }

  function themeClass(theme) {
    return { indigo: '', mint: 'tag-mint', amber: 'tag-amber', blossom: 'tag-blossom', slate: 'tag-slate' }[theme] || '';
  }

  /** 解析主题为 { main, soft, text }，兼容旧主题名与十六进制色值 */
  function themeOf(theme) {
    if (window.WBPalette) return WBPalette.resolve(theme);
    return { main: '#4f46e5', soft: '#eceefd', text: '#1e1b4b', onSoft: '#ffffff' };
  }

  /**
   * 封面地址解析：
   * - cover_kind = 'dynamic' → 按当前主题实时生成 SVG 封面
   * - 其余 → 站内路径 / 外部网址 / dbimg 数据库图片
   */
  function adminCoverSrc(r) {
    if (r && r.cover_kind === 'dynamic' && window.WBCover) {
      return WBCover.toDataURI({
        title: r.title,
        subtitle: r.subtitle,
        tag: r.tag,
        art: resolveAdminImage(r.cover_art || r.emoji, true) || (r.cover_art || r.emoji),
        palette: themeOf(r.theme)
      });
    }
    return resolveAdminImage(r ? r.image_url : '');
  }

  /** 主题色的行内样式变量 */
  function themeVars(theme) {
    var p = themeOf(theme);
    return ' style="--card-accent:' + escapeHtml(p.main) +
      ';--card-accent-soft:' + escapeHtml(p.soft) +
      ';--card-accent-text:' + escapeHtml(p.text) + '"';
  }

  /** 图标既可能是图片路径、数据库图片(dbimg)，也可能是 emoji，统一渲染 */
  function iconMarkup(icon, cls) {
    if (!icon) return '<span class="' + (cls || 'icon-emoji') + '">📁</span>';
    var v = String(icon).trim();
    var klass = cls || 'icon-img';
    // 数据库图片：直接用同源媒体路由，避免把大段 base64 重复写进 DOM
    if (v.indexOf('dbimg:') === 0) {
      var mid = v.slice(6);
      return '<img class="' + klass + '" src="/media/thumb/' + escapeHtml(mid) + '.webp" alt="" loading="lazy" ' +
        'onerror="this.parentNode.innerHTML=\'<span class=' + klass + '>🖼️</span>\'">';
    }
    var isImage = /^(https?:)?\/\//.test(v) || /\.(png|jpe?g|gif|svg|webp)(\?|$)/i.test(v);
    if (isImage) {
      return '<img class="' + klass + '" src="' + escapeHtml(v) + '" alt="" loading="lazy">';
    }
    return '<span class="' + (cls || 'icon-emoji') + '">' + escapeHtml(v) + '</span>';
  }

  /** 可选图标清单，供管理员在弹窗中挑选 */
  var ICON_LIBRARY = [
    { value: 'assets/icons/num1.png', label: '数字 1' },
    { value: 'assets/icons/num2.png', label: '数字 2' },
    { value: 'assets/icons/num3.png', label: '数字 3' },
    { value: 'assets/icons/num4.png', label: '数字 4' },
    { value: 'assets/icons/num5.png', label: '数字 5' },
    { value: 'assets/icons/num6.png', label: '数字 6' },
    { value: 'assets/icons/mascot.png', label: '大喇叭机器人' },
    { value: 'assets/icons/robot.png', label: '卡通机器人' },
    { value: 'assets/icons/coder.png', label: '编程小人' },
    { value: '🎯', label: '靶心' },
    { value: '💬', label: '对话' },
    { value: '🏆', label: '奖杯' },
    { value: '👩‍🏫', label: '老师' },
    { value: '🎓', label: '学位帽' },
    { value: '🤖', label: '机器人' },
    { value: '📚', label: '书本' },
    { value: '🎬', label: '场记板' },
    { value: '🗺️', label: '地图' },
    { value: '📅', label: '日历' },
    { value: '⭐', label: '星星' }
  ];

  function iconOptionsHTML(selected) {
    return ICON_LIBRARY.map(function (i) {
      var isImage = /\.(png|jpe?g|gif|svg|webp)$/i.test(i.value);
      var preview = isImage
        ? '<img src="' + escapeHtml(i.value) + '" alt="">'
        : '<span class="lib-emoji">' + escapeHtml(i.value) + '</span>';
      return '<button class="icon-opt' + (selected === i.value ? ' is-active' : '') +
        '" type="button" data-icon="' + escapeHtml(i.value) + '" title="' + escapeHtml(i.label) + '">' +
        preview + '</button>';
    }).join('');
  }

  function catBySlug(slug) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].slug === slug) return state.categories[i];
    }
    return null;
  }

  /* ── 管理接口 ───────────────────────────────────────── */
  var API_BASE = '/api/kc-admin/rest/';

  function initCloud() {
    /* 统一登录：认证由主域会话 + KC Worker 负责，不再加载 WorkBuddy SDK */
  }

  /**
   * 调用云数据库 RPC。
   * 管理员写操作走 admin_exec / admin_exec2，函数内部校验会话令牌。
   * 网关偶发 5xx（如 502 bad gateway）对只读接口自动重试；写操作不重试以防重复执行。
   */
  var RETRYABLE_RPCS = {
    admin_token_valid: 1,
    admin_read_all: 1,
    admin_media_list: 1,
    media_public_read: 1,
    media_public_read_thumbs: 1,
    media_public_read_full: 1
  };

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  async function rpc(fn, body) {
    var attempts = RETRYABLE_RPCS[fn] ? 3 : 1;
    var lastErr = null;
    for (var i = 0; i < attempts; i++) {
      var res;
      try {
        res = await fetch(API_BASE + 'rpc/' + fn, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body || {})
        });
      } catch (netErr) {
        lastErr = new Error('网络异常，请检查连接后重试');
        if (i + 1 < attempts) { await sleep(400 * (i + 1)); continue; }
        throw lastErr;
      }
      var text = await res.text();
      // 网关 5xx：只读接口等待后重试，写操作直接抛错（不能确认服务端是否已执行）
      if (res.status >= 500) {
        lastErr = new Error('服务繁忙（' + res.status + '），请稍后重试');
        if (RETRYABLE_RPCS[fn] && i + 1 < attempts) { await sleep(400 * (i + 1)); continue; }
        throw lastErr;
      }
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error('服务响应异常（' + res.status + '）');
      }
    }
    throw lastErr || new Error('请求失败，请重试');
  }

  /** 读取数据表（公开只读部分，管理员用 admin_read_all） */
  async function selectRows(table, columns, extra) {
    var q = new URLSearchParams({ select: columns });
    if (extra) {
      Object.keys(extra).forEach(function (k) { q.set(k, extra[k]); });
    }
    var res = await fetch(API_BASE + table + '?' + q.toString(), {
      headers: {}
    });
    var text = await res.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      return [];
    }
  }

  /* ── 数据加载 ─────────────────────────────────────── */
  async function loadData() {
    var all = await rpc('admin_read_all', { p_token: state.token });
    if (!all.ok) {
      throw new Error(all.error || '读取失败');
    }
    state.resources = all.resources || [];
    state.categories = all.categories || [];
    state.adminList = all.admins || [];
  }

  async function loadAdmins() {
    return state.adminList || [];
  }

  /* ── 认证（账号密码 + 自建会话令牌）──────────────── */
  function saveToken(token) {
    state.token = token || '';
    try {
      if (token) sessionStorage.setItem('admin_token', token);
      else sessionStorage.removeItem('admin_token');
    } catch (e) { /* 忽略存储异常 */ }
  }

  function loadToken() {
    try { return sessionStorage.getItem('admin_token') || ''; } catch (e) { return ''; }
  }

  async function checkAdminStatus() {
    if (!state.token) {
      state.isAdmin = false;
      return;
    }
    // 校验失败分两种：服务异常（抛错给上层提示重试）与确实无有效会话（isAdmin=false）
    var res = await rpc('admin_token_valid', { p_token: state.token });
    state.isAdmin = res === true;
  }

  function showView(name) {
    el.authView.hidden = name !== 'auth';
    el.setupView.hidden = name !== 'setup';
    el.claimView.hidden = name !== 'claim';
    el.adminView.hidden = name !== 'admin';
    el.logoutBtn.hidden = name !== 'admin' && name !== 'claim';
  }

  /** 账号统一按手机号处理 */
  function normalizeAccount(raw) {
    return String(raw || '').replace(/[^0-9]/g, '');
  }

  async function handleSignedIn(session) {
    state.session = session;
    if (!session) {
      state.isAdmin = false;
      showView('auth');
      return;
    }
    try {
      await checkAdminStatus();
    } catch (err) {
      // 网关抖动：保留令牌，留在登录页提示重试，不误判为"无权限"
      showError(el.authError, (err && err.message) || '服务繁忙，请稍后重试。');
      showView('auth');
      return;
    }
    if (state.isAdmin) {
      showView('admin');
      await refresh();
      return;
    }
    showView('claim');
  }

  /* ── 账号密码登录 ─────────────────────────────────── */
  el.loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.authError);
    var account = normalizeAccount(el.loginAccount.value);
    var password = el.loginPassword.value;
    if (!account) {
      showError(el.authError, '请输入账号。');
      return;
    }
    if (!password) {
      showError(el.authError, '请输入密码。');
      return;
    }
    var btn = el.loginForm.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = '登录中…';
    try {
      var res = await rpc('admin_login', { p_account: account, p_password: password });
      if (!res || !res.ok) {
        showError(el.authError, (res && res.error) || '账号或密码不正确。');
        return;
      }
      saveToken(res.token);
      state.lastLoginPhone = account;
      el.loginPassword.value = '';
      await handleSignedIn({ user: { id: account } });
    } catch (err) {
      showError(el.authError, (err && err.message) || '登录失败，请重试。');
    } finally {
      btn.disabled = false;
      btn.textContent = '登录';
    }
  });

  /* ── 首次设置账号密码（短信验证建号）────────────── */
  var pendingSetup = null;

  // 管理员账号由应用创建者指定
  var ADMIN_ACCOUNT = '15827242472';

  el.showSetupBtn.addEventListener('click', function () {
    hideError(el.authError);
    hideError(el.setupError);
    el.setupAccount.value = el.loginAccount.value || ADMIN_ACCOUNT;
    showView('setup');
    el.setupAccount.focus();
  });

  el.setupCancel.addEventListener('click', function () {
    hideError(el.setupError);
    showView('auth');
    el.loginAccount.focus();
  });

  el.sendCodeBtn.addEventListener('click', async function () {
    hideError(el.setupError);
    var phone = normalizeAccount(el.setupAccount.value);
    if (!/^1\d{10}$/.test(phone)) {
      showError(el.setupError, '请输入正确的 11 位手机号。');
      return;
    }
    el.sendCodeBtn.disabled = true;
    el.sendCodeBtn.textContent = '发送中…';
    try {
      var sent = await cloud.auth.sendOtp({ phone: phone });
      if (sent.error) {
        showError(el.setupError, sent.error.message || '验证码发送失败，请重试。');
        return;
      }
      pendingSetup = {
        phone: phone,
        verificationId: sent.data.verificationId,
        isExistingUser: sent.data.isExistingUser
      };
      el.setupCode.value = '';
      el.setupCode.focus();
      toast('验证码已发送');
    } catch (err) {
      showError(el.setupError, (err && err.message) || '验证码发送失败，请重试。');
    } finally {
      el.sendCodeBtn.disabled = false;
      el.sendCodeBtn.textContent = '获取验证码';
    }
  });

  el.setupForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.setupError);
    var phone = normalizeAccount(el.setupAccount.value);
    var code = el.setupCode.value.trim();
    var password = el.setupPassword.value;

    if (!/^1\d{10}$/.test(phone)) {
      showError(el.setupError, '请输入正确的 11 位手机号。');
      return;
    }
    if (!code) {
      showError(el.setupError, '请输入短信验证码。');
      return;
    }
    if (password.length < 8) {
      showError(el.setupError, '密码至少 8 位。');
      return;
    }
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      showError(el.setupError, '密码需同时包含字母和数字。');
      return;
    }
    if (!pendingSetup || pendingSetup.phone !== phone) {
      showError(el.setupError, '请先为当前手机号获取验证码。');
      return;
    }

    var btn = el.setupForm.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = '提交中…';
    try {
      // 新账号在验证时携带密码完成注册；已有账号不重复设置密码
      var completed = await cloud.auth.verifyOtp({
        phone: pendingSetup.phone,
        verificationId: pendingSetup.verificationId,
        isExistingUser: pendingSetup.isExistingUser,
        token: code,
        password: pendingSetup.isExistingUser ? undefined : password
      });
      if (completed.error) {
        showError(el.setupError, completed.error.message || '验证失败，请重试。');
        return;
      }
      pendingSetup = null;
      state.lastLoginPhone = phone;
      el.setupPassword.value = '';
      el.loginAccount.value = phone;
      await handleSignedIn(completed.data);
    } catch (err) {
      showError(el.setupError, (err && err.message) || '设置失败，请重试。');
    } finally {
      btn.disabled = false;
      btn.textContent = '完成设置并登录';
    }
  });

  el.logoutBtn.addEventListener('click', function () {
    location.href = '/logout';
  });

  el.claimCancel.addEventListener('click', async function () {
    saveToken('');
    state.session = null;
    showView('auth');
  });

  el.claimForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.claimError);
    var code = el.claimCode.value.trim();
    if (!code) return;
    try {
      var res = await rpc('claim_admin', { p_code: code });
      if (!res || res !== true) {
        showError(el.claimError, '开通码不正确，请向管理员确认。');
        return;
      }
      showView('admin');
      await refresh();
      toast('已激活管理员权限');
    } catch (err) {
      showError(el.claimError, (err && err.message) || '激活失败，请重试。');
    }
  });

  /* ── 图片编辑器初始化 ─────────────────────────────── */
  if (window.WBImageEditor) {
    WBImageEditor.bind();
  }

  /* ── Tabs ─────────────────────────────────────────── */
  el.tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      el.tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
      Object.keys(el.panels).forEach(function (key) {
        el.panels[key].hidden = key !== tab.dataset.tab;
      });
      if (tab.dataset.tab === 'admins') refreshAdmins();
      if (tab.dataset.tab === 'media') loadMediaList();
    });
  });

  /** 统计 RPC 返回的受影响行数（ids 可能为对象或数组） */
  function countRows(result, fallback) {
    if (result == null) return fallback;
    if (Array.isArray(result)) return result.length;
    if (typeof result === 'object') return Object.keys(result).length;
    return fallback;
  }

  /* ── 拖拽排序 + 跨分类拖放 ───────────────────────── */
  /* 原实现用 e.target.closest('.drag-handle') 判断拖拽来源，
   * 但 draggable 设在整行上，dragstart 的 target 始终是行本身，
   * 条件永远不成立，拖拽被 preventDefault 直接掐死。
   * 现改为：用 mousedown 记录真实按下的元素，再据此判定来源。 */
  var dragState = {
    id: null,
    kind: null,          // 'resources' | 'categories'
    fromHandle: false,
    container: null,
    mode: 'before'       // 'before' | 'after' | 'into'（资源树：落点中部=成为子项）
  };

  function bindDragSort(container, kind) {
    if (!container) return;

    // 记录按下的是否为手柄（dragstart 时已拿不到原始目标）
    container.addEventListener('mousedown', function (e) {
      var handle = e.target.closest('.drag-handle');
      dragState.fromHandle = !!handle;
    });
    container.addEventListener('touchstart', function (e) {
      var handle = e.target.closest('.drag-handle');
      dragState.fromHandle = !!handle;
    }, { passive: true });

    container.addEventListener('dragstart', function (e) {
      var row = e.target.closest('.admin-row');
      if (!row) return;

      // 只允许从手柄发起；若按住整行则放行整行拖动（移动端更好用）
      dragState.id = Number(row.dataset.id);
      dragState.kind = kind;
      dragState.container = container;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      try {
        e.dataTransfer.setData('text/plain', String(dragState.id));
      } catch (err) { /* 某些浏览器限制 */ }
    });

    container.addEventListener('dragend', function () {
      container.querySelectorAll('.admin-row').forEach(function (r) {
        r.classList.remove('dragging', 'drop-target', 'drop-target-before', 'drop-target-after', 'drop-into');
      });
      dragState.id = null;
      dragState.container = null;
      dragState.fromHandle = false;
    });

    container.addEventListener('dragover', function (e) {
      if (dragState.id == null || dragState.kind !== kind) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      var row = e.target.closest('.admin-row');
      container.querySelectorAll('.admin-row').forEach(function (r) {
        r.classList.remove('drop-target', 'drop-target-before', 'drop-target-after', 'drop-into');
      });
      if (!row || Number(row.dataset.id) === dragState.id) return;
      var box = row.getBoundingClientRect();
      var offset = e.clientY - box.top;
      var ratio = offset / box.height;
      if (kind === 'resources') {
        // 资源树：上 28% 排前 / 下 28% 排后 / 中间成为子项
        if (ratio < 0.28) { dragState.mode = 'before'; row.classList.add('drop-target-before'); }
        else if (ratio > 0.72) { dragState.mode = 'after'; row.classList.add('drop-target-after'); }
        else { dragState.mode = 'into'; row.classList.add('drop-into'); }
      } else {
        dragState.mode = ratio < 0.5 ? 'before' : 'after';
        row.classList.add(dragState.mode === 'before' ? 'drop-target-before' : 'drop-target-after');
      }
    });

    container.addEventListener('drop', async function (e) {
      if (dragState.id == null || dragState.kind !== kind) return;
      e.preventDefault();
      var row = e.target.closest('.admin-row');
      if (!row) return;
      var targetId = Number(row.dataset.id);
      if (targetId === dragState.id) return;

      container.querySelectorAll('.admin-row').forEach(function (r) {
        r.classList.remove('drop-target', 'drop-target-before', 'drop-target-after', 'drop-into');
      });

      var srcId = dragState.id;
      if (kind === 'resources' && dragState.mode === 'into') {
        // 成为目标的子项（数据库带防环校验）
        try {
          var rep = await rpc('admin_exec', {
            p_token: state.token, p_table: 'resources', p_op: 'reparent',
            p_payload: { id: srcId, parent_id: targetId }
          });
          if (!rep || !rep.ok) { toast((rep && rep.error) || '移动失败'); await refresh(); return; }
          // 自动展开目标，方便看到新子项
          state.collapsed[targetId] = false;
          toast('已移入「' + (resourceById(targetId) || {}).title + '」下');
          await refresh();
        } catch (err) {
          toast((err && err.message) || '移动失败');
          await refresh();
        }
        return;
      }
      var after = dragState.mode === 'after';
      persistOrder(kind, srcId, targetId, after);
    });
  }

  /* ── 分类导航（可拖放目标 + 点击筛选 + 就地改色）───── */
  function renderCatDropZones() {
    var zones = state.categories.map(function (c) {
      var count = state.resources.filter(function (r) { return r.category_slug === c.slug; }).length;
      var p = themeOf(c.theme);
      var active = state.catFilter === c.slug;
      return '<div class="drop-zone' + (active ? ' is-active' : '') + '" data-slug="' + escapeHtml(c.slug) + '" ' +
        'style="--zone-accent:' + escapeHtml(p.main) + ';--zone-soft:' + escapeHtml(p.soft) + ';' +
        '--zone-text:' + escapeHtml(p.text) + '">' +
        '<span class="drop-zone-icon" style="background:' + escapeHtml(p.soft) + '">' +
          iconMarkup(c.icon, 'drop-zone-img') + '</span>' +
        '<span class="drop-zone-name" title="' + escapeHtml(c.name) + '">' + escapeHtml(c.name) + '</span>' +
        '<span class="drop-zone-count">' + count + '</span>' +
        '<button class="drop-zone-paint" type="button" data-act="paint" data-slug="' + escapeHtml(c.slug) + '" ' +
          'title="修改「' + escapeHtml(c.name) + '」的配色" aria-label="修改配色">' +
          '<span class="drop-zone-paint-dot" style="background:' + escapeHtml(p.main) + '"></span></button>' +
        '<button class="drop-zone-del" type="button" data-act="del" data-id="' + c.id + '" ' +
          'title="删除「' + escapeHtml(c.name) + '」" aria-label="删除分类">✕</button>' +
        '</div>';
    }).join('');
    el.catDropZones.innerHTML = zones +
      '<div class="drop-zone drop-zone-all" data-slug="">' +
      '<span class="drop-zone-icon">📚</span>' +
      '<span class="drop-zone-name">未分类</span>' +
      '<span class="drop-zone-count">' +
        state.resources.filter(function (r) { return !r.category_slug || !catBySlug(r.category_slug); }).length +
      '</span></div>';

    // 新增分类后自动滚动到它，避免长列表里看不到刚建好的分类
    var focusSlug = state.focusCatSlug;
    if (focusSlug) {
      state.focusCatSlug = '';
      var target = el.catDropZones.querySelector('.drop-zone[data-slug="' + focusSlug + '"]');
      if (target) {
        target.classList.add('is-new');
        requestAnimationFrame(function () {
          target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
      }
    }
  }

  /* ── 分类配色浮层：在侧栏就地改色 + 实时预览 ───────── */
  var colorPop = {
    slug: '',
    origin: '',
    current: '',
    name: '',
    draft: {}
  };

  /**
   * 打开分类配色浮层。
   * 预览同时作用于：侧栏分类项、资源列表里的分类标签、前台效果。
   */
  function openColorPopover(slug) {
    var cat = catBySlug(slug);
    if (!cat) return;
    var p = themeOf(cat.theme);

    colorPop.slug = slug;
    colorPop.origin = p.main;
    colorPop.current = p.main;
    colorPop.name = cat.name || '';
    colorPop.draft = {};

    el.catColorPopTitle.textContent = '「' + cat.name + '」配色';
    el.catColorPopName.value = cat.name || '';
    el.catColorPopHex.value = p.main;
    el.catColorPopColor.value = /^#[0-9a-f]{6}$/i.test(p.main) ? p.main : '#4f46e5';
    el.catColorPopHint.textContent = '改动会即时预览，确认后保存';

    // 复用统一色板
    if (!el.catColorPopSwatches.dataset.ready) {
      el.catColorPopSwatches.innerHTML = (window.WBPalette ? WBPalette.list() : []).map(function (s) {
        return '<button class="color-swatch" type="button" data-color="' + s.main + '" ' +
          'style="--sw:' + s.main + ';--sw-soft:' + s.soft + '" title="' + escapeHtml(s.name) + '">' +
          '<span class="color-swatch-dot"></span></button>';
      }).join('');
      el.catColorPopSwatches.dataset.ready = '1';

      el.catColorPopSwatches.addEventListener('click', function (e) {
        var btn = e.target.closest('.color-swatch');
        if (!btn) return;
        applyColorDraft(btn.dataset.color);
      });
      el.catColorPopColor.addEventListener('input', function () {
        applyColorDraft(el.catColorPopColor.value);
      });
      el.catColorPopHex.addEventListener('input', function () {
        var v = String(el.catColorPopHex.value || '').trim();
        if (/^#[0-9a-f]{6}$/i.test(v)) applyColorDraft(v);
      });
    }

    syncColorDraftSwatches(p.main);
    el.catColorPop.hidden = false;
    // 把浮层挪到被编辑项的正下方，用户可同时看到分类项与配色面板
    var zone = el.catDropZones.querySelector('.drop-zone[data-slug="' + slug + '"]');
    if (zone && zone.parentNode) {
      zone.parentNode.insertBefore(el.catColorPop, zone.nextSibling);
    }
    previewCategoryColor(slug, p.main);
    // 确保面板整体可见（分类项在列表靠后时需滚动）
    requestAnimationFrame(function () {
      var rect = el.catColorPop.getBoundingClientRect();
      var vh = window.innerHeight;
      if (rect.bottom > vh - 8) {
        el.catColorPop.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  /** 归一化色值并应用预览 */
  function applyColorDraft(raw) {
    var v = String(raw || '').trim().toLowerCase();
    if (v.length === 4 && /^#[0-9a-f]{3}$/.test(v)) {
      v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    }
    if (!/^#[0-9a-f]{6}$/.test(v)) return;
    // 存校正后的稳定值，避免二次校正跳变
    var corrected = themeOf(v).main;
    colorPop.current = corrected;
    el.catColorPopHex.value = corrected;
    el.catColorPopColor.value = corrected;
    syncColorDraftSwatches(corrected);
    previewCategoryColor(colorPop.slug, corrected);
  }

  function syncColorDraftSwatches(color) {
    el.catColorPopSwatches.querySelectorAll('.color-swatch').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.color.toLowerCase() === color.toLowerCase());
    });
  }

  /** 把颜色就地应用到页面各处，形成所见即所得的预览 */
  function previewCategoryColor(slug, color) {
    var p = themeOf(color);
    colorPop.draft[slug] = p.main;

    // 侧栏分类项
    var zone = el.catDropZones.querySelector('.drop-zone[data-slug="' + slug + '"]');
    if (zone) {
      zone.style.setProperty('--zone-accent', p.main);
      zone.style.setProperty('--zone-soft', p.soft);
      zone.style.setProperty('--zone-text', p.text);
      var icon = zone.querySelector('.drop-zone-icon');
      if (icon) icon.style.background = p.soft;
      var dot = zone.querySelector('.drop-zone-paint-dot');
      if (dot) dot.style.background = p.main;
    }

    // 资源列表里该分类的标签
    el.adminResourceList.querySelectorAll('.tag[data-cat-slug="' + slug + '"]').forEach(function (t) {
      t.style.background = p.soft;
      t.style.color = p.text;
    });
  }

  /** 改名实时预览：同步侧栏名称与资源列表标签文字 */
  function previewCategoryName(slug, name) {
    var zone = el.catDropZones.querySelector('.drop-zone[data-slug="' + slug + '"]');
    if (zone) {
      var zname = zone.querySelector('.drop-zone-name');
      if (zname) zname.textContent = name;
    }
    // 资源列表标签里的分类名（保留图标）
    el.adminResourceList.querySelectorAll('.tag-cat[data-cat-slug="' + slug + '"]').forEach(function (t) {
      var icon = t.querySelector('.tag-icon');
      var iconHtml = icon ? icon.outerHTML : '';
      t.innerHTML = iconHtml + ' ' + escapeHtml(name);
    });
    el.catColorPopTitle.textContent = '「' + name + '」配色';
  }

  /** 恢复到改动前的状态（取消时用） */
  function revertCategoryColor(slug, color, name) {
    previewCategoryColor(slug, color);
    if (name != null) previewCategoryName(slug, name);
    delete colorPop.draft[slug];
  }

  /** 浮层为侧栏内联面板，无需视口定位 */
  function positionColorPopover() {
    // 内联展开，无需定位
  }

  function closeColorPopover() {
    // 取消未保存的改动
    if (colorPop.slug) {
      var cat = catBySlug(colorPop.slug);
      revertCategoryColor(colorPop.slug, colorPop.origin,
        cat ? (cat.name || '') : colorPop.name);
    }
    el.catColorPop.hidden = true;
    // 移回侧栏容器，避免下次 renderCatDropZones 时丢失节点
    if (el.catDropZones && el.catDropZones.parentNode) {
      el.catDropZones.parentNode.insertBefore(el.catColorPop, el.catDropZones.nextSibling);
    }
    colorPop.slug = '';
    colorPop.draft = {};
  }

  /** 保存分类配色与名称 */
  async function saveCategoryColor(slug, color) {
    var cat = catBySlug(slug);
    if (!cat) return;
    var newName = String(el.catColorPopName.value || '').trim() || cat.name;
    try {
      var upd = await rpc('admin_exec', {
        p_token: state.token,
        p_table: 'categories',
        p_op: 'update',
        p_payload: {
          id: cat.id,
          name: newName,
          icon: cat.icon,
          description: cat.description,
          theme: color,
          sort_order: cat.sort_order,
          is_published: cat.is_published,
          updated_at: new Date().toISOString()
        }
      });
      if (!upd || !upd.ok) {
        toast((upd && upd.error) || '保存失败，请重试');
        return;
      }
      toast('「' + newName + '」已更新');
      el.catColorPop.hidden = true;
      colorPop.slug = '';
      colorPop.draft = {};
      await refresh();
    } catch (err) {
      toast((err && err.message) || '保存失败，请重试');
    }
  }

  el.catColorPopClose.addEventListener('click', closeColorPopover);
  el.catColorPopCancel.addEventListener('click', closeColorPopover);
  el.catColorPopSave.addEventListener('click', function () {
    if (!colorPop.slug) return;
    saveCategoryColor(colorPop.slug, colorPop.current);
  });
  // 改名即时预览
  el.catColorPopName.addEventListener('input', function () {
    if (!colorPop.slug) return;
    var v = String(el.catColorPopName.value || '').trim();
    if (!v) return;
    previewCategoryName(colorPop.slug, v);
  });
  document.addEventListener('click', function (e) {
    if (el.catColorPop.hidden) return;
    if (e.target.closest('#catColorPop')) return;
    if (e.target.closest('.drop-zone-paint')) return;
    if (e.target.closest('.drop-zone-del')) return;
    closeColorPopover();
  });
  window.addEventListener('resize', function () {
    // 内联面板，无需重新定位
  });

  /* ── 素材库 ───────────────────────────────────────── */
  var mediaState = {
    items: [],
    keyword: '',
    filter: 'all'
  };

  /** 加载素材列表 */
  async function loadMediaList() {
    try {
      var res = await rpc('admin_media_list', { p_token: state.token });
      if (!res || !res.ok) {
        mediaState.items = [];
        renderMediaGrid();
        return;
      }
      mediaState.items = res.items || [];
      // 缩略图直接走同源媒体路由（KV），不再整批拉回 base64
      mediaState.items.forEach(function (m) {
        m.dataUrl = '/media/thumb/' + m.id + '.webp';
      });
      renderMediaGrid();
    } catch (err) {
      mediaState.items = [];
      renderMediaGrid();
    }
    // 素材变化后同步刷新所有「从素材库取图标」的选择器（如资源占位图标）
    mediaIconRefreshers.forEach(function (fn) { try { fn(); } catch (e) { /* 忽略单个刷新失败 */ } });
  }

  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }

  function formatDate(s) {
    if (!s) return '';
    var d = new Date(s);
    if (isNaN(d.getTime())) return '';
    function p(n) { return n < 10 ? '0' + n : String(n); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function renderMediaGrid() {
    if (!el.mediaGrid) return;
    var kw = mediaState.keyword.trim().toLowerCase();
    var list = mediaState.items.filter(function (m) {
      if (kw && String(m.name || '').toLowerCase().indexOf(kw) === -1) return false;
      var used = (Number(m.ref_count) || 0) > 0 || !!m.used_in_settings;
      if (mediaState.filter === 'used' && !used) return false;
      if (mediaState.filter === 'unused' && used) return false;
      return true;
    });

    if (!list.length) {
      el.mediaGrid.innerHTML = '<div class="card" style="text-align:center;padding:48px 24px">' +
        '<p style="color:#64748b">' +
        (mediaState.items.length ? '没有匹配的素材' : '还没有上传任何素材，把图片拖到上方区域即可') +
        '</p></div>';
      return;
    }

    el.mediaGrid.innerHTML = list.map(function (m) {
      var used = (Number(m.ref_count) || 0) > 0 || !!m.used_in_settings;
      var refCount = Number(m.ref_count) || 0;
      return '<div class="media-card" data-id="' + m.id + '">' +
        '<div class="media-thumb">' +
          (m.dataUrl
            ? '<img src="' + escapeHtml(m.dataUrl) + '" alt="" loading="lazy">'
            : '<span class="media-thumb-empty">无预览</span>') +
          (used ? '<span class="media-badge">已用 ' + refCount + '</span>' : '<span class="media-badge is-unused">未使用</span>') +
        '</div>' +
        '<div class="media-info">' +
          '<input class="input media-name" type="text" value="' + escapeHtml(m.name || '') + '" ' +
            'data-act="rename" data-id="' + m.id + '" aria-label="素材名称">' +
          '<div class="media-meta">' +
            '<span>' + escapeHtml(m.mime || 'image') + '</span>' +
            '<span>' + formatBytes(m.bytes) + '</span>' +
            '<span>' + escapeHtml(formatDate(m.created_at)) + '</span>' +
          '</div>' +
          '<div class="media-actions">' +
            '<button class="btn btn-sm btn-ghost" type="button" data-act="copy" data-id="' + m.id + '" ' +
              'title="复制素材地址">复制地址</button>' +
            '<button class="btn btn-sm btn-ghost" type="button" data-act="edit-img" data-id="' + m.id + '" ' +
              'title="重新裁剪这张图片">重新裁剪</button>' +
            '<button class="btn btn-sm btn-danger" type="button" data-act="del" data-id="' + m.id + '" ' +
              'title="删除素材">删除</button>' +
          '</div>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  /** 素材库操作 */
  el.mediaGrid.addEventListener('click', async function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var id = Number(btn.dataset.id);
    var act = btn.dataset.act;

    if (act === 'copy') {
      var addr = 'dbimg:' + id;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(addr);
          toast('已复制素材地址：' + addr);
        } else {
          toast('素材地址：' + addr);
        }
      } catch (err) {
        toast('素材地址：' + addr);
      }
      return;
    }

    if (act === 'del') {
      var item = null;
      mediaState.items.forEach(function (m) { if (m.id === id) item = m; });
      var used = item && ((Number(item.ref_count) || 0) > 0 || item.used_in_settings);
      var msg = used
        ? '该素材正被资源或站点设置引用，删除后这些位置会显示为空白。确认删除？'
        : '确认删除该素材？此操作不可撤销。';
      if (!confirm(msg)) return;
      try {
        var del = await rpc('admin_media_exec', {
          p_token: state.token, p_op: 'delete', p_payload: { id: id }
        });
        if (!del || !del.ok) {
          toast((del && del.error) || '删除失败');
          return;
        }
        toast('素材已删除');
        await loadMediaList();
        await loadAdminMedia();
      } catch (err) {
        toast((err && err.message) || '删除失败');
      }
      return;
    }

    if (act === 'edit-img') {
      // 取回原图后重新进入编辑器（列表里只有缩略图）
      var it = null;
      mediaState.items.forEach(function (m) { if (m.id === id) it = m; });
      if (!it) { toast('图片读取失败'); return; }
      try {
        var full = await rpc('media_public_read_full', { p_id: id });
        var d = full && full.data ? full : (full && full[id] ? full[id] : null);
        if (!d || !d.data) { toast('图片读取失败'); return; }
        var blob = await (await fetch('data:' + (d.mime || it.mime || 'image/jpeg') + ';base64,' + d.data)).blob();
        var file = new File([blob], it.name || ('素材-' + id + '.jpg'), { type: d.mime || it.mime || 'image/jpeg' });
        pickAndEdit(file, {
          title: '重新裁剪「' + (it.name || '') + '」',
          ratio: 'free',
          maxSide: 1600,
          onDone: function () {
            toast('已生成新素材');
            loadMediaList();
          },
          onError: function () { toast('图片读取失败'); }
        });
      } catch (err) {
        toast('图片读取失败');
      }
      return;
    }
  });

  // 名称改名（回车或失焦保存）
  el.mediaGrid.addEventListener('change', async function (e) {
    var input = e.target.closest('input[data-act="rename"]');
    if (!input) return;
    var id = Number(input.dataset.id);
    var name = String(input.value || '').trim();
    if (!name) {
      toast('素材名称不能为空');
      await loadMediaList();
      return;
    }
    try {
      var upd = await rpc('admin_media_exec', {
        p_token: state.token, p_op: 'rename', p_payload: { id: id, name: name }
      });
      if (!upd || !upd.ok) {
        toast((upd && upd.error) || '重命名失败');
        return;
      }
      toast('已重命名');
      await loadMediaList();
    } catch (err) {
      toast((err && err.message) || '重命名失败');
    }
  });

  el.mediaSearch.addEventListener('input', function () {
    mediaState.keyword = el.mediaSearch.value || '';
    renderMediaGrid();
  });
  el.mediaFilter.addEventListener('change', function () {
    mediaState.filter = el.mediaFilter.value || 'all';
    renderMediaGrid();
  });

  // 素材库上传（支持多选）
  // 单张：直接上传不弹编辑器；多张：一次确认「逐张裁剪」或「直接全部上传」
  function uploadMediaFiles(files) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) {
      return /^image\//.test(f.type);
    });
    if (!list.length) {
      toast('请选择图片文件');
      return;
    }
    var mode = 'direct';
    if (list.length > 1) {
      mode = confirm('共选择 ' + list.length + ' 张图片。\n\n· 点「确定」：逐张打开裁剪编辑器\n· 点「取消」：跳过裁剪，直接全部上传') ? 'edit' : 'direct';
    }
    var uploaded = 0;
    var total = list.length;
    function next(i) {
      if (i >= total) {
        if (uploaded > 0) {
          el.mediaUploadHint.textContent = '共上传 ' + uploaded + ' 张';
          setTimeout(function () { el.mediaUploadHint.textContent = ''; }, 2400);
          toast('已上传 ' + uploaded + ' 张素材');
          loadMediaList();
        } else {
          toast('未上传任何素材');
        }
        return;
      }
      var advanced = false;
      function advance() { if (!advanced) { advanced = true; next(i + 1); } }
      pickAndEdit(list[i], {
        title: '调整「' + list[i].name + '」',
        ratio: 'free',
        maxSide: 1600,
        direct: mode === 'direct',
        onDone: function () { uploaded++; advance(); },
        onCancel: advance
      });
    }
    next(0);
  }

  el.mediaUploadBtn.addEventListener('click', function () { el.mediaFileInput.click(); });
  el.mediaFileInput.addEventListener('change', function () {
    var files = el.mediaFileInput.files;
    uploadMediaFiles(files);
    el.mediaFileInput.value = '';
  });
  ['dragenter', 'dragover'].forEach(function (evt) {
    el.mediaDropBox.addEventListener(evt, function (e) {
      e.preventDefault(); e.stopPropagation();
      el.mediaDropBox.classList.add('is-dropping');
    });
  });
  ['dragleave', 'drop'].forEach(function (evt) {
    el.mediaDropBox.addEventListener(evt, function (e) {
      e.preventDefault(); e.stopPropagation();
      el.mediaDropBox.classList.remove('is-dropping');
    });
  });
  el.mediaDropBox.addEventListener('drop', function (e) {
    var files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) uploadMediaFiles(files);
  });

  // 为历史素材补缩略图：后台已有会话，逐张取原图生成后写回，不暴露令牌
  el.mediaThumbBtn.addEventListener('click', async function () {
    var pending = mediaState.items.filter(function (m) { return !m.has_thumb; });
    if (!pending.length) { toast('所有素材都已有缩略图'); return; }
    if (!confirm('将为 ' + pending.length + ' 张旧素材生成缩略图（逐张读取原图，完成后首页不再全量拉原图）。继续？')) return;
    var btn = el.mediaThumbBtn;
    var oldText = btn.textContent;
    btn.disabled = true;
    var ok = 0, fail = 0;
    try {
      for (var i = 0; i < pending.length; i++) {
        var m = pending[i];
        btn.textContent = '生成中 ' + (i + 1) + '/' + pending.length;
        el.mediaUploadHint.textContent = '正在处理：' + (m.name || ('素材 ' + m.id));
        try {
          var full = await rpc('media_public_read_full', { p_id: m.id });
          var d = full && full.data ? full : (full && full[m.id] ? full[m.id] : null);
          var b64 = d && d.data;
          if (!b64) { fail++; continue; }
          var thumb = await makeThumb(b64, d.mime || m.mime);
          if (!thumb) { fail++; continue; }
          var set = await rpc('admin_media_set_thumb', {
            p_token: state.token, p_id: m.id, p_thumb: thumb
          });
          if (set && set.ok) ok++; else fail++;
        } catch (e) { fail++; }
      }
      toast('缩略图已生成 ' + ok + ' 张' + (fail ? '，失败 ' + fail + ' 张' : ''));
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
      el.mediaUploadHint.textContent = '';
      await loadMediaList();
    }
  });

  // 清理未使用素材
  el.mediaCleanBtn.addEventListener('click', async function () {
    if (!confirm('将删除所有未被任何资源、分类或站点设置引用的素材，确认继续？')) return;
    try {
      var res = await rpc('admin_media_exec', {
        p_token: state.token, p_op: 'delete_unused', p_payload: {}
      });
      if (!res || !res.ok) {
        toast((res && res.error) || '清理失败');
        return;
      }
      toast('已清理 ' + (res.deleted || 0) + ' 个未使用素材');
      await loadMediaList();
    } catch (err) {
      toast((err && err.message) || '清理失败');
    }
  });

  /** 把资源移动到指定分类 */
  async function moveResourceToCategory(resourceId, slug) {
    var res = await rpc('admin_exec', {
      p_token: state.token,
      p_table: 'resources',
      p_op: 'bulk_category',
      p_payload: { ids: [resourceId], category_slug: slug || null }
    });
    if (!res || !res.ok) {
      toast((res && res.error) || '移动失败，请重试');
      return;
    }
    var cat = slug ? catBySlug(slug) : null;
    toast('已移动到「' + (cat ? cat.name : '未分类') + '」');
    await refresh();
  }

  function bindCatDropZones() {
    if (!el.catDropZones) return;

    el.catDropZones.addEventListener('dragover', function (e) {
      if (dragState.kind !== 'resources' || dragState.id == null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      var zone = e.target.closest('.drop-zone');
      el.catDropZones.querySelectorAll('.drop-zone').forEach(function (z) {
        z.classList.remove('is-over');
      });
      if (zone) zone.classList.add('is-over');
    });

    el.catDropZones.addEventListener('dragleave', function (e) {
      var zone = e.target.closest('.drop-zone');
      if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove('is-over');
    });

    el.catDropZones.addEventListener('drop', function (e) {
      if (dragState.kind !== 'resources' || dragState.id == null) return;
      e.preventDefault();
      var zone = e.target.closest('.drop-zone');
      el.catDropZones.querySelectorAll('.drop-zone').forEach(function (z) {
        z.classList.remove('is-over');
      });
      if (!zone) return;
      var id = dragState.id;
      dragState.id = null;
      moveResourceToCategory(id, zone.dataset.slug || '');
    });

    // 点击分类即筛选资源列表（拖放功能不受影响）
    el.catDropZones.addEventListener('click', async function (e) {
      // 侧栏删除按钮：与「分类管理」页共用同一删除逻辑
      var delBtn = e.target.closest('.drop-zone-del');
      if (delBtn) {
        e.stopPropagation();
        e.preventDefault();
        var delId = Number(delBtn.dataset.id);
        var dc = null;
        for (var i = 0; i < state.categories.length; i++) {
          if (Number(state.categories[i].id) === delId) { dc = state.categories[i]; break; }
        }
        if (dc) await deleteCategory(dc);
        return;
      }
      // 配色按钮优先处理，不触发筛选
      var paintBtn = e.target.closest('.drop-zone-paint');
      if (paintBtn) {
        e.stopPropagation();
        e.preventDefault();
        openColorPopover(paintBtn.dataset.slug || '');
        return;
      }
      var zone = e.target.closest('.drop-zone');
      if (!zone) return;
      var slug = zone.dataset.slug || '';
      // 再点一次当前分类则取消筛选
      state.catFilter = (state.catFilter === slug && slug) ? 'all' : slug;
      el.adminCatFilter.value = state.catFilter;
      renderCatDropZones();
      renderResourceList();
      toast(state.catFilter === 'all' ? '显示全部资源' : '已筛选「' + zoneName(slug) + '」');
    });
  }

  /** 取分类显示名 */
  function zoneName(slug) {
    var c = catBySlug(slug);
    return c ? c.name : '未分类';
  }

  /**
   * 把 sourceId 移动到 targetId 之前/之后，并把受影响条目的 sort_order 连续化后落库。
   * 顺序取自当前列表的可见顺序（受筛选影响时以可见顺序为准）。
   */
  async function persistOrder(kind, sourceId, targetId, after) {
    var container = kind === 'resources' ? el.adminResourceList : el.adminCategoryList;
    var rows = Array.prototype.slice.call(container.querySelectorAll('.admin-row'));

    // 树形模式下只重排「目标所在父级」的兄弟，避免跨层级顺序被打乱
    var scopeRows = rows;
    if (kind === 'resources') {
      var targetRow = rows.filter(function (r) { return Number(r.dataset.id) === targetId; })[0];
      var targetParent = targetRow ? (targetRow.dataset.parent || '') : '';
      scopeRows = rows.filter(function (r) { return (r.dataset.parent || '') === targetParent; });
    }
    var ids = scopeRows.map(function (r) { return Number(r.dataset.id); });

    var from = ids.indexOf(sourceId);
    var to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;

    ids.splice(from, 1);
    var insertAt = after ? to + 1 : to;
    if (from < to) insertAt = after ? to : to;
    ids.splice(insertAt, 0, sourceId);

    // 重新编号为 10,20,30...，保证稳定排序
    var idsArg = ids.map(Number);

    try {
      var res = await rpc('admin_exec', {
        p_token: state.token,
        p_table: kind === 'resources' ? 'resources' : 'categories',
        p_op: 'reorder',
        p_payload: { ids: idsArg }
      });
      if (!res || !res.ok) {
        toast((res && res.error) || '排序保存失败，请重试');
        await refresh();
        return;
      }
      await refresh();
      toast(kind === 'resources' ? '顺序已保存' : '分类顺序已保存');
    } catch (err) {
      toast((err && err.message) || '排序保存失败，请重试');
      await refresh();
    }
  }

  /* ── 批量选择 ─────────────────────────────────────── */
  function selectedIds() {
    return Object.keys(state.selected).filter(function (k) { return state.selected[k]; }).map(Number);
  }

  function updateBatchBar() {
    var n = selectedIds().length;
    el.batchCount.textContent = n;
    el.batchBar.hidden = n === 0;
  }

  function clearSelection() {
    state.selected = {};
    document.querySelectorAll('.row-check').forEach(function (c) { c.checked = false; });
    updateBatchBar();
  }

  /* ── 批量操作 ─────────────────────────────────────── */
  el.adminResourceList.addEventListener('change', function (e) {
    var box = e.target.closest('.row-check');
    if (!box) return;
    var id = Number(box.dataset.check);
    state.selected[id] = box.checked;
    updateBatchBar();
  });

  el.batchCancelBtn.addEventListener('click', clearSelection);

  el.batchPublishBtn.addEventListener('click', function () {
    bulkUpdate({ is_published: true }, '已发布所选资源');
  });

  el.batchHideBtn.addEventListener('click', function () {
    bulkUpdate({ is_published: false }, '已隐藏所选资源');
  });

  async function bulkUpdate(patch, successMsg) {
    var ids = selectedIds();
    if (!ids.length) return;
    try {
      var res = await rpc('admin_exec', {
        p_token: state.token,
        p_table: 'resources',
        p_op: 'bulk_publish',
        p_payload: { ids: ids, is_published: patch.is_published }
      });
      if (!res || !res.ok) {
        toast((res && res.error) || '批量操作失败，请重试');
        return;
      }
      var n = countRows(res.ids, ids.length);
      toast(successMsg + '（' + n + ' 项）');
      clearSelection();
      await refresh();
    } catch (err) {
      toast((err && err.message) || '批量操作失败，请重试');
    }
  }

  el.batchDeleteBtn.addEventListener('click', async function () {
    var ids = selectedIds();
    if (!ids.length) return;
    if (!confirm('确认删除所选的 ' + ids.length + ' 项资源？此操作不可撤销。')) return;
    try {
      var res = await rpc('admin_exec', {
        p_token: state.token,
        p_table: 'resources',
        p_op: 'delete',
        p_payload: { ids: ids }
      });
      if (!res || !res.ok) {
        toast((res && res.error) || '批量删除失败，请重试');
        return;
      }
      var n = countRows(res.ids, ids.length);
      toast('已删除 ' + n + ' 项资源');
      clearSelection();
      await refresh();
    } catch (err) {
      toast((err && err.message) || '批量删除失败，请重试');
    }
  });

  el.batchCategoryBtn.addEventListener('click', function () {
    var ids = selectedIds();
    if (!ids.length) return;
    hideError(el.batchCategoryError);
    el.batchCategorySelect.innerHTML = state.categories.map(function (c) {
      return '<option value="' + escapeHtml(c.slug) + '">' + escapeHtml(c.icon || '') + ' ' + escapeHtml(c.name) + '</option>';
    }).join('');
    el.batchCategoryDesc.textContent = '将所选的 ' + ids.length + ' 项资源移动到指定分类。';
    el.batchCategoryModal.hidden = false;
  });

  el.batchCategoryForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.batchCategoryError);
    var ids = selectedIds();
    if (!ids.length) return;
    var slug = el.batchCategorySelect.value;
    try {
      var res = await rpc('admin_exec', {
        p_token: state.token,
        p_table: 'resources',
        p_op: 'bulk_category',
        p_payload: { ids: ids, category_slug: slug }
      });
      if (!res || !res.ok) {
        showError(el.batchCategoryError, (res && res.error) || '批量改分类失败，请重试。');
        return;
      }
      var n = countRows(res.ids, ids.length);
      el.batchCategoryModal.hidden = true;
      toast('已移动 ' + n + ' 项资源到「' + el.batchCategorySelect.options[el.batchCategorySelect.selectedIndex].text + '」');
      clearSelection();
      await refresh();
    } catch (err) {
      showError(el.batchCategoryError, (err && err.message) || '批量改分类失败，请重试。');
    }
  });

  el.batchCategoryClose.addEventListener('click', function () { el.batchCategoryModal.hidden = true; });
  el.batchCategoryCancel.addEventListener('click', function () { el.batchCategoryModal.hidden = true; });

  /* ── 站点设置 ─────────────────────────────────────── */
  var SETTING_KEYS = {
    title: 'site_title',
    subtitle: 'site_subtitle',
    logo: 'logo_image',
    allChip: 'all_chip_icon',
    footer: 'footer_text',
    banner: 'banner_image'
  };

  var applyLogo = null;
  var applyAllChip = null;
  var ALL_CHIP_DEFAULT = '📚';

  async function loadSettings() {
    try {
      var rows = await selectRows('site_settings', 'key,value');
      state.settings = {};
      (rows || []).forEach(function (row) { state.settings[row.key] = row.value; });
    } catch (err) {
      state.settings = {};
    }
    el.setTitle.value = state.settings[SETTING_KEYS.title] || '';
    el.setSubtitle.value = state.settings[SETTING_KEYS.subtitle] || '';
    el.setFooter.value = state.settings[SETTING_KEYS.footer] || '';
    el.setBanner.value = state.settings[SETTING_KEYS.banner] || '';
    if (!applyLogo) {
      applyLogo = setupIconPicker(el.setLogo, el.setLogoPreview, el.setLogoLibrary, null);
      // Logo 上传位：拖入图片即可上传并预览
      bindImageSlot({
        box: el.setLogoUploadBox,
        input: el.setLogoFileInput,
        btn: el.setLogoUploadBtn,
        editBtn: el.setLogoEditBtn,
        hint: el.setLogoUploadHint,
        targetInput: el.setLogo,
        onDone: function (url) {
          applyLogo(url || '', false);
        },
        clearBtn: el.setLogoClearBtn,
        clearTarget: el.setLogo,
        title: '调整 Logo',
        ratio: '1:1',
        maxSide: 800,
        hintText: '也可直接把图片拖到这里，建议正方形透明底 PNG'
      });
    }
    applyLogo(state.settings[SETTING_KEYS.logo] || 'assets/icons/mascot.png', false);
    if (!applyAllChip) {
      applyAllChip = setupIconPicker(el.setAllChip, el.setAllChipPreview, el.setAllChipLibrary, null);
      bindImageSlot({
        box: el.setAllChipUploadBox,
        input: el.setAllChipFileInput,
        btn: el.setAllChipUploadBtn,
        editBtn: el.setAllChipEditBtn,
        hint: el.setAllChipUploadHint,
        targetInput: el.setAllChip,
        onDone: function (url) {
          applyAllChip(url || ALL_CHIP_DEFAULT, false);
        },
        clearBtn: el.setAllChipClearBtn,
        clearTarget: el.setAllChip,
        title: '调整「全部」图标',
        ratio: '1:1',
        maxSide: 400,
        hintText: '也可直接把图片拖到这里，建议正方形透明底 PNG'
      });
    }
    applyAllChip(state.settings[SETTING_KEYS.allChip] || ALL_CHIP_DEFAULT, false);
  }

  /** 回填横幅地址并显示预览 */
  function applyBannerSetting(url) {
    el.setBanner.value = url || '';
    if (!url) {
      el.bannerPreview.hidden = true;
      el.bannerPreviewImg.removeAttribute('src');
      return;
    }
    var resolved = resolveAdminImage(url);
    if (!resolved) {
      el.bannerPreview.hidden = true;
      return;
    }
    el.bannerPreviewImg.src = resolved;
    el.bannerPreview.hidden = false;
  }

  el.settingsForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.settingsError);
    var pairs = [
      [SETTING_KEYS.title, el.setTitle.value.trim()],
      [SETTING_KEYS.subtitle, el.setSubtitle.value.trim()],
      [SETTING_KEYS.logo, el.setLogo.value.trim()],
      [SETTING_KEYS.allChip, el.setAllChip.value.trim()],
      [SETTING_KEYS.banner, el.setBanner.value.trim()],
      [SETTING_KEYS.footer, el.setFooter.value.trim()]
    ];
    try {
      for (var i = 0; i < pairs.length; i++) {
        var key = pairs[i][0];
        var val = pairs[i][1];
        var op = val ? 'set' : 'unset';
        var res = await rpc('admin_exec', {
          p_token: state.token,
          p_table: 'settings',
          p_op: op,
          p_payload: { key: key, value: val }
        });
        if (!res || !res.ok) throw new Error((res && res.error) || '保存失败');
      }
      toast('站点设置已保存');
      await loadSettings();
    } catch (err) {
      showError(el.settingsError, (err && err.message) || '保存失败，请重试。');
    }
  });

  /* ── 图标选择器 ───────────────────────────────────── */
  /**
   * 图标选择器：内置图标库 + 可选的上传位。
   * opts.mediaOnly = true 时，选项来自「素材库」里用户上传的图片（dbimg），不再显示内置图标。
   * customInput 参数保留兼容；若不传则不渲染自定义输入框。
   */
  var mediaIconRefreshers = [];

  function setupIconPicker(hiddenInput, previewEl, libraryEl, customInput, opts) {
    opts = opts || {};

    function renderLibrary(selected) {
      if (opts.mediaOnly) {
        var items = mediaState.items || [];
        if (!items.length) {
          libraryEl.innerHTML = '<p class="lib-empty">还没有可用的图片素材，用下方「上传图标」添加，或先到「素材库」上传</p>';
          return;
        }
        libraryEl.innerHTML = items.map(function (m) {
          var v = 'dbimg:' + m.id;
          var preview = m.dataUrl
            ? '<img src="' + escapeHtml(m.dataUrl) + '" alt="">'
            : '<span class="lib-emoji" data-dbimg-pending="' + m.id + '">🖼️</span>';
          return '<button class="icon-opt' + (selected === v ? ' is-active' : '') +
            '" type="button" data-icon="' + escapeHtml(v) + '" title="' + escapeHtml(m.name || '素材') + '">' +
            preview + '</button>';
        }).join('');
        fillPendingDbimgIcons();
      } else {
        libraryEl.innerHTML = iconOptionsHTML(selected);
      }
    }

    renderLibrary(hiddenInput.value);

    function apply(value, fromCustom) {
      hiddenInput.value = value || '';
      previewEl.innerHTML = value
        ? iconMarkup(value, 'icon-preview-img')
        : '<span class="icon-preview-empty">未选择</span>';
      // 若选中的图标不在当前选项里（如刚上传的新素材），重渲染选项以同步高亮
      if (value && !libraryEl.querySelector('[data-icon="' + value + '"]')) {
        renderLibrary(value);
      }
      libraryEl.querySelectorAll('.icon-opt').forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.icon === value);
      });
      if (!fromCustom && customInput) {
        customInput.value = '';
      }
    }

    libraryEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.icon-opt');
      if (!btn) return;
      apply(btn.dataset.icon, false);
    });

    if (customInput) {
      customInput.addEventListener('input', function () {
        apply(customInput.value.trim(), true);
      });
    }

    if (opts.mediaOnly) {
      mediaIconRefreshers.push(function () { renderLibrary(hiddenInput.value); });
    }

    return apply;
  }

  var applyCatIcon = null;
  var applyResIcon = null;

  /* ── 配色选择器 ───────────────────────────────────── */
  /**
   * 主题色选择器：20 种预设 + 任意自定义色值。
   * 返回 apply(value) 用于回填与联动。
   */
  function setupColorPicker(hiddenInput, swatchEl, colorInput, hexInput, onChange) {
    var list = (window.WBPalette && WBPalette.list) ? WBPalette.list() : [];
    swatchEl.innerHTML = list.map(function (p) {
      return '<button class="color-swatch" type="button" data-color="' + p.main + '" ' +
        'style="--sw:' + p.main + ';--sw-soft:' + p.soft + '" title="' + escapeHtml(p.name) + '">' +
        '<span class="color-swatch-dot"></span></button>';
    }).join('');

    function normalize(v) {
      var s = String(v || '').trim();
      if (!s) return '';
      if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) {
        if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
        return s.toLowerCase();
      }
      // 旧主题名（如 indigo）转为对应色值
      return themeOf(s).main;
    }

    function apply(value, syncInputs) {
      var raw = normalize(value);
      // 取色器回显用户原始选择
      var corrected = themeOf(raw).main;

      // 隐藏域保存「校正后的最终色值」——
      // 这样数据库存的值与 palette 解析结果完全一致，
      // 后台预览、前台渲染、保存结果三者不会因二次校正而错位。
      hiddenInput.value = corrected;

      swatchEl.querySelectorAll('.color-swatch').forEach(function (b) {
        b.classList.toggle('is-active',
          b.dataset.color.toLowerCase() === corrected.toLowerCase() ||
          b.dataset.color.toLowerCase() === raw.toLowerCase());
      });

      if (syncInputs !== false) {
        colorInput.value = /^#[0-9a-f]{6}$/i.test(corrected) ? corrected : '#4f46e5';
        hexInput.value = corrected;
      }
      // 联动刷新预览（隐藏域的 input/change 事件在程序设值时不会触发）
      if (onChange) onChange(corrected);
    }

    swatchEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.color-swatch');
      if (!btn) return;
      apply(btn.dataset.color);
    });

    colorInput.addEventListener('input', function () {
      apply(colorInput.value);
    });

    hexInput.addEventListener('input', function () {
      var v = normalize(hexInput.value);
      if (/^#[0-9a-f]{6}$/i.test(v)) {
        apply(v);
        colorInput.value = v;
      }
    });

    return apply;
  }

  var applyResTheme = null;
  var applyCatTheme = null;
  var applyResArt = null;

  /* ── 图片上传 ─────────────────────────────────────── */
  /** 后台缓存已上传图片的 data URI */
  var mediaCache = {};

  /** 解析图片地址：普通展示直接用同源媒体路由；动态封面内嵌 SVG 时需要 data URI */
  function resolveAdminImage(url, needDataUri) {
    var v = String(url || '').trim();
    if (!v) return '';
    if (v.indexOf('dbimg:') === 0) {
      var id = v.slice(6);
      if (mediaCache[id]) return mediaCache[id];
      return '/media/thumb/' + encodeURIComponent(id) + '.webp';
    }
    return v;
  }

  /** 预先取回动态封面用到的数据库主视觉（需要 data URI 内嵌进 SVG） */
  async function loadAdminMedia() {
    var ids = [];
    function add(u) {
      var v = String(u || '');
      if (v.indexOf('dbimg:') === 0 && mediaCache[v.slice(6)] === undefined) {
        ids.push(v.slice(6));
      }
    }
    state.resources.forEach(function (r) {
      if (r.cover_kind !== 'dynamic') return;
      add(r.cover_art);
      add(r.emoji);
    });
    if (!ids.length) return;
    try {
      var res = await rpc('media_public_read_thumbs', { p_ids: ids.join(',') });
      // 原始 fetch 返回体即 JSON 本身，形如 { "1": { mime, thumb } }
      if (res && typeof res === 'object') {
        Object.keys(res).forEach(function (id) {
          var item = res[id];
          var b64 = item && (item.thumb || item.data);
          if (b64) {
            mediaCache[id] = 'data:' + (item.mime || 'image/jpeg') + ';base64,' + b64;
          }
        });
      }
    } catch (e) { /* 忽略，缩略图降级为占位 */ }
    fillPendingDbimgIcons();
  }

  /** 把页面上因缓存未就绪而留下的 dbimg 占位符替换为真实图片 */
  function fillPendingDbimgIcons() {
    var nodes = document.querySelectorAll('[data-dbimg-pending]');
    if (!nodes || !nodes.length) return;
    Array.prototype.forEach.call(nodes, function (node) {
      var mid = node.getAttribute('data-dbimg-pending');
      var uri = mediaCache[mid];
      if (!uri) return;
      var cls = node.className || 'icon-img';
      var img = document.createElement('img');
      img.className = cls;
      img.src = uri;
      img.alt = '';
      if (node.parentNode) node.parentNode.replaceChild(img, node);
    });
  }

  /** 读取文件为 base64（去掉 data URI 前缀） */
  function readFileAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var s = String(reader.result || '');
        var idx = s.indexOf(',');
        resolve(idx >= 0 ? s.slice(idx + 1) : s);
      };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsDataURL(file);
    });
  }

  /** 生成 480px WebP 缩略图（返回不含 data: 前缀的 base64），失败时返回空串 */
  function makeThumb(base64, mime) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 480 / Math.max(img.width || 1, img.height || 1));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round((img.width || 1) * scale));
        c.height = Math.max(1, Math.round((img.height || 1) * scale));
        var ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/webp', 0.72);
        // 不支持 WebP 的浏览器会回落到 PNG，再转 JPEG 控制体积
        if (/^data:image\/png/i.test(url)) url = c.toDataURL('image/jpeg', 0.72);
        resolve(url.indexOf(',') >= 0 ? url.slice(url.indexOf(',') + 1) : '');
      };
      img.onerror = function () { resolve(''); };
      img.src = 'data:' + (mime || 'image/jpeg') + ';base64,' + base64;
    });
  }

  /**
   * 上传图片到数据库存储，返回 dbimg:<id> 形式的地址。
   * 同时生成缩略图，供列表快速展示。
   */
  async function uploadImage(file) {
    if (!file || !/^image\//.test(file.type)) {
      throw new Error('请选择图片文件');
    }
    if (file.size > 8 * 1024 * 1024) {
      throw new Error('图片过大（上限 8MB），请先压缩后再上传');
    }
    var base64 = await readFileAsBase64(file);
    var thumb = await makeThumb(base64, file.type);
    var res = await rpc('admin_upload_media', {
      p_token: state.token,
      p_name: file.name,
      p_mime: file.type,
      p_data: base64,
      p_thumb: thumb
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || '上传失败，请重试');
    }
    return 'dbimg:' + res.id;
  }

  /**
   * 上传裁剪后的图片数据到数据库，返回 dbimg:<id> 形式的地址。
   * @param {object} data - { base64, mime, width, height }
   */
  async function uploadImageData(data, name) {
    var thumb = await makeThumb(data.base64, data.mime);
    var res = await rpc('admin_upload_media', {
      p_token: state.token,
      p_name: name || '图片',
      p_mime: data.mime,
      p_data: data.base64,
      p_thumb: thumb
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || '上传失败，请重试');
    }
    return 'dbimg:' + res.id;
  }

  /**
   * 统一图片上传流程：选择/拖入图片 → 打开编辑器调整 → 上传落库。
   * @param {File} file - 原始文件
   * @param {object} opts - { targetInput, onDone, ratio, title, hint, maxSide, mime }
   */
  /** 把文件读成 Image（供直接上传用，跳过编辑器） */
  function fileToImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  /** 直接处理图片：等比缩放到 maxSide，PNG/GIF/WebP 保留透明，其余转 JPEG */
  function directProcessImage(file, maxSide) {
    maxSide = maxSide || 1600;
    return fileToImage(file).then(function (img) {
      var w = img.naturalWidth || 1;
      var h = img.naturalHeight || 1;
      var scale = Math.min(1, maxSide / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * scale));
      var ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
      var keepAlpha = /png|gif|webp/i.test(file.type);
      var mime = keepAlpha ? 'image/png' : 'image/jpeg';
      var dataUri = canvas.toDataURL(mime, 0.88);
      return { base64: (dataUri.split(',')[1] || ''), mime: mime, width: cw, height: ch };
    });
  }

  /** 上传处理好的图片并走统一的缓存/回调/提示逻辑 */
  async function uploadProcessedImage(out, file, opts) {
    var hintEl = opts.hintEl;
    var old = hintEl ? hintEl.textContent : '';
    if (hintEl) hintEl.textContent = '正在上传…';
    try {
      var url = await uploadImageData(out, file.name);
      // 立即写入本地缓存，图标/预览可即时显示（无需刷新）
      if (url && url.indexOf('dbimg:') === 0 && out && out.base64) {
        mediaCache[url.slice(6)] = 'data:' + (out.mime || 'image/jpeg') + ';base64,' + out.base64;
        fillPendingDbimgIcons();
      }
      if (opts.targetInput) opts.targetInput.value = url;
      if (opts.onDone) opts.onDone(url, out);
      // 该上传位要求同步素材库（如占位图标选择器依赖素材列表做选项）
      if (opts.refreshMedia) loadMediaList();
      if (hintEl) {
        hintEl.textContent = '上传完成 · ' + out.width + '×' + out.height;
        setTimeout(function () { hintEl.textContent = old; }, 2200);
      }
    } catch (err) {
      toast((err && err.message) || '上传失败');
      if (hintEl) {
        hintEl.textContent = (err && err.message) || '上传失败';
        setTimeout(function () { hintEl.textContent = old; }, 2600);
      }
      if (opts.onError) opts.onError(err);
    }
  }

  function pickAndEdit(file, opts) {
    opts = opts || {};
    if (!file || !/^image\//.test(file.type)) {
      toast('请选择图片文件');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast('图片过大（上限 12MB），请先压缩后再上传');
      return;
    }
    // 直接上传：跳过裁剪编辑器（需要裁剪时用「上传并裁剪」或素材库「重新裁剪」）
    if (opts.direct) {
      directProcessImage(file, opts.maxSide || 1600)
        .then(function (out) { return uploadProcessedImage(out, file, opts); })
        .catch(function (err) {
          toast((err && err.message) || '图片处理失败');
          if (opts.onCancel) opts.onCancel();
        });
      return;
    }
    if (!window.WBImageEditor) {
      toast('图片编辑器未加载，请刷新页面重试');
      return;
    }
    WBImageEditor.open(file, {
      title: opts.title || '调整图片',
      hint: opts.hint,
      ratio: opts.ratio || 'free',
      maxSide: opts.maxSide || 1600,
      // 不默认指定 mime：由编辑器检测透明像素，透明图自动用 PNG 导出，避免黑底
      mime: opts.mime || null,
      quality: opts.quality || 0.88,
      onCancel: opts.onCancel || null,
      onConfirm: function (out) {
        uploadProcessedImage(out, file, opts);
      }
    });
  }

  /**
   * 绑定一个「可拖拽上传」的图片位。
   * @param {object} o - { box, input, btn, hint, targetInput, onDone, ratio, title, clearBtn, clearTarget }
   */
  function bindImageSlot(o) {
    var box = o.box;
    var input = o.input;
    var btn = o.btn;
    var hint = o.hint;
    if (!box || !input) return;

    // 上传模式：默认直接上传；「上传并裁剪」副按钮进入编辑器
    var nextMode = 'direct';
    var pick = function (mode) { nextMode = mode || 'direct'; input.click(); };

    if (btn) btn.addEventListener('click', function () { pick('direct'); });
    if (o.editBtn) o.editBtn.addEventListener('click', function () { pick('edit'); });

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      input.value = '';
      pickAndEdit(file, {
        targetInput: o.targetInput,
        onDone: o.onDone,
        ratio: o.ratio,
        title: o.title,
        hint: o.hintText,
        hintEl: hint,
        maxSide: o.maxSide,
        mime: o.mime,
        refreshMedia: o.refreshMedia,
        direct: nextMode === 'direct'
      });
    });

    // 拖放上传
    ['dragenter', 'dragover'].forEach(function (evt) {
      box.addEventListener(evt, function (e) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.add('is-dropping');
      });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      box.addEventListener(evt, function (e) {
        e.preventDefault();
        e.stopPropagation();
        box.classList.remove('is-dropping');
      });
    });
    box.addEventListener('drop', function (e) {
      var files = e.dataTransfer && e.dataTransfer.files;
      if (!files || !files.length) return;
      pickAndEdit(files[0], {
        targetInput: o.targetInput,
        onDone: o.onDone,
        ratio: o.ratio,
        title: o.title,
        hint: o.hintText,
        hintEl: hint,
        maxSide: o.maxSide,
        mime: o.mime,
        refreshMedia: o.refreshMedia,
        direct: true
      });
    });

    if (o.clearBtn) {
      o.clearBtn.addEventListener('click', function () {
        if (o.clearTarget) o.clearTarget.value = '';
        if (o.onDone) o.onDone('', null);
        toast('已清除');
      });
    }
  }

  function bindUpload(boxId, fileInputId, buttonId, hintId, targetInput, onDone, editBtnId) {
    bindImageSlot({
      box: document.getElementById(boxId),
      input: document.getElementById(fileInputId),
      btn: document.getElementById(buttonId),
      hint: document.getElementById(hintId),
      targetInput: targetInput,
      onDone: onDone,
      editBtn: editBtnId ? document.getElementById(editBtnId) : null,
      title: '调整图片'
    });
  }

  /* ── 资源弹窗 ─────────────────────────────────────── */
  /** 收集所有资源已用过的类型标签，填充输入提示与快捷 chips */
  function renderTagOptions() {
    var seen = {};
    var tags = [];
    (state.resources || []).forEach(function (r) {
      var t = String((r && r.tag) || '').trim();
      if (t && !seen[t]) { seen[t] = 1; tags.push(t); }
    });
    tags.sort(function (a, b) { return a.localeCompare(b, 'zh-CN'); });

    // datalist：输入时自动提示/筛选已有标签
    if (el.tagOptions) {
      el.tagOptions.innerHTML = tags.map(function (t) {
        return '<option value="' + escapeHtml(t) + '"></option>';
      }).join('');
    }
    // 快捷 chips：一眼看到全部已有标签，点击即填入
    if (el.tagSuggest && el.tagSuggestList) {
      el.tagSuggest.hidden = tags.length === 0;
      el.tagSuggestList.innerHTML = tags.map(function (t) {
        return '<button type="button" class="tag-chip" data-tag="' + escapeHtml(t) + '">' + escapeHtml(t) + '</button>';
      }).join('');
      // 渲染后同步高亮当前标签（编辑已有资源时回填的值）
      syncTagChipActive();
    }
  }

  /* ── 资源图集（最多 6 张）──────────────────────────── */
  var galleryDraft = [];
  var GALLERY_MAX = 6;

  function renderGalleryDraft() {
    if (!el.resGalleryList) return;
    if (!galleryDraft.length) {
      el.resGalleryList.innerHTML = '<p class="gallery-empty">还没有图集图片，添加后前台点击卡片即可翻页查看</p>';
      return;
    }
    el.resGalleryList.innerHTML = galleryDraft.map(function (ref, idx) {
      var resolved = resolveAdminImage(ref);
      var thumb = resolved
        ? '<img src="' + escapeHtml(resolved) + '" alt="">'
        : '<span class="gallery-thumb-pending" data-dbimg-pending="' + escapeHtml(ref) + '">⏳</span>';
      return '<div class="gallery-thumb" data-idx="' + idx + '">' +
        thumb +
        '<span class="gallery-thumb-order">' + (idx + 1) + '</span>' +
        '<div class="gallery-thumb-ops">' +
          '<button type="button" class="gallery-op" data-gop="left" title="前移" ' + (idx === 0 ? 'disabled' : '') + '>←</button>' +
          '<button type="button" class="gallery-op" data-gop="right" title="后移" ' + (idx === galleryDraft.length - 1 ? 'disabled' : '') + '>→</button>' +
          '<button type="button" class="gallery-op danger" data-gop="del" title="移除">🗑</button>' +
        '</div>' +
      '</div>';
    }).join('');
    if (el.resGalleryHint) {
      el.resGalleryHint.textContent = galleryDraft.length >= GALLERY_MAX
        ? '已达 ' + GALLERY_MAX + ' 张上限，删除后可继续添加'
        : '已添加 ' + galleryDraft.length + ' / ' + GALLERY_MAX + ' 张，也可把多张图片一起拖到这里';
    }
    if (el.resGalleryBtn) el.resGalleryBtn.disabled = galleryDraft.length >= GALLERY_MAX;
  }

  function galleryAdd(ref) {
    if (!ref) return;
    if (galleryDraft.length >= GALLERY_MAX) {
      toast('图集最多 ' + GALLERY_MAX + ' 张');
      return;
    }
    galleryDraft.push(ref);
    renderGalleryDraft();
  }

  function galleryMove(idx, delta) {
    var to = idx + delta;
    if (to < 0 || to >= galleryDraft.length) return;
    var tmp = galleryDraft[idx];
    galleryDraft[idx] = galleryDraft[to];
    galleryDraft[to] = tmp;
    renderGalleryDraft();
  }

  function bindGalleryUploader() {
    if (!el.resGalleryBox || !el.resGalleryInput) return;
    var queued = [];
    var mode = 'direct';
    var uploading = false;
    function processNext() {
      if (!queued.length) {
        uploading = false;
        renderGalleryDraft();
        return;
      }
      if (galleryDraft.length >= GALLERY_MAX) {
        toast('图集最多 ' + GALLERY_MAX + ' 张，剩余图片未添加');
        queued = [];
        uploading = false;
        renderGalleryDraft();
        return;
      }
      var file = queued.shift();
      pickAndEdit(file, {
        title: '调整图集图片',
        ratio: 'free',
        maxSide: 1600,
        hintEl: el.resGalleryHint,
        direct: mode === 'direct',
        onDone: function (url) {
          galleryAdd(url);
          processNext();
        },
        onCancel: function () { processNext(); }
      });
    }
    function enqueue(files) {
      Array.prototype.forEach.call(files || [], function (f) {
        if (/^image\//.test(f.type)) queued.push(f);
      });
      if (!queued.length || uploading) return;
      // 单张直接上传；多张一次确认「逐张裁剪」或「直接全部上传」
      if (queued.length > 1) {
        mode = confirm('共选择 ' + queued.length + ' 张图片加入图集。\n\n· 点「确定」：逐张打开裁剪编辑器\n· 点「取消」：跳过裁剪，直接全部加入') ? 'edit' : 'direct';
      } else {
        mode = 'direct';
      }
      uploading = true;
      processNext();
    }
    if (el.resGalleryBtn) el.resGalleryBtn.addEventListener('click', function () { el.resGalleryInput.click(); });
    el.resGalleryInput.addEventListener('change', function () {
      enqueue(el.resGalleryInput.files);
      el.resGalleryInput.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (evt) {
      el.resGalleryBox.addEventListener(evt, function (e) {
        e.preventDefault(); e.stopPropagation();
        el.resGalleryBox.classList.add('is-dropping');
      });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      el.resGalleryBox.addEventListener(evt, function (e) {
        e.preventDefault(); e.stopPropagation();
        el.resGalleryBox.classList.remove('is-dropping');
      });
    });
    el.resGalleryBox.addEventListener('drop', function (e) {
      enqueue(e.dataTransfer && e.dataTransfer.files);
    });
    // 缩略图操作（移动/删除）用事件委托
    el.resGalleryList.addEventListener('click', function (e) {
      var btn = e.target.closest('.gallery-op');
      if (!btn || btn.disabled) return;
      var thumb = btn.closest('.gallery-thumb');
      var idx = Number(thumb && thumb.dataset.idx);
      var op = btn.dataset.gop;
      if (op === 'left') galleryMove(idx, -1);
      else if (op === 'right') galleryMove(idx, 1);
      else if (op === 'del') { galleryDraft.splice(idx, 1); renderGalleryDraft(); }
    });
  }

  function openResourceModal(resource) {
    hideError(el.resError);
    if (!applyResIcon) {
      // 占位图标选项来自「素材库」里用户上传的图片（不再显示内置默认图标）
      applyResIcon = setupIconPicker(el.resEmoji, el.resIconPreview, el.resIconLibrary, null, { mediaOnly: true });
    }
    // 素材列表未加载时先拉取，保证占位图标选项可用（异步回来后自动刷新选项）
    if (!mediaState.items.length && state.token) loadMediaList();
    if (!applyResTheme) {
      applyResTheme = setupColorPicker(el.resTheme, el.resThemeSwatches, el.resThemeColor, el.resThemeHex, updatePreview);
    }
    if (!applyResArt) {
      applyResArt = setupIconPicker(el.resCoverArt, el.resArtPreview, el.resArtLibrary, null);
      bindGalleryUploader();
    }
    galleryDraft = (resource && Array.isArray(resource.gallery) ? resource.gallery.slice(0, GALLERY_MAX) : []);
    renderGalleryDraft();
    if (resource) {
      el.resourceModalTitle.textContent = '编辑资源';
      el.resId.value = resource.id;
      el.resTitle.value = resource.title || '';
      el.resSubtitle.value = resource.subtitle || '';
      el.resCategory.value = resource.category_slug || '';
      fillResourceParentSelect(resource.id);
      el.resParent.value = resource.parent_id == null ? '' : String(resource.parent_id);
      el.resTarget.value = resource.target_url || '';
      el.resTag.value = resource.tag || '';
      renderTagOptions();
      el.resHideBadge.checked = !!resource.hide_badge;
      el.resImage.value = resource.image_url || '';
      el.resFullImage.value = resource.image_full_url || '';
      applyResIcon(resource.emoji || '', false);
      applyResTheme(resource.theme || '#4f46e5');
      el.resCoverKind.value = resource.cover_kind || 'photo';
      applyResArt(resource.cover_art || 'assets/icons/robot.png', false);
      el.resPublished.checked = !!resource.is_published;
    } else {
      el.resourceModalTitle.textContent = '新增资源';
      el.resourceForm.reset();
      el.resId.value = '';
      applyResIcon('', false);   // 新增资源不再预置默认图标，由用户自行选择或上传
      applyResTheme('#4f46e5');
      el.resCoverKind.value = 'photo';
      applyResArt('assets/icons/robot.png', false);
      el.resPublished.checked = true;
      if (state.catFilter !== 'all') el.resCategory.value = state.catFilter;
      fillResourceParentSelect(null);
      if (state.pendingParent != null) {
        el.resParent.value = String(state.pendingParent);
        state.pendingParent = null;
      }
      renderTagOptions();
    }
    syncCoverKind();
    updatePreview();
    el.resourceModal.hidden = false;
    el.resTitle.focus();
  }

  /**
   * 分类配色效果预览：模拟分类导航条与标签的最终呈现。
   * 所有颜色都走 palette 校正，保证与前台一致。
   */
  function updateCatPreview() {
    var p = themeOf(el.catTheme.value);
    var name = el.catName.value.trim() || '分类名称';
    var count = 0;
    var cur = null;
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].slug === el.catSlug.value) cur = state.categories[i];
    }
    if (cur) {
      count = state.resources.filter(function (r) { return r.category_slug === cur.slug; }).length;
      el.catPreviewIcon.innerHTML = iconMarkup(cur.icon, 'cat-preview-icon-img');
    } else {
      el.catPreviewIcon.textContent = '📁';
    }
    el.catPreviewName.textContent = name;
    el.catPreviewCount.textContent = count;

    // 导航条：浅底 + 主题文字色
    el.catPreviewRow.style.background = p.soft;
    el.catPreviewRow.style.setProperty('--pv-accent', p.main);
    el.catPreviewName.style.color = p.text;

    // 标签：实心主色底 + 白字
    el.catPreviewBadge.style.background = p.main;
    el.catPreviewBadge.style.color = p.onSoft;
    el.catPreviewText.style.color = p.text;
    el.catPreviewText.style.background = p.soft;
  }

  /** 切换封面样式时显示/隐藏相关字段 */
  function syncCoverKind() {
    var isDynamic = el.resCoverKind.value === 'dynamic';
    el.resArtBox.hidden = !isDynamic;
  }

  function closeResourceModal() {
    el.resourceModal.hidden = true;
  }

  function updatePreview() {
    var src = el.resImage.value.trim();
    var emoji = el.resEmoji.value.trim();
    var p = themeOf(el.resTheme.value);
    var kind = el.resCoverKind.value;

    // 动态封面：按当前主题实时渲染，改色立即可见
    if (kind === 'dynamic') {
      if (window.WBCover) {
        // 记录原始输入色（未经对比度校正），用于异步返回时判断用户是否又换了配色
        var rawTheme = el.resTheme.value;
        var opts = {
          title: el.resTitle.value.trim(),
          subtitle: el.resSubtitle.value.trim(),
          tag: el.resTag.value.trim(),
          art: resolveAdminImage(el.resCoverArt.value.trim() || emoji, true) || (el.resCoverArt.value.trim() || emoji),
          palette: p
        };
        el.resPreview.style.background = p.soft;
        WBCover.toDataURIAsync(opts).then(function (uri) {
          // 避免异步返回时用户已切换了配色或关闭弹窗
          if (el.resourceModal.hidden) return;
          if (el.resTheme.value !== rawTheme) return;
          el.resPreview.innerHTML = '<img src="' + uri + '" alt="">';
        }).catch(function () {
          el.resPreview.innerHTML = '<span class="preview-empty">封面生成失败</span>';
        });
      } else {
        el.resPreview.innerHTML = '<span class="preview-empty">封面组件未加载</span>';
      }
      return;
    }

    // 数据库图片：直接使用同源媒体路由预览
    if (src.indexOf('dbimg:') === 0) {
      var mediaId = src.slice(6);
      el.resPreview.innerHTML = photoPreviewHTML('/media/full/' + encodeURIComponent(mediaId) + '.webp');
      el.resPreview.style.background = p.soft;
      return;
    }

    if (src) {
      el.resPreview.innerHTML = photoPreviewHTML(src);
    } else if (emoji) {
      el.resPreview.innerHTML = iconMarkup(emoji, 'preview-preview-icon');
    } else {
      el.resPreview.innerHTML = '<span class="preview-empty">未设置封面</span>';
    }
    // 预览底色跟随主题
    el.resPreview.style.background = p.soft;
  }

  /**
   * 封面预览：始终保持图片原始色彩，不叠加主题色。
   * 主题色只作用于卡片色条/标签/徽章等非图片元素。
   */
  function photoPreviewHTML(src) {
    return '<span class="preview-photo-wrap">' +
      '<img src="' + escapeHtml(src) + '" alt="" onerror="this.parentNode.innerHTML=\'<span class=preview-empty>图片无法加载</span>\'">' +
      '</span>';
  }

  el.resImage.addEventListener('input', updatePreview);
  el.resEmoji.addEventListener('input', updatePreview);
  el.resCoverKind.addEventListener('change', function () {
    syncCoverKind();
    updatePreview();
  });
  el.resCoverArt.addEventListener('input', updatePreview);
  // 标题、说明、标签变化时动态封面同步更新
  el.resTitle.addEventListener('input', updatePreview);
  el.resSubtitle.addEventListener('input', updatePreview);
  el.resTag.addEventListener('input', updatePreview);
  // 点击已有标签 chip：填入输入框（再次点击清空），实时同步封面预览
  if (el.tagSuggestList) {
    el.tagSuggestList.addEventListener('click', function (e) {
      var chip = e.target.closest('.tag-chip');
      if (!chip) return;
      var val = chip.getAttribute('data-tag') || '';
      el.resTag.value = (el.resTag.value.trim() === val) ? '' : val;
      syncTagChipActive();
      updatePreview();
      el.resTag.focus();
    });
  }
  /** 高亮与输入框当前值一致的 chip */
  function syncTagChipActive() {
    if (!el.tagSuggestList) return;
    var cur = el.resTag.value.trim();
    el.tagSuggestList.querySelectorAll('.tag-chip').forEach(function (c) {
      c.classList.toggle('is-active', c.getAttribute('data-tag') === cur);
    });
  }
  if (el.resTag) el.resTag.addEventListener('input', syncTagChipActive);

  // 封面 / 大图上传（拖入即开编辑器，可缩放裁剪）
  bindUpload('resUploadBox', 'resFileInput', 'resUploadBtn', 'resUploadHint', el.resImage, updatePreview, 'resUploadEditBtn');
  bindUpload('resUploadBox', 'resFullFileInput', 'resUploadFullBtn', 'resUploadHint', el.resFullImage, updatePreview, 'resUploadFullEditBtn');

  // 大图独立上传位
  bindImageSlot({
    box: el.resFullUploadBox,
    input: el.resFullOnlyInput,
    btn: el.resFullOnlyBtn,
    editBtn: el.resFullEditBtn,
    hint: el.resFullUploadHint,
    targetInput: el.resFullImage,
    onDone: updatePreview,
    title: '调整大图',
    ratio: 'free',
    maxSide: 2000,
    hintText: '拖入图片即可上传，可缩放裁剪'
  });

  // 占位图标上传
  bindImageSlot({
    box: el.resIconUploadBox,
    input: el.resIconFileInput,
    btn: el.resIconUploadBtn,
    editBtn: el.resIconEditBtn,
    hint: el.resIconUploadHint,
    targetInput: el.resEmoji,
    refreshMedia: true,
    onDone: function (url) {
      if (url && applyResIcon) applyResIcon(url, true);
      updatePreview();
    },
    clearBtn: el.resIconClearBtn,
    clearTarget: el.resEmoji,
    title: '调整图标',
    ratio: '1:1',
    maxSide: 800,
    hintText: '也可直接把图片拖到这里，建议 1:1 正方形'
  });

  // 主视觉上传
  bindImageSlot({
    box: el.resArtUploadBox,
    input: el.resArtFileInput,
    btn: el.resArtUploadBtn,
    editBtn: el.resArtEditBtn,
    hint: el.resArtUploadHint,
    targetInput: el.resCoverArt,
    onDone: function (url) {
      if (url && applyResArt) applyResArt(url, true);
      updatePreview();
    },
    clearBtn: el.resArtClearBtn,
    clearTarget: el.resCoverArt,
    title: '调整主视觉',
    ratio: 'free',
    maxSide: 1200,
    hintText: '也可直接把图片拖到这里，建议透明底 PNG'
  });

  // 公告横幅上传
  bindUpload('bannerUploadBox', 'bannerFileInput', 'bannerUploadBtn', 'bannerUploadHint',
    el.setBanner, function () { applyBannerSetting(el.setBanner.value); }, 'bannerEditBtn');

  if (el.bannerClearBtn) {
    el.bannerClearBtn.addEventListener('click', function () {
      applyBannerSetting('');
      toast('横幅已清除，保存后前台不再显示');
    });
  }

  // 主题选择器联动预览
  if (el.resThemeSwatches) {
    el.resTheme.addEventListener('change', updatePreview);
  }

  el.resourceForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.resError);

    var id = el.resId.value;
    var payload = {
      category_slug: el.resCategory.value,
      parent_id: el.resParent && el.resParent.value ? Number(el.resParent.value) : null,
      title: el.resTitle.value.trim(),
      subtitle: el.resSubtitle.value.trim() || null,
      image_url: el.resImage.value.trim() || '',
      image_full_url: el.resFullImage.value.trim() || el.resImage.value.trim() || '',
      target_url: el.resTarget.value.trim() || null,
      tag: el.resTag.value.trim() || null,
      hide_badge: el.resHideBadge.checked,
      emoji: el.resEmoji.value.trim() || null,
      theme: el.resTheme.value || '#4f46e5',
      cover_kind: el.resCoverKind.value || 'photo',
      cover_art: el.resCoverArt.value.trim() || null,
      gallery: galleryDraft.slice(0, GALLERY_MAX),
      is_published: el.resPublished.checked,
      updated_at: new Date().toISOString()
    };
    if (!payload.title) {
      showError(el.resError, '请填写资源标题。');
      return;
    }
    if (payload.cover_kind !== 'dynamic' && !payload.image_url && !payload.emoji) {
      showError(el.resError, '请填写封面图片地址或占位图标。');
      return;
    }

    try {
      if (id) {
        payload.id = Number(id);
        var upd = await rpc('admin_exec', {
          p_token: state.token, p_table: 'resources', p_op: 'update', p_payload: payload
        });
        if (!upd || !upd.ok) {
          showError(el.resError, (upd && upd.error) || '保存失败，请重试。');
          return;
        }
        toast('资源已更新');
      } else {
        payload.sort_order = nextSortOrder();
        var ins = await rpc('admin_exec', {
          p_token: state.token, p_table: 'resources', p_op: 'insert', p_payload: payload
        });
        if (!ins || !ins.ok) {
          showError(el.resError, (ins && ins.error) || '新增失败，请重试。');
          return;
        }
        toast('资源已新增');
      }
      closeResourceModal();
      await refresh();
    } catch (err) {
      showError(el.resError, (err && err.message) || '保存失败，请重试。');
    }
  });

  function nextSortOrder() {
    var max = 0;
    state.resources.forEach(function (r) { if (r.sort_order > max) max = r.sort_order; });
    return max + 10;
  }

  /* ── 分类弹窗 ─────────────────────────────────────── */
  function openCategoryModal(category) {
    hideError(el.catError);
    if (!applyCatIcon) {
      applyCatIcon = setupIconPicker(el.catIcon, el.catIconPreview, el.catIconLibrary, null);
      // 分类图标上传位：拖入图片即可上传
      bindImageSlot({
        box: el.catIconUploadBox,
        input: el.catIconFileInput,
        btn: el.catIconUploadBtn,
        editBtn: el.catIconEditBtn,
        hint: el.catIconUploadHint,
        targetInput: el.catIcon,
        onDone: function (url) {
          applyCatIcon(url || '', false);
          updateCatPreview();
        },
        clearBtn: el.catIconClearBtn,
        clearTarget: el.catIcon,
        title: '调整分类图标',
        ratio: '1:1',
        maxSide: 800,
        hintText: '也可直接把图片拖到这里，建议 1:1 正方形'
      });
    }
    if (!applyCatTheme) {
      applyCatTheme = setupColorPicker(el.catTheme, el.catThemeSwatches, el.catThemeColor, el.catThemeHex, updateCatPreview);
    }
    if (category) {
      el.categoryModalTitle.textContent = '编辑分类';
      el.catId.value = category.id;
      el.catName.value = category.name || '';
      el.catSlug.value = category.slug || '';
      el.catSlug.disabled = true;
      applyCatIcon(category.icon || '', false);
      applyCatTheme(category.theme || '#4f46e5');
      el.catDesc.value = category.description || '';
      el.catOrder.value = category.sort_order == null ? 100 : category.sort_order;
      el.catPublished.checked = !!category.is_published;
    } else {
      el.categoryModalTitle.textContent = '新增分类';
      el.categoryForm.reset();
      el.catId.value = '';
      el.catSlug.disabled = false;
      el.catOrder.value = 100;
      el.catPublished.checked = true;
      applyCatIcon('assets/icons/num1.png', false);
      applyCatTheme('#4f46e5');
    }
    el.categoryModal.hidden = false;
    updateCatPreview();
    el.catName.focus();
  }

  function closeCategoryModal() {
    el.categoryModal.hidden = true;
  }

  el.categoryForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(el.catError);

    var id = el.catId.value;
    var payload = {
      name: el.catName.value.trim(),
      icon: el.catIcon.value.trim() || '📁',
      description: el.catDesc.value.trim() || null,
      theme: el.catTheme.value || '#6366f1',
      sort_order: Number(el.catOrder.value) || 0,
      is_published: el.catPublished.checked,
      updated_at: new Date().toISOString()
    };
    if (!payload.name) {
      showError(el.catError, '请填写分类名称。');
      return;
    }

    try {
      if (id) {
        payload.id = Number(id);
        var upd = await rpc('admin_exec', {
          p_token: state.token, p_table: 'categories', p_op: 'update', p_payload: payload
        });
        if (!upd || !upd.ok) {
          showError(el.catError, (upd && upd.error) || '保存失败，请重试。');
          return;
        }
        toast('分类已更新');
      } else {
        payload.slug = el.catSlug.value.trim().toLowerCase();
        if (!/^[a-z0-9-]+$/.test(payload.slug)) {
          showError(el.catError, '标识只能包含小写字母、数字和连字符。');
          return;
        }
        var dup = state.categories.filter(function (c) { return c.slug === payload.slug; })[0];
        if (dup) {
          showError(el.catError, '该标识已存在，请换一个。');
          return;
        }
        var ins = await rpc('admin_exec', {
          p_token: state.token, p_table: 'categories', p_op: 'insert', p_payload: payload
        });
        if (!ins || !ins.ok) {
          showError(el.catError, (ins && ins.error) || '新增失败，请重试。');
          return;
        }
        toast('分类已新增');
        state.focusCatSlug = payload.slug;
      }
      closeCategoryModal();
      await refresh();
    } catch (err) {
      showError(el.catError, (err && err.message) || '保存失败，请重试。');
    }
  });

  /* ── 列表操作 ─────────────────────────────────────── */
  el.adminResourceList.addEventListener('click', async function (e) {
    // 分类标签点击 → 直接进入该分类的配色浮层
    var catTag = e.target.closest('.tag-cat');
    if (catTag) {
      e.stopPropagation();
      openColorPopover(catTag.dataset.catSlug || '');
      return;
    }
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var id = Number(btn.dataset.id);
    var r = null;
    for (var i = 0; i < state.resources.length; i++) {
      if (state.resources[i].id === id) { r = state.resources[i]; break; }
    }
    if (!r) return;

    if (btn.dataset.act === 'fold') {
      state.collapsed[id] = !state.collapsed[id];
      renderResourceList();
      return;
    }
    if (btn.dataset.act === 'addchild') {
      state.pendingParent = id;
      openResourceModal(null);
      return;
    }
    if (btn.dataset.act === 'edit') {
      openResourceModal(r);
      return;
    }
    if (btn.dataset.act === 'toggle') {
      try {
        var upd = await rpc('admin_exec2', {
          p_token: state.token, p_op: 'toggle_resource', p_payload: { id: id }
        });
        if (!upd || !upd.ok) throw new Error((upd && upd.error) || '操作失败');
        toast(r.is_published ? '已隐藏该资源' : '已发布该资源');
        await refresh();
      } catch (err) {
        toast((err && err.message) || '操作失败');
      }
      return;
    }
    if (btn.dataset.act === 'del') {
      var childN = childrenOf(id).length;
      var delMsg = '确认删除「' + r.title + '」？此操作不可撤销。';
      if (childN) delMsg += '\n\n该资源下有 ' + childN + ' 个子内容，删除后它们会提升为顶级资源（不会被删除）。';
      if (!confirm(delMsg)) return;
      try {
        var del = await rpc('admin_exec', {
          p_token: state.token, p_table: 'resources', p_op: 'delete', p_payload: { ids: [id] }
        });
        if (!del || !del.ok) {
          toast((del && del.error) || '删除失败');
          return;
        }
        toast('资源已删除');
        await refresh();
      } catch (err) {
        toast((err && err.message) || '删除失败');
      }
    }
  });

  /** 删除分类（侧栏与分类管理页共用），其下资源自动变为未分类 */
  async function deleteCategory(c) {
    if (!c) return;
    var count = state.resources.filter(function (r) { return r.category_slug === c.slug; }).length;
    var msg = count > 0
      ? '确认删除分类「' + c.name + '」？其下 ' + count + ' 项资源将变为未分类，资源本身不会被删除。'
      : '确认删除分类「' + c.name + '」？此操作不可撤销。';
    if (!confirm(msg)) return;
    try {
      var del = await rpc('admin_exec', {
        p_token: state.token, p_table: 'categories', p_op: 'delete', p_payload: { id: c.id }
      });
      if (!del || !del.ok) {
        toast((del && del.error) || '删除失败');
        return;
      }
      if (state.catFilter === c.slug) state.catFilter = 'all';
      toast('分类已删除');
      await refresh();
    } catch (err) {
      toast((err && err.message) || '删除失败');
    }
  }

  el.adminCategoryList.addEventListener('click', async function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var id = Number(btn.dataset.id);
    var c = null;
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].id === id) { c = state.categories[i]; break; }
    }
    if (!c) return;

    if (btn.dataset.act === 'edit') {
      openCategoryModal(c);
      return;
    }
    if (btn.dataset.act === 'toggle') {
      try {
        var upd = await rpc('admin_exec2', {
          p_token: state.token, p_op: 'toggle_category', p_payload: { id: id }
        });
        if (!upd || !upd.ok) throw new Error((upd && upd.error) || '操作失败');
        toast(c.is_published ? '已隐藏该分类' : '已发布该分类');
        await refresh();
      } catch (err) {
        toast((err && err.message) || '操作失败');
      }
      return;
    }
    if (btn.dataset.act === 'del') {
      await deleteCategory(c);
    }
  });

  /* ── 开通码生成 ───────────────────────────────────── */
  el.genInviteBtn.addEventListener('click', async function () {
    hideError(el.inviteError);
    el.genInviteBtn.disabled = true;
    try {
      var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      function seg() {
        var s = '';
        for (var i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
        return s;
      }
      var code = seg() + '-' + seg();
      var res = await rpc('admin_exec2', {
        p_token: state.token, p_op: 'set_invite_code', p_payload: { code: code }
      });
      if (!res || !res.ok) {
        showError(el.inviteError, (res && res.error) || '生成失败，请重试。');
        return;
      }
      el.inviteCode.textContent = code;
      toast('新的开通码已生成');
    } catch (err) {
      showError(el.inviteError, (err && err.message) || '生成失败，请重试。');
    } finally {
      el.genInviteBtn.disabled = false;
    }
  });

  /* ── 搜索与筛选 ───────────────────────────────────── */
  el.adminSearch.addEventListener('input', function () {
    state.keyword = el.adminSearch.value;
    renderResourceList();
  });
  el.adminCatFilter.addEventListener('change', function () {
    state.catFilter = el.adminCatFilter.value;
    renderResourceList();
  });

  el.addResourceBtn.addEventListener('click', function () { openResourceModal(null); });
  el.addCategoryBtn.addEventListener('click', function () { openCategoryModal(null); });
  // 分类名变化时同步预览
  el.catName.addEventListener('input', updateCatPreview);
  if (el.sideAddCategory) {
    el.sideAddCategory.addEventListener('click', function () { openCategoryModal(null); });
  }
  el.resourceModalClose.addEventListener('click', closeResourceModal);
  el.resourceCancel.addEventListener('click', closeResourceModal);
  el.categoryModalClose.addEventListener('click', closeCategoryModal);
  el.categoryCancel.addEventListener('click', closeCategoryModal);

  [el.resourceModal, el.categoryModal, el.batchCategoryModal].forEach(function (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.hidden = true;
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!el.resourceModal.hidden) closeResourceModal();
    if (!el.categoryModal.hidden) closeCategoryModal();
    if (!el.batchCategoryModal.hidden) el.batchCategoryModal.hidden = true;
  });

  /* ── 渲染：统计 ───────────────────────────────────── */
  function renderStats() {
    var published = state.resources.filter(function (r) { return r.is_published; }).length;
    var links = state.resources.filter(function (r) { return !!r.target_url; }).length;
    var publishedCats = state.categories.filter(function (c) { return c.is_published; }).length;
    el.adminStats.innerHTML =
      '<div class="stat-card"><div class="stat-value">' + state.resources.length + '</div><div class="stat-label">资源总数</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + published + '</div><div class="stat-label">已发布</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + links + '</div><div class="stat-label">带跳转链接</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + state.categories.length + '</div><div class="stat-label">分类总数（展示 ' + publishedCats + '）</div></div>';
  }

  /* ── 渲染：资源列表 ───────────────────────────────── */
  function filteredResources() {
    var kw = state.keyword.trim().toLowerCase();
    return state.resources.filter(function (r) {
      if (state.catFilter !== 'all' && r.category_slug !== state.catFilter) return false;
      if (!kw) return true;
      var hay = [r.title, r.subtitle, r.tag].join(' ').toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
  }

  /** 单行资源 HTML（树形渲染用，depth 决定是否缩进） */
  function resourceRowHTML(r, depth, childCount) {
    var cat = catBySlug(r.category_slug);
    var p = themeOf(r.theme);
    var isDynamic = r.cover_kind === 'dynamic';
    var imgUrl = isDynamic ? '' : adminCoverSrc(r);
    var thumbId = 'at' + r.id;
    var thumb = isDynamic
      ? '<div class="admin-thumb" id="' + thumbId + '"><span class="admin-thumb-icon">⏳</span></div>'
      : (imgUrl
        ? '<span class="admin-thumb admin-thumb-wrap"><img src="' + escapeHtml(imgUrl) + '" alt="" loading="lazy" ' +
          'onerror="this.parentNode.innerHTML=\'<span class=admin-thumb-icon>📁</span>\'"></span>'
        : '<div class="admin-thumb">' + iconMarkup(r.emoji, 'admin-thumb-icon') + '</div>');
    var tags = '<div class="admin-row-tags">';
    if (cat) {
      var cp = themeOf(cat.theme);
      tags += '<span class="tag tag-cat" data-cat-slug="' + escapeHtml(cat.slug) + '" ' +
        'style="background:' + escapeHtml(cp.soft) + ';color:' + escapeHtml(cp.text) + '" ' +
        'title="「' + escapeHtml(cat.name) + '」的标识色">' +
        iconMarkup(cat.icon, 'tag-icon') + ' ' + escapeHtml(cat.name) + '</span>';
    }
    if (r.tag) tags += '<span class="tag tag-muted">' + escapeHtml(r.tag) + '</span>';
    if (r.target_url) tags += '<span class="tag tag-mint">外链</span>';
    else tags += '<span class="tag tag-muted">图片</span>';
    if (childCount) tags += '<span class="tag tag-child" title="包含 ' + childCount + ' 个子内容">└ ' + childCount + ' 项</span>';
    if (!r.is_published) tags += '<span class="tag tag-amber">已隐藏</span>';
    tags += '</div>';

    var checked = state.selected[r.id] ? ' checked' : '';
    var collapsed = !!state.collapsed[r.id];
    var foldBtn = childCount
      ? '<button class="tree-fold' + (collapsed ? ' is-collapsed' : '') + '" type="button" data-act="fold" data-id="' + r.id +
        '" title="' + (collapsed ? '展开子内容' : '收起子内容') + '" aria-label="折叠展开">' + (collapsed ? '▸' : '▾') + '</button>'
      : '<span class="tree-fold-spacer"></span>';

    return '<div class="admin-row tree-node' + (depth ? ' tree-child' : '') + '" draggable="true" data-id="' + r.id +
      '" data-depth="' + depth + '" data-parent="' + (r.parent_id == null ? '' : r.parent_id) + '"' +
      ' data-children="' + childCount + '"' +
      (collapsed ? ' data-collapsed="1"' : '') + themeVars(r.theme) + '>' +
      '<div class="tree-indent" style="padding-left:' + (depth * 26) + 'px">' +
        (depth ? '<span class="tree-branch">└</span>' : '') + foldBtn +
      '</div>' +
      '<button class="drag-handle" type="button" title="拖动排序；拖到另一条中间成为其子内容" aria-label="拖动调整顺序">⠿</button>' +
      '<input class="row-check" type="checkbox" data-check="' + r.id + '"' + checked + ' aria-label="选择 ' + escapeHtml(r.title) + '">' +
      thumb +
      '<div class="admin-main-info">' +
        '<div class="admin-row-title">' + escapeHtml(r.title) + '</div>' +
        '<div class="admin-row-sub">' + escapeHtml(r.subtitle || '（无说明）') + '</div>' +
        tags +
      '</div>' +
      '<div class="admin-row-actions">' +
        '<button class="icon-btn" type="button" data-act="addchild" data-id="' + r.id + '" title="新增子内容">＋子项</button>' +
        (r.target_url ? '<a class="icon-btn" href="' + escapeHtml(r.target_url) + '" target="_blank" rel="noopener noreferrer" title="打开链接">↗</a>' : '') +
        '<button class="icon-btn" type="button" data-act="toggle" data-id="' + r.id + '" title="' + (r.is_published ? '隐藏' : '发布') + '">' + (r.is_published ? '👁' : '🚫') + '</button>' +
        '<button class="icon-btn" type="button" data-act="edit" data-id="' + r.id + '" title="编辑">✏️</button>' +
        '<button class="icon-btn danger" type="button" data-act="del" data-id="' + r.id + '" title="删除">🗑</button>' +
      '</div>' +
    '</div>';
  }

  function renderResourceList() {
    var list = filteredResources();
    if (!list.length) {
      el.adminResourceList.innerHTML =
        '<div class="card" style="text-align:center;padding:48px 24px">' +
        '<p style="color:#64748b">没有匹配的资源</p></div>';
      updateBatchBar();
      return;
    }

    // 始终树形渲染：把匹配项的祖先链补进可见集合，
    // 保证筛选/搜索时子级仍缩进显示在父级下，折叠按钮在任何视图都生效
    var idSet = {};
    list.forEach(function (r) { idSet[Number(r.id)] = 1; });
    var byId = {};
    state.resources.forEach(function (r) { byId[Number(r.id)] = r; });
    list.slice().forEach(function (r) {
      var pid = r.parent_id == null ? null : Number(r.parent_id);
      while (pid != null && !idSet[pid]) {
        var parent = byId[pid];
        if (!parent) break;
        idSet[pid] = 1;
        pid = parent.parent_id == null ? null : Number(parent.parent_id);
      }
    });
    var visible = state.resources.filter(function (r) { return idSet[Number(r.id)]; });

    var hiddenByFold = {};
    Object.keys(state.collapsed).forEach(function (cid) {
      if (state.collapsed[cid]) descendantIds(Number(cid)).forEach(function (x) { hiddenByFold[x] = 1; });
    });
    var rendered = {};
    var html = '';
    function renderNode(r, depth) {
      if (rendered[r.id] || hiddenByFold[r.id]) return;
      rendered[r.id] = 1;
      var allKids = childrenOf(Number(r.id)).filter(function (k) { return idSet[Number(k.id)]; });
      // 折叠按钮显示真实子项数；递归渲染时才跳过被折叠隐藏的后代
      html += resourceRowHTML(r, depth, allKids.length);
      if (!state.collapsed[r.id]) {
        allKids.forEach(function (k) { if (!hiddenByFold[Number(k.id)]) renderNode(k, depth + 1); });
      }
    }
    // 根级 = 无父级，或父级不在可见集合中（孤儿兜底）
    visible.forEach(function (r) {
      var pid = r.parent_id == null ? null : Number(r.parent_id);
      if (pid == null || !idSet[pid]) renderNode(r, 0);
    });
    // 兜底：异常父子关系导致的漏显（仍跳过被折叠隐藏的）
    visible.forEach(function (r) { if (!rendered[r.id] && !hiddenByFold[r.id]) renderNode(r, 0); });

    el.adminResourceList.innerHTML = html;
    updateBatchBar();
    hydrateAdminCovers(visible);
  }

  /**
   * 动态封面需异步内嵌主视觉图标，列表渲染后再补缩略图。
   * 直接用同步版本会导致 SVG 里的图片尚未加载而显示破损图标。
   */
  function hydrateAdminCovers(list) {
    if (!window.WBCover) return;
    list.forEach(function (r) {
      if (r.cover_kind !== 'dynamic') return;
      var box = document.getElementById('at' + r.id);
      if (!box) return;
      WBCover.toDataURIAsync({
        title: r.title,
        subtitle: r.subtitle,
        tag: r.tag,
        art: resolveAdminImage(r.cover_art || r.emoji, true) || (r.cover_art || r.emoji),
        palette: themeOf(r.theme)
      }).then(function (uri) {
        // 列表若已重绘，该节点可能已被替换
        if (!document.getElementById('at' + r.id)) return;
        box.innerHTML = '<img class="admin-thumb" src="' + uri + '" alt="" loading="lazy">';
      });
    });
  }

  /* ── 渲染：分类列表 ───────────────────────────────── */
  function renderCategoryList() {
    el.adminCategoryList.innerHTML = state.categories.map(function (c) {
      var count = state.resources.filter(function (r) { return r.category_slug === c.slug; }).length;
      var cp = themeOf(c.theme);
      return '<div class="admin-row" draggable="true" data-id="' + c.id + '">' +
        '<button class="drag-handle" type="button" title="拖动调整顺序" aria-label="拖动调整顺序">⠿</button>' +
        '<div class="admin-thumb admin-thumb-cat" style="background:' + escapeHtml(cp.soft) + '">' +
          iconMarkup(c.icon, 'admin-thumb-icon') + '</div>' +
        '<div class="admin-main-info">' +
          '<div class="admin-row-title">' + escapeHtml(c.name) +
            (c.is_published ? '' : ' <span class="admin-hidden-flag">（已隐藏）</span>') + '</div>' +
          '<div class="admin-row-sub">' + escapeHtml(c.description || '（无说明）') + '</div>' +
          '<div class="admin-row-tags">' +
            '<span class="tag" style="background:' + escapeHtml(cp.soft) + ';color:' + escapeHtml(cp.text) + '">' +
              escapeHtml(cp.name) + '</span>' +
            '<span class="tag tag-muted">标识 ' + escapeHtml(c.slug) + '</span>' +
            '<span class="tag tag-mint">' + count + ' 项资源</span>' +
          '</div>' +
        '</div>' +
        '<div class="admin-row-actions">' +
          '<button class="icon-btn" type="button" data-act="toggle" data-id="' + c.id + '" title="' + (c.is_published ? '隐藏' : '发布') + '">' + (c.is_published ? '👁' : '🚫') + '</button>' +
          '<button class="icon-btn" type="button" data-act="edit" data-id="' + c.id + '" title="编辑">✏️</button>' +
          '<button class="icon-btn danger" type="button" data-act="del" data-id="' + c.id + '" title="删除">🗑</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ── 渲染：管理员列表 ─────────────────────────────── */
  async function refreshAdmins() {
    var admins = await loadAdmins();
    if (!admins.length) {
      el.adminList.innerHTML = '<p style="color:#64748b;font-size:14px">暂无管理员记录。</p>';
      return;
    }
    el.adminList.innerHTML = admins.map(function (a) {
      var label = a.display_name || a.email || a.user_id;
      return '<div class="admin-row">' +
        '<div class="admin-thumb" style="background:rgba(16,185,129,0.1)">🛡️</div>' +
        '<div class="admin-main-info">' +
          '<div class="admin-row-title">' + escapeHtml(label) + '</div>' +
          '<div class="admin-row-sub">管理员 · ' + escapeHtml(a.user_id) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ── 分类下拉 ─────────────────────────────────────── */
  function fillCategorySelects() {
    var opts = state.categories.map(function (c) {
      return '<option value="' + escapeHtml(c.slug) + '">' + escapeHtml(c.name) + '</option>';
    }).join('');
    el.resCategory.innerHTML = opts;

    var filterOpts = '<option value="all">全部分类</option>' + opts;
    el.adminCatFilter.innerHTML = filterOpts;
    el.adminCatFilter.value = state.catFilter;
  }

  /* ── 资源树（多级）工具 ───────────────────────────── */
  // 折叠状态：记录被收起的资源 id
  state.collapsed = state.collapsed || {};

  function resourceById(id) {
    id = Number(id);
    for (var i = 0; i < state.resources.length; i++) {
      if (Number(state.resources[i].id) === id) return state.resources[i];
    }
    return null;
  }

  function childrenOf(parentId) {
    return state.resources.filter(function (r) {
      var pid = r.parent_id == null ? null : Number(r.parent_id);
      return pid === parentId;
    }).sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  }

  /** 某资源的全部后代 id（递归），用于防环与折叠 */
  function descendantIds(id) {
    var out = [];
    function walk(pid) {
      childrenOf(pid).forEach(function (c) {
        out.push(Number(c.id));
        walk(Number(c.id));
      });
    }
    walk(Number(id));
    return out;
  }

  /** 资源完整路径标题：["机器人课程介绍", "第1课"] */
  function resourcePath(id) {
    var path = [], seen = {}, cur = resourceById(id);
    while (cur && !seen[cur.id]) {
      seen[cur.id] = 1;
      path.unshift(cur.title);
      cur = cur.parent_id == null ? null : resourceById(cur.parent_id);
    }
    return path;
  }

  /** 填充编辑弹窗的「上级资源」下拉：排除自身及其后代，避免成环 */
  function fillResourceParentSelect(currentId) {
    if (!el.resParent) return;
    var excluded = {};
    if (currentId) {
      excluded[Number(currentId)] = 1;
      descendantIds(Number(currentId)).forEach(function (x) { excluded[x] = 1; });
    }
    // 按路径全名排序，便于识别层级
    var candidates = state.resources.filter(function (r) { return !excluded[Number(r.id)]; });
    candidates.sort(function (a, b) {
      return resourcePath(a.id).join('/').localeCompare(resourcePath(b.id).join('/'), 'zh-CN');
    });
    var html = '<option value="">— 顶级资源 —</option>' + candidates.map(function (r) {
      return '<option value="' + r.id + '">' + escapeHtml(resourcePath(r.id).join(' › ')) + '</option>';
    }).join('');
    el.resParent.innerHTML = html;
  }

  /* ── 刷新 ─────────────────────────────────────────── */
  async function refresh() {
    try {
      await loadData();
      await loadSettings();
      await loadAdminMedia();
      // 媒体取回后再渲染横幅预览
      applyBannerSetting(el.setBanner.value);
      renderStats();
      fillCategorySelects();
      renderResourceList();
      renderCategoryList();
      renderCatDropZones();
    } catch (err) {
      toast((err && err.message) || '数据刷新失败');
    }
  }

  /* ── 调试接口：供自动化验证与问题排查使用 ────────── */
  window.__adminDebug = {
    state: state,
    renderResourceList: renderResourceList,
    renderCategoryList: renderCategoryList,
    updateBatchBar: updateBatchBar,
    setData: function (resources, categories) {
      state.resources = resources || [];
      state.categories = categories || [];
      renderResourceList();
      renderCategoryList();
    }
  };

  /* ── 启动：会话恢复 ────────────────────────────────── */
  async function boot() {
    initCloud();
    bindDragSort(el.adminResourceList, 'resources');
    bindDragSort(el.adminCategoryList, 'categories');
    bindCatDropZones();

    // 统一管理员会话：Worker 仅在验证 admin 会话后才注入 __KC_ADMIN_AUTH__
    var auth = window.__KC_ADMIN_AUTH__;
    if (!auth || auth.role !== 'admin') {
      location.href = '/';
      return;
    }
    state.token = 'session';
    state.isAdmin = true;
    await handleSignedIn({ user: { id: auth.username || 'admin', displayName: auth.displayName || '' } });
  }

  boot().catch(function (err) {
    toast((err && err.message) || '初始化失败，请刷新页面。');
    console.error(err);
  });
})();
