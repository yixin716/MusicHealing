/* ============================================================
 * data.js —— 全部素材 / 文案 / 歌曲清单的唯一数据源
 * 想换素材或换歌：只改这里（或直接替换同名图片、音频文件）。
 * ============================================================ */
window.APP = (function () {
  'use strict';

  var DIR = {
    art: '美术素材/',
    sfx: '音效/',
    audio: '音源/',
    p1: '美术素材/page1-初始页面/',
    p2: '美术素材/page2-选择心情/',
    p3: '美术素材/page3-选歌听歌/',
    p4: '美术素材/page4-记录日记/',
    p5: '美术素材/page5-查看日历/',
    p6: '美术素材/page6-日历详情/',
    ph: '美术素材/_占位图/'
  };

  /* 五种情绪，顺序固定：生气 → 开心 → 平静 → 沮丧 → 忧郁 */
  var MOODS = [
    { key: 'angry', name: '生气', color: '#FFB4B4', deep: '#E08A88', icon: '心情图标_生气.png', cloud: '云朵_生气.png', cat: 0, poem: '先把这口气放下，让鼓点替你说话。' },
    { key: 'happy', name: '开心', color: '#FFE08A', deep: '#D3A23F', icon: '心情图标_开心.png', cloud: '云朵_开心.png', cat: 0, poem: '好心情要放大声一点。' },
    { key: 'calm',  name: '平静', color: '#A8E6CF', deep: '#4E9C80', icon: '心情图标_平静.png', cloud: '云朵_平静.png', cat: 2, poem: '风把云吹低了一点，雨在轻轻数着拍子。' },
    { key: 'down',  name: '沮丧', color: '#A9C9F5', deep: '#4F729B', icon: '心情图标_沮丧.png', cloud: '云朵_沮丧.png', cat: 1, poem: '难过也没关系，先在这里坐一会儿。' },
    { key: 'blue',  name: '忧郁', color: '#CFC9DD', deep: '#6C6584', icon: '图标_忧郁.png',   cloud: '云朵_忧郁.png',   cat: 3, poem: '把声音调小一点，让它陪你待着。' }
  ];

  /* 四个歌单分类，每类 5 首；音频文件名与「音源」文件夹里的完全一致 */
  var CATEGORIES = [
    { name: '欢快振奋', color: '#FFD98E', energy: 1.00, sm: DIR.p3 + '粉小云.PNG',
      songs: ['A Beautiful Day', 'Lunatic Ideas', 'Make It Happen', 'Moon and Sun', 'Popcorn'] },
    { name: '梦幻空灵', color: '#D9CFF0', energy: 0.55, sm: DIR.p3 + '蓝小云.PNG',
      songs: ['Flying', 'Golden Ratio', 'Night in Lounge', 'Nocturnal Echoes', 'Winter Song'] },
    { name: '平静舒缓', color: '#A8E6CF', energy: 0.35, sm: DIR.p3 + '黄小云.PNG',
      songs: ['Feelings', 'Innocence', 'Sunny guitar', 'Sweet Dreams', 'Sweetness'] },
    { name: '自然白噪', color: '#BFD8C6', energy: 0.18, sm: DIR.p3 + '绿小云.PNG',
      songs: ['Cafe', 'Raining', 'Sea Wave', 'Sound of Insects', 'Stream'] }
  ];

  var WEEK_CHAR = ['日', '一', '二', '三', '四', '五', '六'];

  function songFile(catIndex, songIndex) {
    var c = CATEGORIES[catIndex], s = c.songs[songIndex];
    return DIR.audio + c.name + '/' + s + '.mp3';
  }
  function coverFile(catIndex, song) {
    var c = CATEGORIES[catIndex];
    return DIR.p3 + '歌曲封面_' + c.name + '_' + String(song).replace(/ /g, '_') + '.png';
  }
  function moodIcon(moodIndex) {
    return DIR.p6 + MOODS[moodIndex].icon;
  }
  function cssUrl(p) {
    return 'url("' + p + '")';
  }

  return {
    DIR: DIR,
    MOODS: MOODS,
    CATEGORIES: CATEGORIES,
    WEEK_CHAR: WEEK_CHAR,
    STAGE: { w: 1920, h: 1080 },
    TODAY: '2026-11-20',
    YEAR: 2026,
    songFile: songFile,
    coverFile: coverFile,
    moodIcon: moodIcon,
    cssUrl: cssUrl,
    sfx: { float: DIR.sfx + '音效_漂浮.mp3', click: DIR.sfx + '音效_点击.mp3' },
    art: {
      kid: DIR.p1 + '小孩.png',
      bubbleLg: DIR.p1 + '情绪泡泡_大.png',
      bubbleSm: DIR.p1 + '情绪泡泡_小.png',
      cloud: DIR.p2 + '云朵.png',
      box: DIR.p2 + '说明框_01.png',
      line1: DIR.p2 + '线条一（细短.PNG',
      line2: DIR.p2 + '线条二（较长.PNG',
      hand: DIR.p2 + '手_01.png',
      board: DIR.p3 + '歌曲推荐板.png',
      column: DIR.p3 + '推荐板歌单边框.png',
      playerFrame: DIR.p3 + '播放器_外框_01.png',
      coverFrame: DIR.p3 + '播放器_歌曲封面_01.png',
      vinyl: DIR.p3 + '播放器_黑胶碟片_01.png',
      diary: DIR.p4 + '日记框_01.png',
      diaryLineShort: DIR.p4 + '日记线_短_01.png',
      diaryLineLong: DIR.p4 + '日记线_长_01.png',
      calendar: DIR.p5 + '日历_01.png',
      calendarGrid: DIR.p5 + '日历_可交互区域.png',
      sheet: DIR.p6 + '日历外框.png',
      emptyIcon: DIR.p6 + '心情图标_空.png',
      hintP1: DIR.p1 + '提示语_01.png',
      bg: '美术素材/背景/'
    },
    placeholder: {
      diaryIcon: DIR.ph + '日记本图标_占位.svg',
      closeIcon: DIR.ph + '关闭按钮_占位.svg',
      saveIcon: DIR.ph + '保存今日心情_占位.svg',
      zoomIn: DIR.ph + '放大按钮_占位.svg',
      zoomOut: DIR.ph + '缩小按钮_占位.svg',
      back: DIR.ph + '后退按钮_占位.svg',
      closeIcon2: DIR.ph + '关闭按钮_占位.svg'
    }
  };
})();
