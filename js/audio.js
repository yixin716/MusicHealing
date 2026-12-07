/* ============================================================
 * audio.js —— 音效播放器（Sfx）与歌曲播放器（Player）
 * ============================================================ */
window.Sfx = (function () {
  'use strict';

  var POOL = 3;
  var pools = {};
  var lastAt = {};
  var log = [];   /* 最近触发的音效队列，便于自测/排查 */

  function build(src) {
    var arr = [];
    for (var i = 0; i < POOL; i++) {
      var a = new Audio();
      a.src = encodeURI(src);
      a.preload = 'auto';
      arr.push(a);
    }
    return { list: arr, i: 0 };
  }

  function play(kind, volume) {
    var src = (kind === 'click') ? window.APP.sfx.click : window.APP.sfx.float;
    if (!pools[kind]) pools[kind] = build(src);
    var now = Date.now();
    if (lastAt[kind] && now - lastAt[kind] < 90) return;
    lastAt[kind] = now;
    log.push(kind);
    if (log.length > 40) log.shift();
    var p = pools[kind];
    var a = p.list[p.i % POOL];
    p.i++;
    try {
      a.currentTime = 0;
      a.volume = (typeof volume === 'number') ? volume : 0.85;
      var r = a.play();
      if (r && r.catch) r.catch(function () {});
    } catch (e) { /* 忽略自动播放限制 */ }
  }

  return {
    float: function (v) { play('float', v); },
    click: function (v) { play('click', v); },
    log: log
  };
})();

window.Player = (function () {
  'use strict';

  var el = document.getElementById('music');
  var st = { cat: null, idx: -1, playing: false };
  var subs = { tick: [], ended: [], change: [] };
  var fadeTimer = null;

  function emit(name) {
    var list = subs[name];
    for (var i = 0; i < list.length; i++) list[i](state());
  }

  function state() {
    return {
      cat: st.cat,
      idx: st.idx,
      playing: st.playing,
      title: (st.cat !== null && st.idx >= 0) ? window.APP.CATEGORIES[st.cat].songs[st.idx] : '',
      category: (st.cat !== null) ? window.APP.CATEGORIES[st.cat].name : '',
      currentTime: el.currentTime || 0,
      duration: isFinite(el.duration) ? el.duration : 0,
      hasSong: st.cat !== null && st.idx >= 0
    };
  }

  function clearFade() {
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
  }

  function playSong(cat, idx) {
    clearFade();
    st.cat = cat;
    st.idx = idx;
    el.volume = 1;
    el.src = encodeURI(window.APP.songFile(cat, idx));
    var p = el.play();
    if (p && p.catch) p.catch(function () {});
    st.playing = true;
    emit('change');
  }

  function toggle() {
    if (!state().hasSong) return;
    if (el.paused) {
      clearFade();
      el.volume = 1;
      var p = el.play();
      if (p && p.catch) p.catch(function () {});
      st.playing = true;
    } else {
      el.pause();
      st.playing = false;
    }
    emit('change');
  }

  function pause() {
    if (!el.paused) el.pause();
    st.playing = false;
    emit('change');
  }

  /* 渐弱后暂停；fadeMs 传 0 则立刻停 */
  function stop(fadeMs) {
    clearFade();
    if (!state().hasSong) return;
    var ms = (typeof fadeMs === 'number') ? fadeMs : 0;
    if (ms <= 0) { el.pause(); el.volume = 1; st.playing = false; emit('change'); return; }
    var step = 60;
    var dec = 1 / (ms / step);
    st.playing = false;
    emit('change');
    fadeTimer = setInterval(function () {
      var v = el.volume - dec;
      if (v <= 0.02) {
        clearFade();
        el.pause();
        el.volume = 1;
        emit('change');
      } else {
        el.volume = v;
      }
    }, step);
  }

  function next() {
    if (!state().hasSong) return;
    var list = window.APP.CATEGORIES[st.cat].songs;
    playSong(st.cat, (st.idx + 1) % list.length);
  }

  el.addEventListener('timeupdate', function () { emit('tick'); });
  el.addEventListener('loadedmetadata', function () { emit('tick'); });
  el.addEventListener('ended', function () { next(); emit('ended'); });
  el.addEventListener('pause', function () { st.playing = false; emit('change'); });
  el.addEventListener('play', function () { st.playing = true; emit('change'); });

  function on(name, fn) { if (subs[name]) subs[name].push(fn); }

  return {
    play: playSong,
    toggle: toggle,
    pause: pause,
    stop: stop,
    next: next,
    on: on,
    state: state,
    fmtTime: function (s) {
      if (!isFinite(s) || s < 0) s = 0;
      var m = Math.floor(s / 60);
      var sec = Math.floor(s % 60);
      return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
    }
  };
})();
