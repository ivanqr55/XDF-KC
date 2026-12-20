/* 招生资源库 · 前台逻辑（静态版）
 * 数据来源：同目录 data.json（由 WorkBuddy 后台内容同步生成）
 * 图片：media/thumb、media/full 下的静态文件
 */
(function () {
  'use strict';

  var state = {
    categories: [],
    resources: [],
    activeCat: 'all',
    keyword: '',
    currentParent: null,   // 当前进入的父资源 id（多级浏览）
    loading: true,
    error: '',
    settings: {},
    media: {}
  };

  var el = {
    grid: document.getElementById('resourceGrid'),
    chips: document.getElementById('catChips'),
    empty: document.getElementById('emptyState'),
    stats: document.getElementById('heroStats'),
    statsBar: document.getElementById('statsBar'),
    bannerSlot: document.getElementById('bannerSlot'),
    bannerImage: document.getElementById('bannerImage'),
    sectionTitle: document.getElementById('sectionTitle'),
    sectionSub: document.getElementById('sectionSub'),
    crumbNav: document.getElementById('crumbNav'),
    searchBar: document.getElementById('searchBar'),
    searchToggle: document.getElementById('searchToggle'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCap: document.getElementById('lightboxCap'),
    lightboxClose: document.getElementById('lightboxClose'),
    lightboxPrev: document.getElementById('lightboxPrev'),
    lightboxNext: document.getElementById('lightboxNext'),
    lightboxCounter: document.getElementById('lightboxCounter'),
    toast: document.getElementById('toast'),
    brandName: document.querySelector('.brand-text strong'),
    brandSub: document.querySelector('.brand-text small'),
    brandLogo: document.getElementById('brandLogo'),
    footerText: document.querySelector('.footer-text')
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

  /**
   * 封面地址解析：
   * - cover_kind = 'dynamic' → 按当前主题实时生成 SVG 封面
   * - 其余 → 走原有逻辑（站内路径 / 外部网址 / dbimg 数据库图片）
   */
  function coverSrc(r) {
    if (r.cover_kind === 'dynamic' && window.WBCover) {
      return WBCover.toDataURI({
        title: r.title,
        subtitle: r.subtitle,
        tag: r.tag,
        art: resolveImage(r.cover_art || r.emoji) || (r.cover_art || r.emoji),
        palette: themeOf(r.theme)
      });
    }
    return resolveImage(r.image_url);
  }

  /**
   * 异步生成动态封面并写入 <img>。
   * SVG 不能加载外部图片，主视觉需先取回内嵌，故必须异步。
   */
  function hydrateDynamicCovers() {
    if (!window.WBCover) return;
    var cards = document.querySelectorAll('.res-card img[data-dyn]');
    Array.prototype.forEach.call(cards, function (img) {
      var id = Number(img.getAttribute('data-dyn'));
      var r = null;
      for (var i = 0; i < state.resources.length; i++) {
        if (state.resources[i].id === id) { r = state.resources[i]; break; }
      }
      if (!r) return;
      WBCover.toDataURIAsync({
        title: r.title,
        subtitle: r.subtitle,
        tag: r.tag,
        art: resolveImage(r.cover_art || r.emoji) || (r.cover_art || r.emoji),
        palette: themeOf(r.theme)
      }).then(function (uri) {
        if (img.src !== uri) img.src = uri;
      });
    });
  }

  /** 主题色解析：兼容旧主题名与十六进制色值 */
  function themeOf(theme) {
    if (window.WBPalette) return WBPalette.resolve(theme);
    return { main: '#4f46e5', soft: '#eceefd', text: '#1e1b4b', onSoft: '#ffffff' };
  }

  /**
   * 图片地址有两种来源：
   * 1. 站内相对路径或外部网址 —— 直接使用
   * 2. dbimg:<id>            —— 存在数据库中，需先取出再转成 data URI
   */
  function resolveImage(url) {
    var v = String(url || '').trim();
    if (!v) return '';
    if (v.indexOf('dbimg:') === 0) {
      var id = v.slice(6);
      var item = state.media[id];
      // 静态图片：列表/图标直接用缩略图文件地址
      return item && item.thumb ? item.thumb : '';
    }
    return v;
  }

  /** 按需读取原图（灯箱用）：静态版直接返回原图文件地址 */
  async function ensureFullSrc(ref) {
    var v = String(ref || '').trim();
    if (v.indexOf('dbimg:') !== 0) return v;
    var id = v.slice(6);
    var item = state.media[id];
    if (item && item.full) return item.full;
    return resolveImage(v);
  }

  /** 收集所有引用到数据库图片的资源 id，一次性批量取回 */
  function collectMediaIds() {
    return [];
  }

  /** 图标既可能是图片路径、数据库图片(dbimg)，也可能是 emoji，统一渲染 */
  function iconMarkup(icon, cls) {
    if (!icon) return '';
    var v = String(icon).trim();
    var klass = cls || 'icon-img';
    // 数据库图片：从 state.media 取 data URI
    if (v.indexOf('dbimg:') === 0) {
      var dataUri = resolveImage(v);
      if (dataUri) {
        return '<img class="' + klass + '" src="' + escapeHtml(dataUri) + '" alt="">';
      }
      return '<span class="' + (cls || 'icon-emoji') + '">🖼️</span>';
    }
    var isImage = /^(https?:)?\/\//.test(v) || /\.(png|jpe?g|gif|svg|webp)(\?|$)/i.test(v);
    if (isImage) {
      return '<img class="' + klass + '" src="' + escapeHtml(v) + '" alt="" loading="lazy">';
    }
    return '<span class="' + (cls || 'icon-emoji') + '">' + escapeHtml(v) + '</span>';
  }

  function catBySlug(slug) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].slug === slug) return state.categories[i];
    }
    return null;
  }

  /* ── 数据加载（静态版：读取 data.json；Worker 注入时直接用内联数据首帧渲染） ───────────── */
  function applyData(data) {
    data = data || {};
    state.categories = data.categories || [];
    state.resources = data.resources || [];
    state.settings = data.settings || {};
    state.media = data.media || {};
  }
  async function loadData() {
    if (window.__KC_DATA__ && typeof window.__KC_DATA__ === 'object') {
      applyData(window.__KC_DATA__);
      return;
    }
    var res = await fetch('data.json?v=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('数据读取失败（HTTP ' + res.status + '）');
    applyData(await res.json());
  }

  function applySettings() {
    var s = state.settings;
    if (s.site_title && el.brandName) el.brandName.textContent = s.site_title;
    if (s.site_subtitle && el.brandSub) el.brandSub.textContent = s.site_subtitle;
    if (s.footer_text && el.footerText) el.footerText.textContent = s.footer_text;
    applyLogo();
    if (s.site_title) document.title = s.site_title;
    applyBanner();
  }

  /** 站点 Logo：可能是站内路径，也可能是上传的图片(dbimg:<id>) */
  function applyLogo() {
    var v = state.settings.logo_image;
    if (!v || !el.brandLogo) return;
    var resolved = resolveImage(v);
    // dbimg 缓存尚未取回时 resolved 为空，保留默认 Logo，
    // 避免把 "dbimg:28" 当成地址写进 src 而显示文本或空图
    if (resolved) el.brandLogo.src = resolved;
  }

  /**
   * 公告横幅：管理员上传横版长图后展示；
   * 未配置时整块隐藏，页面不显示任何占位内容。
   */
  function applyBanner() {
    var url = state.settings.banner_image;
    if (!url) {
      el.bannerSlot.hidden = true;
      el.bannerImage.removeAttribute('src');
      return;
    }
    var resolved = resolveImage(url);
    if (!resolved) {
      el.bannerSlot.hidden = true;
      return;
    }
    el.bannerImage.src = resolved;
    el.bannerSlot.hidden = false;
  }

  /* ── 渲染 ─────────────────────────────────────────── */
  function countByCat(slug) {
    return state.resources.filter(function (r) { return r.category_slug === slug; }).length;
  }

  function renderChips() {
    var allIcon = state.settings.all_chip_icon || '📚';
    var html = '<button class="cat-chip" role="tab" type="button" data-cat="all" aria-selected="' +
      (state.activeCat === 'all') + '"><span class="cat-icon">' + iconMarkup(allIcon, 'cat-icon-img') +
      '</span> 全部<span class="cat-chip-count">' +
      state.resources.length + '</span></button>';

    state.categories.forEach(function (c) {
      var p = window.WBPalette ? WBPalette.resolve(c.theme) : { main: '#6366f1', soft: '#eef0ff', text: '#4338ca' };
      html += '<button class="cat-chip" role="tab" type="button" data-cat="' + escapeHtml(c.slug) +
        '" aria-selected="' + (state.activeCat === c.slug) + '" style="--chip-accent:' + escapeHtml(p.main) +
        ';--chip-soft:' + escapeHtml(p.soft) + ';--chip-text:' + escapeHtml(p.text) + '">' +
        '<span class="cat-icon">' + iconMarkup(c.icon, 'cat-icon-img') + '</span>' +
        escapeHtml(c.name) + '<span class="cat-chip-count">' + countByCat(c.slug) + '</span></button>';
    });

    el.chips.innerHTML = html;
  }

  function renderStats() {
    var links = state.resources.filter(function (r) { return !!r.target_url; }).length;
    var photos = state.resources.filter(function (r) { return !r.target_url; }).length;
    el.stats.innerHTML =
      '<div class="stat-item"><span class="stat-value">' + state.resources.length + '</span><span class="stat-label">资源总数</span></div>' +
      '<div class="stat-item"><span class="stat-value">' + state.categories.length + '</span><span class="stat-label">资源分类</span></div>' +
      '<div class="stat-item"><span class="stat-value">' + links + '</span><span class="stat-label">一键直达链接</span></div>' +
      '<div class="stat-item"><span class="stat-value">' + photos + '</span><span class="stat-label">图片资料</span></div>';
    el.statsBar.hidden = false;
  }

  /** 某资源的直接子项 */
  function childrenOf(pid) {
    return state.resources.filter(function (r) {
      var p = r.parent_id == null ? null : Number(r.parent_id);
      return p === pid;
    }).sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  }

  function resourceById(id) {
    id = Number(id);
    for (var i = 0; i < state.resources.length; i++) {
      if (Number(state.resources[i].id) === id) return state.resources[i];
    }
    return null;
  }

  /** 当前父级的完整路径（面包屑用） */
  function parentChain(pid) {
    var chain = [], seen = {}, cur = pid == null ? null : resourceById(pid);
    while (cur && !seen[cur.id]) {
      seen[cur.id] = 1;
      chain.unshift(cur);
      cur = cur.parent_id == null ? null : resourceById(cur.parent_id);
    }
    return chain;
  }

  function filtered() {
    var kw = state.keyword.trim().toLowerCase();
    // 搜索时跨全部层级找；否则只显示当前父级下的直接子项（逐级浏览）
    if (kw) {
      return state.resources.filter(function (r) {
        if (state.activeCat !== 'all' && r.category_slug !== state.activeCat) return false;
        var hay = [r.title, r.subtitle, r.tag, r.category_slug].join(' ').toLowerCase();
        return hay.indexOf(kw) !== -1;
      });
    }
    return state.resources.filter(function (r) {
      if (state.activeCat !== 'all' && r.category_slug !== state.activeCat) return false;
      var p = r.parent_id == null ? null : Number(r.parent_id);
      return p === state.currentParent;
    });
  }

  function renderGrid() {
    var list = filtered();

    if (!list.length) {
      el.grid.innerHTML = '';
      el.empty.hidden = false;
      return;
    }
    el.empty.hidden = true;

    el.grid.innerHTML = list.map(function (r) {
      var cat = catBySlug(r.category_slug);
      var catName = cat ? cat.name : '未分类';
      var palette = themeOf(r.theme);
      var isDynamic = r.cover_kind === 'dynamic';

      var imgSrc = coverSrc(r);
      var dynAttr = isDynamic ? ' data-dyn="' + r.id + '"' : '';
      // 封面图始终保持原始色彩：主题色只作用于卡片色条/标签/徽章，不改图片像素
      var media = imgSrc
        ? '<img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(r.title) + '" loading="lazy"' + dynAttr + '>'
        : '<div class="res-media-empty">' + (iconMarkup(r.emoji || '📁', 'res-media-empty-icon')) + '</div>';
      // 动态封面内部已绘制类型标签，不再叠加，避免重复；
      // hide_badge 用于封面图本身已画好标签（无需再叠加徽章）的资源
      var badge = (r.tag && !isDynamic && !r.hide_badge)
        ? '<span class="res-badge">' + escapeHtml(r.tag) + '</span>'
        : '';
      var childN = childrenOf(Number(r.id)).length;
      var galleryN = (r.gallery || []).length;
      var action = childN
        ? '<span class="res-go">展开 ' + childN + ' 项内容 <span aria-hidden="true">→</span></span>'
        : (galleryN
          ? '<span class="res-go">查看图片（' + galleryN + ' 张）<span aria-hidden="true">→</span></span>'
          : (r.target_url
            ? '<span class="res-go">获取资源 <span aria-hidden="true">→</span></span>'
            : '<span class="res-go">查看大图 <span aria-hidden="true">→</span></span>'));
      var childBadge = childN
        ? '<span class="res-child-badge" title="含 ' + childN + ' 项子内容">' + childN + '</span>'
        : '';
      var galleryBadge = (!childN && galleryN)
        ? '<span class="res-gallery-badge" title="含 ' + galleryN + ' 张图片，点击查看">🖼️ ' + galleryN + '</span>'
        : '';

      // 主题色驱动卡片的强调元素
      var style = ' style="--card-accent:' + escapeHtml(palette.main) +
        ';--card-accent-soft:' + escapeHtml(palette.soft) +
        ';--card-accent-text:' + escapeHtml(palette.text) + '"';

      return '<button class="res-card' + (childN ? ' has-children' : '') + '"' + style + ' type="button" data-id="' + r.id + '" data-cat="' +
        escapeHtml(r.category_slug) + '">' +
        '<span class="res-media">' + media + badge + childBadge + galleryBadge + '</span>' +
        '<span class="res-body">' +
          '<span class="res-title">' + escapeHtml(r.title) + '</span>' +
          '<span class="res-desc">' + escapeHtml(r.subtitle || '') + '</span>' +
          '<span class="res-foot">' +
            '<span class="res-cat">' + escapeHtml(catName) + '</span>' + action +
          '</span>' +
        '</span></button>';
    }).join('');
  }

  function renderHeading() {
    if (state.currentParent != null) {
      var cur = resourceById(state.currentParent);
      var kids = filtered().length;
      el.sectionTitle.textContent = cur ? cur.title : '子内容';
      el.sectionSub.textContent = '包含 ' + kids + ' 项内容 · 点击可继续展开';
      return;
    }
    if (state.activeCat === 'all') {
      el.sectionTitle.textContent = state.keyword ? '搜索结果' : '全部资源';
      el.sectionSub.textContent = state.keyword
        ? '匹配「' + state.keyword + '」的 ' + filtered().length + ' 项资源'
        : '共 ' + state.resources.length + ' 项资源，点击图片直达资源地址';
      return;
    }
    var cat = catBySlug(state.activeCat);
    el.sectionTitle.textContent = cat ? cat.name : '资源';
    el.sectionSub.textContent = cat ? cat.description : '';
  }

  function renderCrumbs() {
    if (!el.crumbNav) return;
    var chain = parentChain(state.currentParent);
    if (!chain.length) { el.crumbNav.hidden = true; el.crumbNav.innerHTML = ''; return; }
    var html = '<button class="crumb" type="button" data-pid="">🏠 全部</button>';
    chain.forEach(function (r, i) {
      html += '<span class="crumb-sep">›</span>';
      if (i === chain.length - 1) {
        html += '<span class="crumb crumb-current">' + escapeHtml(r.title) + '</span>';
      } else {
        html += '<button class="crumb" type="button" data-pid="' + r.id + '">' + escapeHtml(r.title) + '</button>';
      }
    });
    el.crumbNav.innerHTML = html;
    el.crumbNav.hidden = false;
  }

  function render() {
    renderChips();
    renderCrumbs();
    renderGrid();
    renderHeading();
    // 动态封面需异步内嵌主视觉图标，渲染后再补
    hydrateDynamicCovers();
  }

  /* ── 交互 ─────────────────────────────────────────── */
  var galleryState = { items: [], index: 0, caption: '', token: 0 };

  function openLightbox(src, caption) {
    openGallery([src], caption, 0);
  }

  /** 多图灯箱：items 为资源引用（dbimg:<id> 或普通 URL），原图按需加载 */
  function openGallery(items, caption, index) {
    galleryState.items = (items || []).filter(Boolean);
    galleryState.index = Math.min(index || 0, Math.max(galleryState.items.length - 1, 0));
    galleryState.caption = caption || '';
    showGalleryImage();
    el.lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    el.lightboxClose.focus();
  }

  async function showGalleryImage() {
    var n = galleryState.items.length;
    var multi = n > 1;
    el.lightboxPrev.hidden = !multi;
    el.lightboxNext.hidden = !multi;
    el.lightboxCounter.hidden = !multi;
    el.lightboxCap.textContent = galleryState.caption || '';
    if (multi) el.lightboxCounter.textContent = (galleryState.index + 1) + ' / ' + n;
    if (!n) { el.lightboxImg.removeAttribute('src'); return; }
    var token = ++galleryState.token;
    var ref = galleryState.items[galleryState.index];
    // 先显示缩略图，原图取回后再替换，避免白屏
    el.lightboxImg.src = resolveImage(ref);
    var full = await ensureFullSrc(ref);
    if (token !== galleryState.token || el.lightbox.hidden) return;
    if (full) el.lightboxImg.src = full;
  }

  function galleryStep(delta) {
    var n = galleryState.items.length;
    if (!n) return;
    galleryState.index = (galleryState.index + delta + n) % n;
    showGalleryImage();
  }

  function closeLightbox() {
    el.lightbox.hidden = true;
    el.lightboxImg.src = '';
    galleryState.items = [];
    galleryState.index = 0;
    galleryState.token++;
    document.body.style.overflow = '';
  }

  el.chips.addEventListener('click', function (e) {
    var btn = e.target.closest('.cat-chip');
    if (!btn) return;
    state.activeCat = btn.dataset.cat;
    state.currentParent = null;   // 切换分类回到顶级
    render();
  });

  if (el.crumbNav) {
    el.crumbNav.addEventListener('click', function (e) {
      var btn = e.target.closest('.crumb[data-pid]');
      if (!btn) return;
      state.currentParent = btn.dataset.pid ? Number(btn.dataset.pid) : null;
      render();
      window.scrollTo({ top: el.crumbNav.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' });
    });
  }

  el.grid.addEventListener('click', function (e) {
    var card = e.target.closest('.res-card');
    if (!card) return;
    var id = Number(card.dataset.id);
    var r = null;
    for (var i = 0; i < state.resources.length; i++) {
      if (state.resources[i].id === id) { r = state.resources[i]; break; }
    }
    if (!r) return;

    // 有子内容：进入下一级逐级浏览，而不是直接打开资源
    if (childrenOf(id).length) {
      state.currentParent = id;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // 有图集：点击逐张查看图片（优先于链接），原图在灯箱里按需读取
    if ((r.gallery || []).length) {
      var refs = r.gallery.filter(Boolean);
      if (refs.length) {
        openGallery(refs, r.title, 0);
        return;
      }
    }

    if (r.target_url) {
      window.open(r.target_url, '_blank', 'noopener,noreferrer');
    } else {
      // 动态封面放大后直接展示生成图；实拍图把原图引用交给灯箱按需读取
      var fullRef = r.image_full_url || r.image_url;
      if (!fullRef && r.cover_kind === 'dynamic') fullRef = coverSrc(r);
      if (fullRef) {
        openLightbox(fullRef, r.title);
      } else {
        toast('该资源暂未配置链接');
      }
    }
  });

  el.searchToggle.addEventListener('click', function () {
    var open = el.searchBar.hidden;
    el.searchBar.hidden = !open;
    el.searchToggle.setAttribute('aria-expanded', String(open));
    if (open) el.searchInput.focus();
  });

  el.searchInput.addEventListener('input', function () {
    state.keyword = el.searchInput.value;
    renderGrid();
    renderHeading();
    hydrateDynamicCovers();
  });

  el.searchClear.addEventListener('click', function () {
    el.searchInput.value = '';
    state.keyword = '';
    renderGrid();
    renderHeading();
    hydrateDynamicCovers();
    el.searchInput.focus();
  });

  el.lightboxClose.addEventListener('click', closeLightbox);
  el.lightboxPrev.addEventListener('click', function () { galleryStep(-1); });
  el.lightboxNext.addEventListener('click', function () { galleryStep(1); });
  el.lightbox.addEventListener('click', function (e) {
    if (e.target === el.lightbox) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (el.lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') galleryStep(-1);
    if (e.key === 'ArrowRight') galleryStep(1);
  });

  /* ── 启动 ─────────────────────────────────────────── */
  async function boot() {
    try {
      // 管理员登录与内容编辑仍在 WorkBuddy 后台完成，前台不再访问云服务；
      // 若地址里仍残留旧参数则清理掉。
      var url = new URL(location.href);
      if (url.searchParams.has('code') || url.searchParams.has('to')) {
        for (var k of ['code', 'state', 'provider', 'to']) url.searchParams.delete(k);
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      }

      // Worker 已把 data.json 内联到页面：同步渲染，避免先空后撑导致的布局抖动
      if (window.__KC_DATA__ && typeof window.__KC_DATA__ === 'object') {
        applyData(window.__KC_DATA__);
        applySettings();
        renderStats();
        render();
        state.loading = false;
        return;
      }
      await loadData();
      applySettings();
      renderStats();
      render();
    } catch (err) {
      state.error = (err && err.message) || '资源加载失败';
      el.grid.innerHTML = '';
      el.empty.hidden = false;
      el.empty.innerHTML =
        '<span class="empty-emoji">⚠️</span>' +
        '<p class="empty-title">资源加载失败</p>' +
        '<p class="empty-desc">' + escapeHtml(state.error) + '</p>';
      toast(state.error);
    } finally {
      state.loading = false;
    }
  }

  boot();
})();
