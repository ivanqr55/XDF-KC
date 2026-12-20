/* 招生资源库 · 图片编辑器
 *
 * 上传后可在浏览器内直接调整图片：
 * - 缩放（滑杆 / 滚轮 / 双击复位）
 * - 裁剪（自由裁剪 + 1:1 / 4:3 / 3:4 / 16:9 比例）
 * - 旋转（90° 步进）与翻转（水平 / 垂直）
 *
 * 几何模型（避免坐标系错位）：
 * 1. 先把旋转/翻转烘焙进一张「源画布」source，旋转后的尺寸为交换后的宽高；
 * 2. 裁剪框始终是源画布上的一个轴对齐矩形；
 * 3. 显示画布的尺寸 == 裁剪框的显示尺寸，所见即所得；
 * 4. 导出时把源画布的裁剪区域按比例放大绘制到输出画布。
 */
(function (global) {
  'use strict';

  var ASPECTS = {
    free: null,
    '1:1': 1,
    '4:3': 4 / 3,
    '3:4': 3 / 4,
    '16:9': 16 / 9
  };

  var state = {
    img: null,        // 原始 Image
    source: null,     // 旋转/翻转后的源画布
    srcW: 0,
    srcH: 0,
    fitScale: 1,     // 源图刚好铺满裁剪框的缩放比
    zoom: 1,          // 用户缩放倍率（>=1）
    offsetX: 0,       // 平移（显示像素）
    offsetY: 0,
    ratio: 'free',
    rotation: 0,
    flipH: false,
    flipV: false,
    frameW: 0,        // 裁剪框显示宽度
    frameH: 0,
    canvas: null,
    ctx: null,
    els: {},
    dragging: false,
    lastX: 0,
    lastY: 0,
    onConfirm: null,
    onCancel: null,
    closed: false,
    exportMaxSide: 1600,
    exportMime: 'image/jpeg',
    exportQuality: 0.88
  };

  function $(id) { return document.getElementById(id); }

  /** 缓存 DOM 引用 */
  function cacheEls() {
    state.els = {
      modal: $('imgEditorModal'),
      canvas: $('imgEditorCanvas'),
      stage: $('imgEditorStage'),
      frame: $('imgEditorFrame'),
      zoom: $('imgEditorZoom'),
      zoomVal: $('imgEditorZoomVal'),
      ratio: $('imgEditorRatio'),
      rotateL: $('imgEditorRotateL'),
      rotateR: $('imgEditorRotateR'),
      flipH: $('imgEditorFlipH'),
      flipV: $('imgEditorFlipV'),
      reset: $('imgEditorReset'),
      cancel: $('imgEditorCancel'),
      confirm: $('imgEditorConfirm'),
      title: $('imgEditorTitle'),
      hint: $('imgEditorHint')
    };
    state.canvas = state.els.canvas;
    return state.els;
  }

  function el() {
    if (!state.els.modal) cacheEls();
    return state.els;
  }

  /**
   * 检测图片是否含透明像素。
   * PNG 的透明背景若被导出成 JPEG，透明区会变黑 —— 因此含透明时必须用 PNG 导出。
   * 采样策略：整图过大时按比例抽样，兼顾准确性与性能。
   */
  function hasTransparency(img) {
    try {
      var w = img.naturalWidth;
      var h = img.naturalHeight;
      if (!w || !h) return false;
      var sw = Math.min(w, 200);
      var sh = Math.min(h, 200);
      var c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      var ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, sw, sh);
      var data = ctx.getImageData(0, 0, sw, sh).data;
      for (var i = 3; i < data.length; i += 4) {
        if (data[i] < 250) return true; // 存在非全不透明像素
      }
      return false;
    } catch (e) {
      // 跨域或读取失败时保守按「可能有透明」处理，避免黑底
      return true;
    }
  }

  /** 把旋转与翻转烘焙进源画布，之后所有几何都在源画布坐标系内进行 */
  function buildSource() {
    var iw = state.img.naturalWidth;
    var ih = state.img.naturalHeight;
    var rot = state.rotation % 180 !== 0;
    var w = rot ? ih : iw;
    var h = rot ? iw : ih;

    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(state.rotation * Math.PI / 180);
    ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    ctx.drawImage(state.img, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();

    state.source = c;
    state.srcW = w;
    state.srcH = h;
  }

  /**
   * 计算裁剪框（源画布坐标系，单位：源像素）
   * 由 fitScale 与 zoom 共同决定，中心受 offset 影响。
   */
  function computeCrop() {
    var s = state.fitScale * state.zoom;
    var w = state.frameW / s;
    var h = state.frameH / s;
    var cx = state.srcW / 2 - state.offsetX / s;
    var cy = state.srcH / 2 - state.offsetY / s;
    return {
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      w: Math.round(w),
      h: Math.round(h)
    };
  }

  /**
   * 限制平移，保证裁剪框始终落在源图内。
   * offsetX/Y 的单位是「显示像素」，需换算成源像素后再比较。
   */
  function clampOffset() {
    var s = state.fitScale * state.zoom;
    // 源图在显示坐标下的尺寸
    var dispW = state.srcW * s;
    var dispH = state.srcH * s;
    // 裁剪框相对源图中心最多可偏移的距离（显示像素）
    var maxX = Math.max(0, (dispW - state.frameW) / 2);
    var maxY = Math.max(0, (dispH - state.frameH) / 2);
    state.offsetX = Math.min(maxX, Math.max(-maxX, state.offsetX));
    state.offsetY = Math.min(maxY, Math.max(-maxY, state.offsetY));
  }

  /** 绘制预览：画布即裁剪框，所见即所得 */
  function render() {
    if (!state.source || !state.ctx) return;
    var ctx = state.ctx;
    var cw = state.canvas.width;
    var ch = state.canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    var s = state.fitScale * state.zoom;
    var dw = state.srcW * s;
    var dh = state.srcH * s;
    ctx.drawImage(state.source, (cw - dw) / 2 + state.offsetX, (ch - dh) / 2 + state.offsetY, dw, dh);

    if (state.els.zoom) state.els.zoom.value = String(Math.round(state.zoom * 100));
    if (state.els.zoomVal) state.els.zoomVal.textContent = Math.round(state.zoom * 100) + '%';
  }

  /** 依据当前比例重建裁剪框与画布 */
  function layout(keepZoom) {
    if (!state.source) return;
    var e = el();

    // 按容器实际可用空间自适应，保证画布完整可见
    var availW = 860;
    var availH = 420;
    if (e.stage && e.stage.clientWidth) {
      availW = Math.max(240, e.stage.clientWidth - 36);
      availH = Math.max(200, e.stage.clientHeight - 36);
    }
    var maxSide = Math.max(220, Math.min(880, Math.max(availW, availH * 1.6)));

    var r = ASPECTS[state.ratio];

    var fw, fh;
    if (r) {
      // 目标比例：取不超过源图能容纳的最大尺寸
      var fitW = state.srcW, fitH = state.srcW / r;
      if (fitH > state.srcH) { fitH = state.srcH; fitW = state.srcH * r; }
      var k = Math.min(1, maxSide / Math.max(fitW, fitH));
      fw = Math.round(fitW * k);
      fh = Math.round(fitH * k);
    } else {
      // 自由裁剪：按源图原始比例
      var k2 = Math.min(1, maxSide / Math.max(state.srcW, state.srcH));
      fw = Math.round(state.srcW * k2);
      fh = Math.round(state.srcH * k2);
    }

    // 不超过容器可用空间
    var kk = Math.min(1, availW / fw, availH / fh);
    fw = Math.max(80, Math.round(fw * kk));
    fh = Math.max(80, Math.round(fh * kk));

    state.frameW = fw;
    state.frameH = fh;
    state.canvas.width = fw;
    state.canvas.height = fh;
    state.ctx = state.canvas.getContext('2d');
    state.ctx.imageSmoothingQuality = 'high';

    // 铺满裁剪框所需的缩放比
    state.fitScale = Math.max(fw / state.srcW, fh / state.srcH);
    if (!keepZoom) state.zoom = 1;
    state.offsetX = 0;
    state.offsetY = 0;
    clampOffset();

    if (state.els.frame) {
      state.els.frame.style.width = fw + 'px';
      state.els.frame.style.height = fh + 'px';
    }
    render();
  }

  /** 导出裁剪结果 */
  function exportImage(maxSide, mime, quality) {
    if (!state.source) return null;
    var crop = computeCrop();
    if (crop.w < 1 || crop.h < 1) return null;

    var outW = crop.w;
    var outH = crop.h;
    var maxOut = maxSide || 1600;
    var k = Math.min(1, maxOut / Math.max(outW, outH));
    outW = Math.max(1, Math.round(outW * k));
    outH = Math.max(1, Math.round(outH * k));

    var c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      state.source,
      crop.x, crop.y, crop.w, crop.h,
      0, 0, outW, outH
    );

    var dataUrl = c.toDataURL(mime || 'image/jpeg', quality || 0.88);
    return {
      dataUrl: dataUrl,
      base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      mime: mime || 'image/jpeg',
      width: outW,
      height: outH
    };
  }

  /** 打开编辑器 */
  function open(file, options) {
    options = options || {};
    var e = el();
    if (!e.modal) return;

    e.title.textContent = options.title || '调整图片';
    e.hint.textContent = options.hint ||
      '拖动图片调整位置，滚轮或滑杆缩放；选择比例即可裁剪。';

    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      state.img = img;
      state.rotation = 0;
      state.flipH = false;
      state.flipV = false;
      state.ratio = options.ratio || 'free';
      if (e.ratio) e.ratio.value = state.ratio;
      state.onConfirm = options.onConfirm;
      state.onCancel = options.onCancel || null;
      state.closed = false;
      state.exportMaxSide = options.maxSide || 1600;
      // 透明图必须用 PNG 导出（JPEG 无 alpha，透明区会变黑）。
      // 仅当调用方显式指定 mime 时才覆盖；否则按图片内容自动判断。
      var wantPng = hasTransparency(img);
      state.exportMime = options.mime
        ? options.mime
        : (wantPng ? 'image/png' : 'image/jpeg');
      state.exportQuality = options.quality || 0.88;
      buildSource();
      e.modal.hidden = false;
      // 等弹层显示后再布局，保证能取到正确的容器尺寸
      requestAnimationFrame(function () {
        layout(false);
        // 弹层动画结束后再校正一次，确保尺寸稳定
        setTimeout(function () { if (state.source) layout(true); }, 180);
      });
    };
    img.onerror = function () {
      if (options.onError) options.onError(new Error('图片读取失败'));
    };
    img.src = url;
  }

  function bind() {
    var e = el();
    if (!e.modal) return;

    // 缩放
    if (e.zoom) {
      e.zoom.addEventListener('input', function () {
        if (!state.source) return;
        state.zoom = Math.max(1, Math.min(5, Number(e.zoom.value) / 100));
        clampOffset();
        render();
      });
    }
    if (e.zoomVal) {
      e.zoomVal.addEventListener('click', function () {
        if (!state.source) return;
        state.zoom = 1; state.offsetX = 0; state.offsetY = 0;
        clampOffset(); render();
      });
    }

    // 比例
    if (e.ratio) {
      e.ratio.addEventListener('change', function () {
        state.ratio = e.ratio.value;
        layout(false);
      });
    }

    // 旋转 / 翻转
    if (e.rotateL) e.rotateL.addEventListener('click', function () {
      if (!state.source) return;
      state.rotation = (state.rotation + 270) % 360;
      buildSource();
      layout(true);
    });
    if (e.rotateR) e.rotateR.addEventListener('click', function () {
      if (!state.source) return;
      state.rotation = (state.rotation + 90) % 360;
      buildSource();
      layout(true);
    });
    if (e.flipH) e.flipH.addEventListener('click', function () {
      if (!state.source) return;
      state.flipH = !state.flipH;
      buildSource();
      render();
    });
    if (e.flipV) e.flipV.addEventListener('click', function () {
      if (!state.source) return;
      state.flipV = !state.flipV;
      buildSource();
      render();
    });
    if (e.reset) e.reset.addEventListener('click', function () {
      if (!state.source) return;
      state.rotation = 0; state.flipH = false; state.flipV = false;
      buildSource();
      layout(false);
    });

    // 拖动平移
    if (e.stage) {
      e.stage.addEventListener('mousedown', function (ev) {
        if (!state.source) return;
        state.dragging = true;
        state.lastX = ev.clientX;
        state.lastY = ev.clientY;
        e.stage.classList.add('is-dragging');
        ev.preventDefault();
      });
      e.stage.addEventListener('mousemove', function (ev) {
        if (!state.dragging || !state.source) return;
        state.offsetX += ev.clientX - state.lastX;
        state.offsetY += ev.clientY - state.lastY;
        state.lastX = ev.clientX;
        state.lastY = ev.clientY;
        clampOffset();
        render();
      });
      window.addEventListener('mouseup', function () {
        state.dragging = false;
        if (e.stage) e.stage.classList.remove('is-dragging');
      });
      // 滚轮缩放
      e.stage.addEventListener('wheel', function (ev) {
        if (!state.source) return;
        ev.preventDefault();
        var delta = ev.deltaY > 0 ? -0.08 : 0.08;
        state.zoom = Math.max(1, Math.min(5, state.zoom + delta));
        clampOffset();
        render();
      }, { passive: false });
      // 双击复位
      e.stage.addEventListener('dblclick', function () {
        if (!state.source) return;
        state.zoom = 1; state.offsetX = 0; state.offsetY = 0;
        clampOffset(); render();
      });
    }

    function cancelAndClose() {
      if (state.closed) return;
      state.closed = true;
      e.modal.hidden = true;
      state.source = null;
      state.img = null;
      var cb = state.onCancel;
      state.onCancel = null;
      if (cb) cb();
    }
    if (e.cancel) e.cancel.addEventListener('click', cancelAndClose);
    if (e.modal) {
      e.modal.addEventListener('click', function (ev) {
        if (ev.target === e.modal) cancelAndClose();
      });
    }
    if (e.confirm) e.confirm.addEventListener('click', function () {
      if (!state.source || state.closed) return;
      var out = exportImage(state.exportMaxSide, state.exportMime, state.exportQuality);
      if (!out) return;
      var cb = state.onConfirm;
      state.closed = true;
      e.modal.hidden = true;
      state.source = null;
      state.img = null;
      if (cb) cb(out);
    });

    // 窗口尺寸变化时重新适配画布
    window.addEventListener('resize', function () {
      if (!state.source || e.modal.hidden) return;
      layout(true);
    });
  }

  global.WBImageEditor = {
    open: open,
    bind: bind,
    exportImage: exportImage
  };
})(window);
