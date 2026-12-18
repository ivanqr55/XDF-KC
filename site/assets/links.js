/* 站内链接处理：自动继承 sharecode 等访问参数。
 * 平台要求访问后台页面时携带 sharecode，站内跳转若丢失该参数会返回 403。
 */
(function () {
  'use strict';

  // 需要在站内跳转时保留的业务参数
  var KEEP = ['sharecode', 'to'];

  function currentParams() {
    try {
      return new URL(location.href).searchParams;
    } catch (e) {
      return null;
    }
  }

  /** 给站内相对链接补上当前访问参数 */
  function withParams(href) {
    var params = currentParams();
    if (!params) return href;

    var kept = '';
    KEEP.forEach(function (key) {
      var v = params.get(key);
      if (v) kept += (kept ? '&' : '') + encodeURIComponent(key) + '=' + encodeURIComponent(v);
    });
    if (!kept) return href;

    // 相对路径或锚点，追加查询串
    if (/^[#?]/.test(href)) {
      return href + (href.charAt(0) === '#' ? '' : '&') + kept;
    }
    if (/^(https?:)?\/\//i.test(href) || href.indexOf('mailto:') === 0) {
      return href; // 外链不动
    }
    var hashIdx = href.indexOf('#');
    var hash = hashIdx >= 0 ? href.slice(hashIdx) : '';
    var path = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
    var sep = path.indexOf('?') >= 0 ? '&' : '?';
    return path + sep + kept + hash;
  }

  /** 当前页面在站内跳转时应使用的目标地址（含参数） */
  function currentHref() {
    return withParams(location.pathname + location.search + location.hash);
  }

  // 修正页面内已有的站内链接
  function fixLinks() {
    var anchors = document.querySelectorAll('a[href]');
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#') continue;
      if (/^(https?:)?\/\//i.test(href) || href.indexOf('mailto:') === 0) continue;
      if (a.dataset.shareFixed === '1') continue;
      var next = withParams(href);
      if (next !== href) {
        a.setAttribute('href', next);
        a.dataset.shareFixed = '1';
      }
    }
  }

  window.__siteLinks = {
    withParams: withParams,
    currentHref: currentHref,
    fixLinks: fixLinks
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixLinks);
  } else {
    fixLinks();
  }
})();
