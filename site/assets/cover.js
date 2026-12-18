/* 招生资源库 · 封面动态渲染
 *
 * 原来 23 张自动封面是用 Python 把颜色烘焙进 JPEG 像素的，
 * 改主题只会改数据库字段，图片本身不变 —— 这就是「封面没有完成更改」的根因。
 *
 * 现改为前端按当前主题实时生成 SVG 封面：
 * - 改配色 → 封面立即变色，无需重新生成图片
 * - 文字色由 palette.js 保证对比度
 * - 标题/说明/标签/图标全部来自资源数据，改标题封面同步变
 */
(function (global) {
  'use strict';

  var W = 800;
  var H = 600;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 按字符宽度估算换行（中文按 1 个字宽，英文按 0.55） */
  function wrap(text, maxWidth, fontSize) {
    var lines = [];
    var cur = '';
    var curW = 0;
    var text2 = String(text || '');
    for (var i = 0; i < text2.length; i++) {
      var ch = text2.charAt(i);
      var w = /[一-龥＀-￯]/.test(ch) ? fontSize : fontSize * 0.55;
      if (curW + w > maxWidth) {
        if (cur) lines.push(cur);
        cur = ch;
        curW = w;
      } else {
        cur += ch;
        curW += w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /** 渐变底 + 柔光斑 */
  function background(main, soft) {
    return (
      '<defs>' +
        '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + soft + '"/>' +
          '<stop offset="100%" stop-color="' + mixHex(soft, main, 0.16) + '"/>' +
        '</linearGradient>' +
        '<radialGradient id="glow1" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>' +
          '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="glow2" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="' + main + '" stop-opacity="0.14"/>' +
          '<stop offset="100%" stop-color="' + main + '" stop-opacity="0"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#bg)"/>' +
      '<ellipse cx="660" cy="60" rx="230" ry="200" fill="url(#glow1)"/>' +
      '<ellipse cx="70" cy="540" rx="220" ry="190" fill="url(#glow2)"/>'
    );
  }

  /** 把两个十六进制色按比例混合 */
  function mixHex(a, b, amount) {
    function parse(h) {
      h = String(h).replace('#', '');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    var c1 = parse(a);
    var c2 = parse(b);
    var out = '#';
    for (var i = 0; i < 3; i++) {
      var v = Math.round(c1[i] + (c2[i] - c1[i]) * amount);
      out += (v < 16 ? '0' : '') + v.toString(16);
    }
    return out;
  }

  /**
   * SVG 以 data URI 形式加载时没有基准目录，相对路径无法解析；
   * 且 SVG 出于安全限制不会加载外部图片资源。
   * 因此站内图片必须先取回并以 base64 内嵌进 SVG。
   */
  var artCache = {};

  function absolutize(url) {
    var v = String(url || '').trim();
    if (!v) return '';
    if (/^(https?:)?\/\//.test(v) || /^data:/.test(v)) return v;
    try {
      return new URL(v, document.baseURI || location.href).href;
    } catch (e) {
      return v;
    }
  }

  /** 取回图片并转为 data URI（带缓存），失败返回空串 */
  function loadImageDataURI(url) {
    var abs = absolutize(url);
    if (!abs) return Promise.resolve('');
    if (/^data:/.test(abs)) return Promise.resolve(abs);
    if (artCache[abs]) return Promise.resolve(artCache[abs]);

    return fetch(abs)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.blob();
      })
      .then(function (blob) {
        return new Promise(function (resolve) {
          var fr = new FileReader();
          fr.onload = function () {
            artCache[abs] = String(fr.result || '');
            resolve(artCache[abs]);
          };
          fr.onerror = function () { resolve(''); };
          fr.readAsDataURL(blob);
        });
      })
      .catch(function () { return ''; });
  }

  /**
   * 生成封面 SVG 字符串（同步版，不含外部图片时使用）。
   * @param {object} o - { title, subtitle, tag, art, palette, artData }
   */
  function buildSVG(o) {
    o = o || {};
    var p = o.palette || (global.WBPalette ? WBPalette.resolve(o.theme) : {
      main: '#4f46e5', soft: '#eceefd', text: '#1e1b4b', onSoft: '#ffffff'
    });

    var title = o.title || '';
    var subtitle = o.subtitle || '';
    var tag = o.tag || '';
    var art = o.art || '';
    // artData 为已内嵌的 data URI；没有则退回原地址（可能无法显示）
    var artUrl = o.artData || absolutize(art);

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ' +
      'width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
    parts.push(background(p.main, p.soft));

    // 右侧形象（图片形式的主视觉）
    if (art) {
      // data: URI（含由 dbimg 解析出的图片）也按图片绘制，而不是当 emoji 文本
      var isImage = /^(https?:)?\/\//.test(art) || /^data:image\//i.test(art) || /\.(png|jpe?g|gif|svg|webp)(\?|$)/i.test(art);
      if (isImage) {
        parts.push('<image x="' + (W - 250) + '" y="26" width="215" height="265" ' +
          'preserveAspectRatio="xMidYMax meet" xlink:href="' + esc(artUrl) + '"/>');
      } else {
        parts.push('<text x="' + (W - 150) + '" y="210" font-size="150" text-anchor="middle">' + esc(art) + '</text>');
      }
    }

    // 标题
    var tLines = wrap(title, 430, 44).slice(0, 3);
    var y = 236;
    tLines.forEach(function (ln) {
      parts.push('<text x="60" y="' + y + '" font-family="Microsoft YaHei, PingFang SC, sans-serif" ' +
        'font-size="44" font-weight="700" fill="' + p.text + '">' + esc(ln) + '</text>');
      y += 58;
    });

    // 说明：使用 palette 的文字色，保证与浅底对比度达标
    if (subtitle) {
      y += 8;
      wrap(subtitle, 430, 26).slice(0, 2).forEach(function (ln) {
        parts.push('<text x="60" y="' + y + '" font-family="Microsoft YaHei, PingFang SC, sans-serif" ' +
          'font-size="26" fill="' + p.text + '" fill-opacity="0.78">' + esc(ln) + '</text>');
        y += 36;
      });
    }

    // 底部标签：实心主色底 + 白字（palette 已保证对比度）
    if (tag) {
      var tagW = Math.max(96, tag.length * 26 + 46);
      parts.push('<rect x="60" y="' + (H - 108) + '" width="' + tagW + '" height="54" rx="27" fill="' + p.main + '"/>');
      parts.push('<text x="' + (60 + tagW / 2) + '" y="' + (H - 108 + 27) + '" ' +
        'font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="26" font-weight="700" ' +
        'fill="' + p.onSoft + '" text-anchor="middle" dominant-baseline="central">' + esc(tag) + '</text>');
    }

    parts.push('</svg>');
    return parts.join('');
  }

  /** 生成可直接用于 <img src> 的 data URI（同步，图标可能未内嵌） */
  function toDataURI(o) {
    var svg = buildSVG(o);
    // encodeURIComponent 避免 base64 处理非 ASCII 时的编码问题
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /**
   * 异步生成封面 data URI：先把主视觉图标取回并内嵌，再拼 SVG。
   * 这是实际使用的入口。
   */
  function toDataURIAsync(o) {
    var art = o && o.art;
    if (!art) return Promise.resolve(toDataURI(o));
    return loadImageDataURI(art).then(function (data) {
      var opts = {};
      for (var k in o) opts[k] = o[k];
      if (data) opts.artData = data;
      return toDataURI(opts);
    });
  }

  global.WBCover = {
    build: buildSVG,
    toDataURI: toDataURI,
    toDataURIAsync: toDataURIAsync,
    loadImageDataURI: loadImageDataURI,
    wrap: wrap
  };
})(window);
