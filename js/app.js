/* ============================================================
 * app.js —— 舞台缩放、六页路由、以及所有交互粘合逻辑（1920×1080）
 * ============================================================ */
(function () {
  'use strict';

  var A = window.APP;
  var Store = window.Store;
  var Player = window.Player;
  var Sfx = window.Sfx;
  var FS = window.FullscreenView;
  var CAL = window.CalendarView;

  var stage = document.getElementById('stage');
  var tip = document.getElementById('tooltip');

  var state = {
    page: 'page1',
    moodIndex: 2,          /* 默认「平静」 */
    wheelAt: 0,
    diaryFrom: 'page3',    /* page4 是从全屏进来（'fs'）还是别处 */
    zoomMonth: null
  };

  /* ---------------- 舞台等比缩放 ---------------- */
  /* 用 documentElement.clientWidth/Height（不含滚动条），拿不到时回退 innerWidth/Height。
     窗口尺寸、系统缩放、全屏切换、方向变化都要重算，否则会停留在旧比例。 */
  function viewSize() {
    var de = document.documentElement || {};
    var w = de.clientWidth || window.innerWidth || A.STAGE.w;
    var h = de.clientHeight || window.innerHeight || A.STAGE.h;
    return { w: w > 0 ? w : A.STAGE.w, h: h > 0 ? h : A.STAGE.h };
  }
  function rescale() {
    var v = viewSize();
    var s = Math.min(v.w / A.STAGE.w, v.h / A.STAGE.h);
    if (!isFinite(s) || s <= 0) s = 1;
    document.documentElement.style.setProperty('--scale', String(s));
    state.scale = s;
    state.view = v;
  }
  window.addEventListener('resize', rescale);
  window.addEventListener('orientationchange', rescale);
  window.addEventListener('fullscreenchange', rescale);
  window.addEventListener('load', rescale);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', rescale);
  rescale();
  requestAnimationFrame(rescale);

  /* ---------------- 提示气泡 ---------------- */
  function stagePoint(clientX, clientY) {
    var r = stage.getBoundingClientRect();
    var s = r.width / A.STAGE.w || 1;
    return { x: (clientX - r.left) / s, y: (clientY - r.top) / s };
  }
  function tipShow(ev, text) {
    var p = stagePoint(ev.clientX, ev.clientY);
    tip.textContent = text;
    tip.classList.add('is-on');
    var w = tip.offsetWidth || 200;
    var x = Math.min(Math.max(p.x, w / 2 + 8), A.STAGE.w - w / 2 - 8);
    var y = Math.max(p.y, 60);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function tipHide() { tip.classList.remove('is-on'); }

  /* ---------------- 页面路由 ---------------- */
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  function go(id) {
    if (state.page === id) return;
    pages.forEach(function (p) {
      p.classList.toggle('is-active', p.id === id);
    });
    state.page = id;
    if (id === 'page2') paintMood();
    if (id === 'page3') refreshColumns();
    if (id === 'page4') enterDiary();
    if (id === 'page5') renderStrip();
    if (id === 'page6') renderYear();
  }

  /* ============================================================
   * page1 初始页
   * ============================================================ */
  var bubbleLg = document.getElementById('bubbleLg');
  /* 只有「悬停」和「键盘聚焦」放漂浮音效；鼠标点击产生的 focus 不再触发，
     否则一次点击会同时响「漂浮 + 点击」两种音效 */
  bubbleLg.addEventListener('mouseenter', function () { Sfx.float(0.5); });
  bubbleLg.addEventListener('focus', function () {
    if (bubbleLg.matches(':focus-visible')) Sfx.float(0.5);
  });
  bubbleLg.addEventListener('click', function () {
    Sfx.click();
    go('page2');
  });

  /* ============================================================
   * page2 选择心情：滚轮换色
   * ============================================================ */
  var page2 = document.getElementById('page2');
  var cloudWrap = document.getElementById('cloudWrap');
  var cloudBtn = document.getElementById('cloudBtn');
  var moodDots = document.getElementById('moodDots');
  var moodName = document.getElementById('moodName');
  var cloudArt = document.getElementById('cloudArt');

  A.MOODS.forEach(function () {
    moodDots.appendChild(document.createElement('span'));
  });

  function paintMood() {
    var m = A.MOODS[state.moodIndex];
    page2.style.setProperty('--mood', m.color);
    moodName.textContent = m.name;
    /* 直接用画好的彩色云朵图（云朵_生气/开心/平静/沮丧/忧郁.png），不再用 mask 着色 */
    if (cloudArt && m.cloud) {
      var next = A.DIR.p2 + m.cloud;
      if (cloudArt.getAttribute('src') !== next) cloudArt.setAttribute('src', next);
    }
    Array.prototype.forEach.call(moodDots.children, function (dot, i) {
      dot.classList.toggle('is-on', i === state.moodIndex);
    });
    cloudWrap.classList.add('is-lit');
  }

  /* 滚轮监听挂在整页上：鼠标停在说明框/云朵旁边也能换心情（原来只挂在云朵包裹层，
     一旦指针移出手绘线稿的透明区域就换不了色） */
  page2.addEventListener('wheel', function (e) {
    e.preventDefault();
    var now = Date.now();
    if (now - state.wheelAt < 320) return;
    state.wheelAt = now;
    var step = e.deltaY > 0 ? 1 : -1;
    state.moodIndex = (state.moodIndex + step + A.MOODS.length) % A.MOODS.length;
    paintMood();
    Sfx.float(0.34);
  }, { passive: false });

  cloudBtn.addEventListener('click', function () {
    Sfx.click();
    go('page3');
  });

  /* ============================================================
   * page3 选歌听歌
   * ============================================================ */
  var songCols = document.getElementById('songCols');
  var player = document.getElementById('player');
  var coverArt = document.getElementById('coverArt');
  var p3Title = document.getElementById('p3Title');
  var p3Sub = document.getElementById('p3Sub');
  var p3Time = document.getElementById('p3Time');
  var p3Play = document.getElementById('p3Play');
  var p3Pause = document.getElementById('p3Pause');
  var p3Fs = document.getElementById('p3Fs');
  var p3Hint = document.getElementById('p3Hint');

  function recoCategory() {
    return A.MOODS[state.moodIndex].cat;
  }

  songCols.innerHTML = '';
  A.CATEGORIES.forEach(function (cat, ci) {
    var col = document.createElement('div');
    col.className = 'p3-col';

    var head = document.createElement('div');
    head.className = 'p3-colhead';
    var cloud = document.createElement('div');
    cloud.className = 'p3-colcloud';
    var art = document.createElement('img');
    art.src = cat.sm;
    art.alt = '';
    cloud.appendChild(art);
    var nm = document.createElement('span');
    nm.className = 'p3-colname';
    nm.textContent = cat.name;
    head.appendChild(cloud);
    head.appendChild(nm);

    var list = document.createElement('div');
    list.className = 'p3-collist';
    cat.songs.forEach(function (song, si) {
      var b = document.createElement('button');
      b.className = 'p3-song';
      b.setAttribute('data-cat', String(ci));
      b.setAttribute('data-idx', String(si));
      var sp = document.createElement('span');
      sp.textContent = song;
      b.appendChild(sp);
      b.addEventListener('click', function () { startSong(ci, si); });
      list.appendChild(b);
    });

    col.appendChild(head);
    col.appendChild(list);
    songCols.appendChild(col);
  });

  function refreshColumns() {
    syncPlayerUI(Player.state());
  }

  /* 「为你在放」角标：正在播放就跟着那首歌所在的歌单走，
     还没播歌时落在根据当前心情推荐的歌单上 */
  function markActiveColumn(s) {
    var target = s.hasSong ? s.cat : recoCategory();
    Array.prototype.forEach.call(songCols.children, function (col, ci) {
      col.classList.toggle('is-reco', ci === target);
    });
  }

  function startSong(ci, si) {
    Sfx.click(0.6);
    Player.play(ci, si);
    showPlayer();
  }

  function showPlayer() {
    player.classList.add('is-on');
    player.setAttribute('aria-hidden', 'false');
    p3Hint.style.opacity = '0';
  }

  function syncPlayerUI(s) {
    markActiveColumn(s);
    if (!s.hasSong) return;
    p3Title.textContent = s.title;
    p3Sub.textContent = s.category + ' · music therapy';
    p3Time.textContent = Player.fmtTime(s.currentTime) + ' / ' + Player.fmtTime(s.duration);
    /* 播放中：播放键变淡，暂停键可点；暂停中相反 */
    p3Play.classList.toggle('is-off', s.playing);
    p3Pause.classList.toggle('is-off', !s.playing);
    p3Play.setAttribute('aria-disabled', s.playing ? 'true' : 'false');
    p3Pause.setAttribute('aria-disabled', s.playing ? 'false' : 'true');
    player.classList.toggle('is-spinning', s.playing);
    coverArt.src = encodeURI(A.coverFile(s.cat, s.title));
    coverArt.alt = s.title + ' 封面';

    Array.prototype.forEach.call(songCols.querySelectorAll('.p3-song'), function (b) {
      var on = Number(b.getAttribute('data-cat')) === s.cat && Number(b.getAttribute('data-idx')) === s.idx;
      b.classList.toggle('is-playing', on);
    });
    FS.setSong({
      title: s.title,
      playing: s.playing,
      energy: A.CATEGORIES[s.cat].energy,
      cover: A.coverFile(s.cat, s.title),
      lyric: (A.MOODS[state.moodIndex] || {}).poem
    });
  }

  p3Play.addEventListener('click', function () {
    var s = Player.state();
    if (!s.hasSong) return;
    Sfx.click(0.4);
    if (!s.playing) Player.toggle();
  });
  p3Pause.addEventListener('click', function () {
    var s = Player.state();
    if (!s.hasSong) return;
    Sfx.click(0.4);
    if (s.playing) Player.toggle();
  });

  function openFull() {
    var s = Player.state();
    if (!s.hasSong) {
      var ci = recoCategory();
      startSong(ci, 0);
      s = Player.state();
    }
    var cat = A.CATEGORIES[s.cat];
    FS.open({ energy: cat.energy });
    FS.setSong({
      title: s.title,
      playing: s.playing,
      energy: cat.energy,
      cover: A.coverFile(s.cat, s.title),
      lyric: (A.MOODS[state.moodIndex] || {}).poem || '风把云吹低了一点，雨在轻轻数着拍子。'
    });
  }
  p3Fs.addEventListener('click', function () {
    Sfx.click(0.4);
    openFull();
  });

  Player.on('tick', function (s) {
    if (!s.hasSong) return;
    p3Time.textContent = Player.fmtTime(s.currentTime) + ' / ' + Player.fmtTime(s.duration);
  });
  Player.on('change', function (s) {
    if (!s.hasSong) return;
    syncPlayerUI(s);
    if (!player.classList.contains('is-on')) showPlayer();
  });

  /* ============================================================
   * 全屏层：放大 / 缩小 两个图标 + 播放 / 暂停 两个图标
   * ============================================================ */
  document.getElementById('fsShrink').addEventListener('click', function () {
    Sfx.click(0.4);
    FS.close();
  });
  document.getElementById('fsPlay').addEventListener('click', function () {
    var s = Player.state();
    if (!s.hasSong) return;
    Sfx.click(0.4);
    if (!s.playing) Player.toggle();
  });
  document.getElementById('fsPause').addEventListener('click', function () {
    var s = Player.state();
    if (!s.hasSong) return;
    Sfx.click(0.4);
    if (s.playing) Player.toggle();
  });
  FS.onClose(function () { /* 缩小回 page3，音乐继续 */ });

  /* 全屏里的日记本入口 */
  document.getElementById('fsDiary').addEventListener('click', function () {
    Sfx.click();
    state.diaryFrom = 'fs';
    FS.close(true);
    go('page4');
  });

  /* ============================================================
   * page4 记日记
   * ============================================================ */
  var p4Body = document.getElementById('p4Body');
  var p4Meta = document.getElementById('p4Meta');
  var p4Save = document.getElementById('p4Save');
  var p4Back = document.getElementById('p4Back');
  var diaryKey = null;

  function prettyDate(k) {
    var parts = k.split('-');
    return Number(parts[0]) + '年' + Number(parts[1]) + '月' + Number(parts[2]) + '日';
  }

  function enterDiary() {
    diaryKey = Store.todayKey();
    var entry = Store.get(diaryKey);
    if (entry && typeof entry.moodIndex === 'number') state.moodIndex = entry.moodIndex;
    var mood = A.MOODS[state.moodIndex];
    var s = Player.state();
    p4Meta.textContent = prettyDate(diaryKey) + ' · ' + mood.name + (s.hasSong ? ' · ' + s.title : '');
    p4Body.textContent = (entry && entry.diary) ? entry.diary : '';
    p4Body.scrollTop = 0;
  }

  p4Body.addEventListener('paste', function (e) {
    e.preventDefault();
    var text = '';
    if (e.clipboardData) text = e.clipboardData.getData('text/plain');
    if (!text) return;
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    range.deleteContents();
    var node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.setEndAfter(node);
    sel.removeAllRanges();
    sel.addRange(range);
  });

  /* 后退：回到打开日记之前的状态（从全屏进来的就回全屏） */
  p4Back.addEventListener('click', function () {
    Sfx.click(0.5);
    var from = state.diaryFrom;
    state.diaryFrom = 'page3';
    if (from === 'fs') {
      openFull();
    } else {
      go('page3');
    }
  });

  p4Save.addEventListener('click', function () {
    Sfx.click();
    var diary = (p4Body.innerText || '').replace(/\u00a0/g, ' ').trim();
    var s = Player.state();
    var key = Store.todayKey();
    Store.set(key, {
      moodIndex: state.moodIndex,
      category: s.hasSong ? s.cat : null,
      song: s.hasSong ? s.title : null,
      diary: diary
    });
    state.diaryFrom = 'page3';
    Player.stop(1200);
    go('page5');
  });

  /* ============================================================
   * page5 最近四周
   * ============================================================ */
  var p5Board = document.getElementById('p5Board');
  var p5Grid = document.getElementById('p5Grid');

  function renderStrip() {
    var now = new Date();
    CAL.renderStrip(p5Grid, Store.all(), now);
  }

  function enterCalendar() {
    Sfx.click();
    go('page6');
  }
  p5Board.addEventListener('click', enterCalendar);
  p5Board.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enterCalendar(); }
  });

  /* ============================================================
   * page6 整年心情日历 + 当月放大
   * ============================================================ */
  var p6Months = document.getElementById('p6Months');
  var p6Close = document.getElementById('p6Close');
  var p6Seed = document.getElementById('p6Seed');
  var p6Clear = document.getElementById('p6Clear');
  var p6Zoom = document.getElementById('p6Zoom');
  var p6ZoomBody = document.getElementById('p6ZoomBody');
  var p6ZoomClose = document.getElementById('p6ZoomClose');

  function cellTipHandlers() {
    return {
      onCellEnter: function (k, e, ev) {
        if (!e) { tipShow(ev, k + ' · 这一天还没有记录'); return; }
        var mood = A.MOODS[e.moodIndex] || A.MOODS[2];
        var text = k + ' · ' + mood.name;
        if (e.song) text += ' · ' + e.song;
        if (e.diary) text += '\n' + e.diary.slice(0, 40);
        tipShow(ev, text);
      },
      onCellMove: function (ev) { tipShow(ev, tip.textContent); },
      onCellLeave: tipHide
    };
  }

  function renderYear() {
    var handlers = cellTipHandlers();
    handlers.onMonthClick = function (m) { openMonth(m); };
    CAL.renderYear(p6Months, A.YEAR, Store.all(), new Date(), handlers);
  }

  function openMonth(m) {
    Sfx.click();
    state.zoomMonth = m;
    var handlers = cellTipHandlers();
    p6ZoomBody.innerHTML = '';
    p6ZoomBody.appendChild(CAL.buildMonthCard(A.YEAR, m, Store.all(), new Date(), Object.assign(handlers, { zoom: true })));
    p6Zoom.classList.add('is-on');
    p6Zoom.setAttribute('aria-hidden', 'false');
  }

  function closeMonth() {
    if (!p6Zoom.classList.contains('is-on')) return;
    Sfx.click(0.5);
    tipHide();
    p6Zoom.classList.remove('is-on');
    p6Zoom.setAttribute('aria-hidden', 'true');
    state.zoomMonth = null;
  }

  p6ZoomClose.addEventListener('click', closeMonth);
  p6Zoom.addEventListener('click', function (e) {
    if (e.target === p6Zoom) closeMonth();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.zoomMonth !== null) closeMonth();
  });

  p6Close.addEventListener('click', function () {
    Sfx.click();
    tipHide();
    go('page3');
  });

  p6Seed.addEventListener('click', function () {
    Sfx.click(0.4);
    Store.seed();
    renderYear();
  });
  p6Clear.addEventListener('click', function () {
    Sfx.click(0.4);
    Store.clear();
    renderYear();
  });

  /* ============================================================
   * 启动
   * ============================================================ */
  function boot() {
    if (!Store.available()) {
      document.getElementById('storageNote').hidden = false;
    }
    paintMood();
    refreshColumns();
    renderStrip();
    document.getElementById('page1').classList.add('is-active');
    state.page = 'page1';
  }

  boot();
})();
