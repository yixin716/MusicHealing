/* ============================================================
 * store.js —— 心情记录持久化（localStorage，失败自动退到内存）
 * 数据结构：
 *   { version: 1, entries: { "YYYY-MM-DD": { moodIndex, song, category, diary, updatedAt } } }
 * ============================================================ */
window.Store = (function () {
  'use strict';

  var KEY = 'musicTherapy.v1';
  var memory = null;
  var persistent = true;

  function blank() { return { version: 1, entries: {} }; }

  function load() {
    if (memory) return memory;
    try {
      var raw = window.localStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      memory = (parsed && parsed.entries) ? parsed : blank();
    } catch (e) {
      persistent = false;
      memory = blank();
    }
    return memory;
  }

  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(memory));
    } catch (e) {
      persistent = false;
    }
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function keyOf(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }

  function todayKey() {
    var t = new Date();
    return keyOf(t.getFullYear(), t.getMonth(), t.getDate());
  }

  function todayParts() {
    var t = new Date();
    return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
  }

  /* 演示数据：2026-01-01 起到今天为止，约 62% 的天数有记录，用固定种子保证每次一致 */
  function seed() {
    var db = load();
    var t = todayParts();
    var seedNum = 20261120;
    function rnd() {
      seedNum = (seedNum * 1103515245 + 12345) % 2147483648;
      return seedNum / 2147483648;
    }
    var notes = [
      '今天下了很久的雨，听着雨声把窗户关小了一点。',
      '和朋友聊了很久，心情像被晒过的被子。',
      '有点累，但还是把该做的事做完了。',
      '单曲循环了三首，走着走着自己就好了。',
      '没什么特别的，只是安静地坐了一会儿。',
      '被一件小事惹到了，后来听歌听忘了。',
      '今天的天空很好看，值得记一下。'
    ];
    var moods = [0, 1, 2, 3, 4];
    for (var mm = 0; mm <= t.m; mm++) {
      var days = new Date(t.y, mm + 1, 0).getDate();
      var limit = (mm === t.m) ? t.d : days;
      for (var dd = 1; dd <= limit; dd++) {
        var k = keyOf(t.y, mm, dd);
        if (db.entries[k]) continue;
        if (rnd() > 0.62) continue;
        var mi = moods[Math.floor(rnd() * 5) % 5];
        var catIdx = window.APP.MOODS[mi].cat;
        var songs = window.APP.CATEGORIES[catIdx].songs;
        db.entries[k] = {
          moodIndex: mi,
          category: catIdx,
          song: songs[Math.floor(rnd() * songs.length) % songs.length],
          diary: notes[Math.floor(rnd() * notes.length) % notes.length],
          updatedAt: k + 'T20:00:00.000Z'
        };
      }
    }
    persist();
    return db.entries;
  }

  return {
    available: function () { load(); return persistent; },
    all: function () { return load().entries; },
    get: function (k) { return load().entries[k] || null; },
    todayKey: todayKey,
    todayParts: todayParts,
    keyOf: keyOf,
    set: function (k, patch) {
      var db = load();
      var cur = db.entries[k] || {};
      for (var key in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, key)) cur[key] = patch[key];
      }
      cur.updatedAt = new Date().toISOString();
      db.entries[k] = cur;
      persist();
      return cur;
    },
    clear: function () { memory = blank(); persist(); return memory.entries; },
    seed: seed
  };
})();
