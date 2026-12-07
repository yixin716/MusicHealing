/* ============================================================
 * calendar.js —— page5 的 28 天预览 + page6 的 12 个月心情日历 + 当月放大
 * ============================================================ */
window.CalendarView = (function () {
  'use strict';

  var A = window.APP;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }

  /* 直接把颜色与图片写到元素上：inline 样式里的 url() 以文档（index.html）为基准，
     不会像 CSS 变量那样被替换到 css/ 目录下导致 404。 */
  function paintIcon(el, moodIndex) {
    var m = A.MOODS[moodIndex] || A.MOODS[2];
    var url = 'url("' + A.moodIcon(moodIndex) + '")';
    el.style.backgroundColor = m.color;
    el.style.backgroundImage = url;
    el.style.webkitMaskImage = url;
    el.style.maskImage = url;
  }

  function paintEmpty(el) {
    var url = 'url("' + A.art.emptyIcon + '")';
    el.style.backgroundColor = '#8A8A8A';
    el.style.backgroundImage = url;
    el.style.webkitMaskImage = url;
    el.style.maskImage = url;
  }

  /* 只是「有没有记录」的用法：不依赖 is-today 的方框高亮 */
  var WEEK_IMG = null;
  function weekImgs() {
    if (!WEEK_IMG) {
      WEEK_IMG = A.WEEK_CHAR.map(function (ch) {
        return A.cssUrl(A.DIR.p6 + '日历日期字体_' + ch + '.png');
      });
    }
    return WEEK_IMG;
  }

  /* ---------- page5：以今天为终点的 28 格（对齐 日历_可交互区域 的 7×4） ---------- */
  function renderStrip(container, entries, today) {
    container.innerHTML = '';
    var base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    for (var i = 27; i >= 0; i--) {
      var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
      var k = keyOf(d.getFullYear(), d.getMonth(), d.getDate());
      var e = entries[k];
      var cell = document.createElement('div');
      cell.className = 'p5-cell';
      var icon = document.createElement('div');
      icon.className = 'p5-mi mood-icon';
      if (e && typeof e.moodIndex === 'number') {
        cell.classList.add('is-filled');
        paintIcon(icon, e.moodIndex);
      } else {
        paintEmpty(icon);
      }
      cell.appendChild(icon);
      cell.title = k + (e ? ' · ' + (A.MOODS[e.moodIndex] || {}).name : ' · 没有记录');
      container.appendChild(cell);
    }
  }

  /* ---------- 一个月卡片（年视图与放大共用） ---------- */
  function buildMonthCard(year, m, entries, today, opts) {
    opts = opts || {};
    var todayK = keyOf(today.getFullYear(), today.getMonth(), today.getDate());
    var imgs = weekImgs();

    var card = document.createElement('div');
    card.className = 'p6-month' + (opts.zoom ? ' p6-month--zoom' : '');

    var head = document.createElement('div');
    head.className = 'p6-mhead';
    var name = document.createElement('span');
    name.className = 'p6-mname';
    name.textContent = (m + 1) + '月';
    var stat = document.createElement('span');
    stat.className = 'p6-mstat';
    head.appendChild(name);
    head.appendChild(stat);

    var week = document.createElement('div');
    week.className = 'p6-week';
    for (var wi = 0; wi < 7; wi++) {
      var wcell = document.createElement('i');
      wcell.setAttribute('style', 'background-image:' + imgs[wi] + ';');
      week.appendChild(wcell);
    }

    var days = document.createElement('div');
    days.className = 'p6-days';

    var first = new Date(year, m, 1);
    var padCount = first.getDay();          /* 周日=0，与表头「日 一 二 …」一致 */
    var total = new Date(year, m + 1, 0).getDate();
    var recorded = 0;

    for (var p = 0; p < padCount; p++) {
      var padCell = document.createElement('div');
      padCell.className = 'p6-day is-pad';
      days.appendChild(padCell);
    }
    for (var d = 1; d <= total; d++) {
      var k = keyOf(year, m, d);
      var e = entries[k];
      var cell = document.createElement('div');
      cell.className = 'p6-day';
      var num = document.createElement('b');
      num.textContent = d;
      cell.appendChild(num);

      var mi = document.createElement('div');
      mi.className = 'p6-mi mood-icon';
      if (e && typeof e.moodIndex === 'number') {
        recorded++;
        paintIcon(mi, e.moodIndex);
      } else {
        cell.classList.add('is-empty');
        paintEmpty(mi);
      }
      if (k > todayK) cell.classList.add('is-future');
      cell.appendChild(mi);

      (function (kk, ee, el) {
        el.addEventListener('mouseenter', function (ev) {
          if (opts.onCellEnter) opts.onCellEnter(kk, ee, ev);
        });
        el.addEventListener('mousemove', function (ev) {
          if (opts.onCellMove) opts.onCellMove(ev);
        });
        el.addEventListener('mouseleave', function () {
          if (opts.onCellLeave) opts.onCellLeave();
        });
      })(k, e, cell);

      days.appendChild(cell);
    }

    stat.textContent = recorded ? ('记录 ' + recorded + ' 天') : '';
    card.appendChild(head);
    card.appendChild(week);
    card.appendChild(days);
    return card;
  }

  /* ---------- page6：整年 12 个月 ---------- */
  function renderYear(container, year, entries, today, opts) {
    opts = opts || {};
    container.innerHTML = '';
    for (var m = 0; m < 12; m++) {
      var card = buildMonthCard(year, m, entries, today, opts);
      (function (mm, el) {
        el.addEventListener('click', function (ev) {
          if (opts.onMonthClick) opts.onMonthClick(mm, ev);
        });
      })(m, card);
      container.appendChild(card);
    }
  }

  return {
    renderStrip: renderStrip,
    renderYear: renderYear,
    buildMonthCard: buildMonthCard,
    keyOf: keyOf
  };
})();
