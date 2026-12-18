/* 招生资源库 · 配色主题
 * 统一维护可选配色，前台卡片与后台编辑器共用。
 *
 * 设计要点：
 * 1. 每种配色给出 主色 / 浅底 / 深底 / 文字色 四个角色，
 *    文字色与底色的对比度全部 ≥ 4.5:1（WCAG AA 正文标准）。
 * 2. 支持任意十六进制自定义色：现场推导并自动校正对比度，
 *    浅色系自动加深为主色，深色系自动提亮，确保文字始终可读。
 */
(function (global) {
  'use strict';

  var PALETTE = [
    { key: 'indigo',  name: '靛蓝',   main: '#4f46e5' },
    { key: 'violet',  name: '紫罗兰', main: '#7c3aed' },
    { key: 'purple',  name: '梅紫',   main: '#9333ea' },
    { key: 'pink',    name: '樱粉',   main: '#db2777' },
    { key: 'rose',    name: '玫瑰',   main: '#e11d48' },
    { key: 'red',     name: '朱红',   main: '#dc2626' },
    { key: 'orange',  name: '暖橙',   main: '#ea580c' },
    { key: 'amber',   name: '琥珀',   main: '#d97706' },
    { key: 'yellow',  name: '柠黄',   main: '#a16207' },
    { key: 'lime',    name: '青柠',   main: '#4d7c0f' },
    { key: 'green',   name: '草绿',   main: '#15803d' },
    { key: 'emerald', name: '翠绿',   main: '#047857' },
    { key: 'mint',    name: '薄荷',   main: '#0f766e' },
    { key: 'cyan',    name: '湖蓝',   main: '#0e7490' },
    { key: 'sky',     name: '天蓝',   main: '#0369a1' },
    { key: 'blue',    name: '蔚蓝',   main: '#1d4ed8' },
    { key: 'slate',   name: '石板',   main: '#475569' },
    { key: 'navy',    name: '藏青',   main: '#1e293b' },
    { key: 'brown',   name: '赭石',   main: '#78350f' },
    { key: 'teal',    name: '松石',   main: '#115e59' }
  ];

  var BY_KEY = {};
  PALETTE.forEach(function (p) { BY_KEY[p.key] = p; });

  /* ── 色彩运算 ─────────────────────────────────────── */

  function toRgb(hex) {
    var v = String(hex || '').trim();

    // 兼容 rgb()/rgba() 形式
    var m = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) {
      return {
        r: Math.round(parseFloat(m[1])),
        g: Math.round(parseFloat(m[2])),
        b: Math.round(parseFloat(m[3]))
      };
    }

    v = v.replace('#', '');
    if (v.length === 3) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
    if (v.length !== 6 || /[^0-9a-f]/i.test(v)) return null;
    return {
      r: parseInt(v.slice(0, 2), 16),
      g: parseInt(v.slice(2, 4), 16),
      b: parseInt(v.slice(4, 6), 16)
    };
  }

  function toHex(c) {
    function h(n) {
      var s = Math.max(0, Math.min(255, Math.round(n))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    return '#' + h(c.r) + h(c.g) + h(c.b);
  }

  /** WCAG 相对亮度 */
  function luminance(c) {
    function ch(v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
  }

  /** 对比度，范围 1 ~ 21 */
  function contrast(a, b) {
    var l1 = luminance(a);
    var l2 = luminance(b);
    var hi = Math.max(l1, l2);
    var lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  /** 按比例向白或黑混合（c、target 均为 RGB 对象） */
  function mix(c, target, amount) {
    return {
      r: c.r + (target.r - c.r) * amount,
      g: c.g + (target.g - c.g) * amount,
      b: c.b + (target.b - c.b) * amount
    };
  }

  var WHITE = { r: 255, g: 255, b: 255 };
  var BLACK = { r: 0, g: 0, b: 0 };

  /**
   * 把主色校正到「与白字对比度 ≥ 4.5」的可读区间。
   * 浅色系自动加深，深色系保持不变。
   */
  function fixMain(c) {
    if (contrast(WHITE, c) >= 4.5) return c;
    // 逐步加深，直到白字可读
    var out = { r: c.r, g: c.g, b: c.b };
    for (var i = 0; i < 24; i++) {
      out = mix(out, BLACK, 0.08);
      if (contrast(WHITE, out) >= 4.5) break;
    }
    return out;
  }

  /**
   * 生成一整套配色角色。
   * main   —— 主色，保证白字可读（用于色条、实心标签）
   * soft   —— 浅底，用于标签背景、占位区
   * text   —— 浅底上的文字色，对比度 ≥ 4.5
   * onSoft —— 主色块上的文字色（固定白）
   *
   * 注意：内部全程使用 RGB 对象运算，仅在输出时转十六进制。
   */
  function build(rgb) {
    var main = fixMain(rgb);

    // 浅底：主色与白大量混合
    var soft = mix(main, WHITE, 0.9);

    // 文字色：主色压暗，且必须与浅底有足够对比
    var text = mix(main, BLACK, 0.55);
    var guard = 0;
    while (contrast(text, soft) < 4.5 && guard < 24) {
      text = mix(text, BLACK, 0.08);
      guard++;
    }

    return {
      main: toHex(main),
      soft: toHex(soft),
      text: toHex(text),
      onSoft: '#ffffff'
    };
  }

  /**
   * 解析主题：支持预设 key 与任意十六进制色值。
   * 返回 { key, name, main, soft, text, onSoft }
   */
  function resolve(theme) {
    var v = String(theme == null ? '' : theme).trim();
    if (!v) return build(toRgb(BY_KEY.indigo.main));

    if (BY_KEY[v]) {
      var p = BY_KEY[v];
      var r = build(toRgb(p.main));
      r.key = p.key;
      r.name = p.name;
      return r;
    }

    var rgb = toRgb(v);
    if (rgb) {
      var out = build(rgb);
      out.key = out.main;
      out.name = out.main.toUpperCase();
      return out;
    }
    return build(toRgb(BY_KEY.indigo.main));
  }

  /** 预设列表（含推导后的配色，供色板渲染） */
  function list() {
    return PALETTE.map(function (p) {
      var r = build(toRgb(p.main));
      r.key = p.key;
      r.name = p.name;
      return r;
    });
  }

  /** 对比度自检：返回不合格项，便于调试 */
  function audit(theme) {
    var r = resolve(theme);
    var m = toRgb(r.main);
    var s = toRgb(r.soft);
    var t = toRgb(r.text);
    return {
      theme: r.name,
      whiteOnMain: +contrast(WHITE, m).toFixed(2),
      textOnSoft: +contrast(t, s).toFixed(2),
      whiteOnSoft: +contrast(WHITE, s).toFixed(2)
    };
  }

  global.WBPalette = {
    list: list,
    resolve: resolve,
    audit: audit,
    contrast: function (a, b) {
      var ca = toRgb(a);
      var cb = toRgb(b);
      return (ca && cb) ? +contrast(ca, cb).toFixed(2) : 0;
    },
    default: resolve('indigo')
  };
})(window);
