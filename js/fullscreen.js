/* ============================================================
 * fullscreen.js —— page3-2「全屏当前歌曲」覆盖层 + 雨丝 canvas
 * 说明：画面随当前歌单分类的「能量档」变化（非真实音频分析，
 * 因为 file:// 下 WebAudio 读取本地音频会被跨域策略拦下）。
 * ============================================================ */
window.FullscreenView = (function () {
  'use strict';

  var layer = document.getElementById('fullscreen');
  var canvas = document.getElementById('rain');
  var ctx = canvas.getContext('2d');
  var titleEl = document.getElementById('fsTitle');
  var lyricEl = document.getElementById('fsLyric');
  var coverEl = document.getElementById('fsCover');
  var playEl = document.getElementById('fsPlay');
  var pauseEl = document.getElementById('fsPause');

  var drops = [];
  var raf = null;
  var w = 0, h = 0, dpr = 1;
  var energy = 0.4;
  var playing = false;
  var open = false;
  var closeHandler = null;
  var t0 = 0;

  var ANGLE = 14 * Math.PI / 180;
  var SIN = Math.sin(ANGLE);
  var COS = Math.cos(ANGLE);

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildDrops();
  }

  function buildDrops() {
    var count = Math.round(Math.min(180, Math.max(80, w / 12)));
    drops = [];
    for (var i = 0; i < count; i++) {
      drops.push({
        x: Math.random() * (w + 200) - 100,
        y: Math.random() * h,
        len: 40 + Math.random() * 50,
        speed: 220 + Math.random() * 200,
        alpha: 0.10 + Math.random() * 0.14,
        width: 0.7 + Math.random() * 0.9
      });
    }
  }

  function frame(ts) {
    if (!open) return;
    if (!t0) t0 = ts;
    var t = (ts - t0) / 1000;
    var dt = Math.min(0.05, 1 / 60);

    /* 能量档 0~1 换算成频率（白噪 0.18 → 慢、欢快 1.0 → 快） */
    var beat = 5.5 + energy * 7;
    var pulse = 0.72 + 0.32 * Math.sin(t * beat * Math.PI * 2);

    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1C2230';

    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      var v = d.speed * (0.55 + energy * 0.85);
      d.y += v * dt;
      d.x -= v * SIN * dt * 0.6;

      if (d.y - d.len * COS > h) { d.y = -d.len; d.x = Math.random() * (w + 200) - 100; }
      if (d.x < -120) d.x = w + 80;

      ctx.globalAlpha = d.alpha * (playing ? pulse : pulse * 0.45);
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * SIN, d.y - d.len * COS);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    raf = requestAnimationFrame(frame);
  }

  function startRain() {
    if (raf) cancelAnimationFrame(raf);
    t0 = 0;
    raf = requestAnimationFrame(frame);
  }
  function stopRain() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    ctx.clearRect(0, 0, w, h);
  }

  function paintToggle() {
    layer.classList.toggle('is-spinning', !!playing);
    playEl.classList.toggle('is-off', !!playing);
    pauseEl.classList.toggle('is-off', !playing);
    playEl.setAttribute('aria-disabled', playing ? 'true' : 'false');
    pauseEl.setAttribute('aria-disabled', playing ? 'false' : 'true');
  }

  function openView(opts) {
    opts = opts || {};
    open = true;
    layer.classList.add('is-on');
    layer.setAttribute('aria-hidden', 'false');
    energy = (typeof opts.energy === 'number') ? opts.energy : energy;
    sizeCanvas();
    startRain();
    paintToggle();
    try {
      if (layer.requestFullscreen) {
        var p = layer.requestFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) { /* 浏览器不允许时只做页面内全屏 */ }
    if (opts.onOpen) opts.onOpen();
  }

  function closeView() {
    open = false;
    layer.classList.remove('is-on');
    layer.classList.remove('is-spinning');
    layer.setAttribute('aria-hidden', 'true');
    stopRain();
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) { /* noop */ }
    if (closeHandler) closeHandler();
  }

  function setSong(state) {
    playing = !!state.playing;
    if (state.title) titleEl.textContent = state.title;
    if (typeof state.lyric === 'string' && state.lyric) lyricEl.textContent = state.lyric;
    if (typeof state.energy === 'number') energy = state.energy;
    if (state.cover) {
      coverEl.src = encodeURI(state.cover);
      coverEl.alt = (state.title || '当前歌曲') + ' 封面';
    }
    paintToggle();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open) { e.preventDefault(); closeView(); }
  });

  window.addEventListener('resize', function () {
    if (open) sizeCanvas();
  });

  window.addEventListener('fullscreenchange', function () {
    /* 用户按系统 ESC 退出浏览器全屏时，保持页面内全屏状态不变 */
  });

  return {
    open: openView,
    close: closeView,
    isOpen: function () { return open; },
    setSong: setSong,
    onClose: function (fn) { closeHandler = fn; }
  };
})();
