'use strict';
const { createSquishyEngine } = require('../../engine/core.js');

const FILL_OPTIONS = [
  { name: '原味', hex: '', swatch: 'conic-gradient(#f5e6c8,#e8c59e,#f7efe0,#d7b28c,#f5e6c8)' },
  { name: '蛋黄', hex: 'f4a21d', swatch: '#f4a21d' },
  { name: '草莓', hex: 'f47b96', swatch: '#f47b96' },
  { name: '芋泥', hex: 'a984d9', swatch: '#a984d9' },
  { name: '抹茶', hex: '6dc79a', swatch: '#6dc79a' },
  { name: '焦糖', hex: 'd8853a', swatch: '#d8853a' },
  { name: '星空', hex: '6ee7f7', swatch: 'linear-gradient(135deg,#2a2159,#6d55b8,#6ee7f7)' }
];

const SHELL_COLORS = [
  { name: '草莓粉', hex: 'f49bb2', swatch: '#f49bb2' },
  { name: '奶白', hex: 'f5ede0', swatch: '#f5ede0' },
  { name: '薄荷青', hex: '8dd7c7', swatch: '#8dd7c7' },
  { name: '焦糖金', hex: 'd99546', swatch: '#d99546' },
  { name: '香芋紫', hex: 'b89be6', swatch: '#b89be6' },
  { name: '天空蓝', hex: '7fd8f5', swatch: '#7fd8f5' },
  { name: '暗夜黑', hex: '3d3740', swatch: '#3d3740' }
];

const STUDIO_FILL_COLORS = FILL_OPTIONS.filter(o => o.hex !== '');

const STUDIO_FILL2_COLORS = [
  { name: '无', hex: '', swatch: 'conic-gradient(#e7e1d6,#d1c7b8,#f3eee5,#d1c7b8)' },
  { name: '草莓', hex: 'f47b96', swatch: '#f47b96' },
  { name: '蛋黄', hex: 'f4a21d', swatch: '#f4a21d' },
  { name: '抹茶', hex: '6dc79a', swatch: '#6dc79a' },
  { name: '芋泥', hex: 'a984d9', swatch: '#a984d9' },
  { name: '焦糖', hex: 'd8853a', swatch: '#d8853a' },
  { name: '星空', hex: '6ee7f7', swatch: 'linear-gradient(135deg,#2a2159,#6d55b8,#6ee7f7)' }
];

const THREAD_OPTIONS = [
  { name: '无', val: 'none', bg: 'transparent' },
  { name: '红白', val: 'red-white', bg: 'repeating-linear-gradient(135deg,#b83a28 0 4px,#fff7e8 4px 8px)' },
  { name: '麻绳', val: 'caramel', bg: 'linear-gradient(90deg,#a46a35,#d8a878,#a46a35)' },
  { name: '粉线', val: 'pink', bg: 'linear-gradient(90deg,#e88ca5,#ffd4df,#e88ca5)' },
  { name: '薄荷', val: 'mint', bg: 'linear-gradient(90deg,#4fb39b,#c4f2e6,#4fb39b)' },
  { name: '金线', val: 'gold', bg: 'linear-gradient(90deg,#c9972c,#ffe99f,#c9972c)' }
];

const SHAPE_OPTIONS = [
  { name: '圆卵', key: 'round' },
  { name: '方砖', key: 'brick' },
  { name: '甜甜圈', key: 'donut' },
  { name: '爱心', key: 'heart' },
  { name: '小熊', key: 'bear' },
  { name: '水晶', key: 'crystal' }
];

const STYLE_OPTIONS = [
  { name: '薄糖壳', key: 'sugar' },
  { name: '酥脆饼', key: 'cookie' },
  { name: '厚蜡壳', key: 'wax' }
];

const VISCOSITY_OPTIONS = [
  { name: '稀流心', val: 0 },
  { name: '丝滑稠', val: 1 },
  { name: '厚拉丝', val: 2 }
];

const LEVEL_OPTIONS = [
  { name: '关', val: 0 },
  { name: '轻柔', val: 1 },
  { name: '标准', val: 2 },
  { name: '强烈', val: 3 }
];

const SOUND_OPTIONS = [
  { name: '关', val: 0 },
  { name: '轻声', val: 1 },
  { name: '标准', val: 2 }
];

const BUBBLE_OPTIONS = [
  { name: '关', val: 0 },
  { name: '微泡', val: 1 },
  { name: '爆气', val: 2 }
];

const S = 432;

Page({
  data: {
    headerTop: 88,
    boardSize: 340,
    boardTop: 180,
    guideTop: 530,
    toppingBottom: 140,
    toolsBottom: 88,
    footerBottom: 24,
    state: {
      index: 32,
      name: '美乃滋炸鸡腿',
      tag: '爆浆',
      badge: '第二弹',
      countText: '01 / 18',
      isExtra: true,
      isDark: false,
      bagged: false,
      unbaggableHighlight: false,
      level: 2,
      soundLevel: 1,
      activeTopping: null
    },
    titleClass: '',
    hint: '',
    toast: '',
    dualMode: false,
    toppingOpen: false,
    toppings: [],
    shelfOpen: false,
    seriesTabs: [],
    activeSeriesKey: 'all',
    searchQuery: '',
    searchPlaceholder: '搜300款名称或标签（夜光/茶点/宇宙）',
    shelfScore: '',
    filteredCount: 0,
    visibleCards: [],
    thumbMap: {},
    settingsOpen: false,
    diyFill: '',
    diyViscosity: 1,
    diyThread: 'none',
    diyBubbles: 0,
    hapticText: '手机短震已就绪，强度随设备而异。',
    fillOptions: FILL_OPTIONS,
    studioShellColors: SHELL_COLORS,
    studioFillColors: STUDIO_FILL_COLORS,
    studioFill2Colors: STUDIO_FILL2_COLORS,
    threadOptions: THREAD_OPTIONS,
    shapeOptions: SHAPE_OPTIONS,
    styleOptions: STYLE_OPTIONS,
    viscosityOptions: VISCOSITY_OPTIONS,
    levelOptions: LEVEL_OPTIONS,
    soundOptions: SOUND_OPTIONS,
    bubbleOptions: BUBBLE_OPTIONS,
    studioOpen: false,
    studioShellPrev: '',
    studioInnerPrev: '',
    studio: {
      name: '',
      shapeKey: 'round',
      shellHex: 'f49bb2',
      shellStyle: 'sugar',
      fillHex: 'ffe08a',
      fillHex2: 'f47b96',
      viscosity: 1,
      bagged: false,
      thread: 'none',
      bubbles: 0,
      sparkles: true,
      dark: false
    }
  },

  onLoad() {
    this._playing = true;
    this._mirrored = new Set();
    this._shakerDown = false;
    this._thumbCache = Object.create(null);
    this._thumbToken = 0;
    this._thumbTimer = null;
    this._toastTimer = null;
    this._allFiltered = [];
    this._renderCount = 12;
    this._savedCustom = [];
    this._studioShellImg = null;
    this._studioInnerImg = null;
    this._lastMoveTs = 0;
    this._lastSnapSig = '';
    this._computeLayout(false);
  },

  onReady() {
    this._initCanvases();
  },

  onShow() {
    this._playing = true;
    if (this._engine) {
      this._engine.onShow();
      this._measureBoardRect();
    }
  },

  onHide() {
    this._playing = false;
    this._mirrored.clear();
    this._shakerDown = false;
    this._stopThumbBatch();
    if (this._engine) this._engine.onHide();
  },

  onUnload() {
    this._playing = false;
    this._stopThumbBatch();
    if (this._toastTimer) clearTimeout(this._toastTimer);
    if (this._engine) {
      this._engine.destroy();
      this._engine = null;
    }
  },

  onShareAppMessage() {
    const name = (this.data.state && this.data.state.name) || '脆皮捏捏';
    return {
      title: '再捏一颗 · ' + name + '，超解压脆皮捏捏乐！',
      path: '/pages/index/index'
    };
  },

  onShareTimeline() {
    const total = this._engine ? this._engine.getItemsMeta().length : 300;
    return {
      title: '再捏一颗 · ' + total + '款电子脆皮捏捏乐'
    };
  },

  noop() {},

  _computeLayout(toppingOpen) {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const W = win.windowWidth || 375;
    const H = win.windowHeight || 667;
    const safe = win.safeArea || {};
    const bottomInset = Math.max(0, H - (safe.bottom || H));
    let capsuleBottom = (win.statusBarHeight || 20) + 44;
    try {
      const mr = wx.getMenuButtonBoundingClientRect();
      if (mr && mr.bottom) capsuleBottom = mr.bottom;
    } catch (_) {}

    const headerTop = Math.ceil(capsuleBottom + 8);
    const footerBottom = Math.ceil(bottomInset + 14);
    const toolsBottom = footerBottom + 54;
    const toppingBottom = toolsBottom + 42;
    const headerBottom = headerTop + 56;
    const lowerReserve = toppingOpen ? toppingBottom + 132 : toolsBottom + 86;
    const availH = Math.max(200, H - headerBottom - lowerReserve);
    const boardSize = Math.floor(Math.min(W * (toppingOpen ? 0.84 : 0.92), availH, 410));
    const boardTop = Math.floor(headerBottom + (availH - boardSize) * 0.44);
    const guideTop = Math.min(H - toolsBottom - 62, boardTop + boardSize + 10);

    this._win = win;
    this.setData({
      headerTop,
      boardSize,
      boardTop,
      guideTop,
      toppingBottom,
      toolsBottom,
      footerBottom
    }, () => this._measureBoardRect());
  },

  _initCanvases() {
    const q = wx.createSelectorQuery().in(this);
    q.select('#surface').fields({ node: true, size: true });
    q.select('#beat').fields({ node: true, size: true });
    q.select('#thumbCv').fields({ node: true, size: true });
    q.exec((res) => {
      if (!res || !res[0] || !res[0].node) {
        this._showToast('画布初始化失败，请重试');
        return;
      }
      const surfRes = res[0];
      const beatRes = res[1];
      const thumbRes = res[2];
      const win = this._win || (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync());
      const dpr = Math.min(2, win.pixelRatio || 2);

      this._surfaceCanvas = surfRes.node;
      this._beatCanvas = beatRes && beatRes.node ? beatRes.node : null;
      this._thumbCanvas = thumbRes && thumbRes.node ? thumbRes.node : null;

      const SURF_PX = 360;
      this._surfaceCanvas.width = SURF_PX;
      this._surfaceCanvas.height = SURF_PX;
      if (this._beatCanvas) {
        this._beatCanvas.width = 206;
        this._beatCanvas.height = 28;
      }
      if (this._thumbCanvas) {
        this._thumbCanvas.width = 128;
        this._thumbCanvas.height = 128;
      }

      const engine = createSquishyEngine({
        api: wx,
        screenCanvas: this._surfaceCanvas,
        beatCanvas: this._beatCanvas,
        thumbCanvas: this._thumbCanvas,
        windowWidth: win.windowWidth,
        windowHeight: win.windowHeight,
        dpr,
        onState: (snap) => this._applySnapshot(snap),
        onHint: (msg) => this.setData({ hint: msg || '' }),
        onToast: (msg) => this._showToast(msg),
        isPlaying: () => this._playing && !this.data.shelfOpen && !this.data.settingsOpen && !this.data.studioOpen
      });
      this._engine = engine;

      this._restoreCustomSlimes();
      const meta = engine.getItemsMeta();
      let startId = 32;
      try {
        const lastRaw = wx.getStorageSync('squeeze.last');
        if (lastRaw !== '' && lastRaw !== null && lastRaw !== undefined) {
          const parsed = Number(lastRaw);
          if (Number.isInteger(parsed) && parsed >= 0 && parsed < meta.length) startId = parsed;
        }
      } catch (_) {}

      const toppings = engine.getToppingTypes ? engine.getToppingTypes() : [];
      const hapticText = engine.getHapticStatus ? engine.getHapticStatus() : '手机短震已就绪，强度随设备而异。';
      this.setData({
        toppings,
        hapticText,
        searchPlaceholder: '搜' + meta.length + '款名称或标签（夜光/茶点/宇宙）'
      });

      engine.start(startId);
      if (engine.updateWood) engine.updateWood();
      this._measureBoardRect();
    });
  },

  _measureBoardRect() {
    wx.createSelectorQuery().in(this).select('#surface').boundingClientRect((rect) => {
      if (rect && rect.width) this._boardRect = rect;
    }).exec();
  },

  _applySnapshot(snap) {
    if (!snap) return;
    const diy = snap.diyState || {};
    const fillHex = (diy.fillHex || '').toLowerCase();
    const viscosity = diy.viscosity === 0 || diy.viscosity === 2 ? diy.viscosity : 1;
    const thread = diy.thread || 'none';
    const bubbles = diy.bubbles || 0;
    const hint = snap.hint !== undefined ? snap.hint : this.data.hint;
    const sig = [
      snap.index, snap.name, snap.tag, snap.badge, snap.countText,
      snap.isDark ? 1 : 0, snap.bagged ? 1 : 0, snap.unbaggableHighlight ? 1 : 0,
      hint, snap.level, snap.soundLevel, snap.activeTopping || '',
      snap.triedCount, snap.totalCount, fillHex, viscosity, thread, bubbles
    ].join('|');
    if (sig === this._lastSnapSig) return;
    this._lastSnapSig = sig;
    const name = snap.name || '';
    const titleClass = name.length >= 7 ? 'xlong' : name.length === 6 ? 'long' : '';
    this.setData({
      state: snap,
      titleClass,
      hint,
      diyFill: fillHex,
      diyViscosity: viscosity,
      diyThread: thread,
      diyBubbles: bubbles
    });
    if (snap.isDark !== this._lastDark) {
      this._lastDark = snap.isDark;
      try {
        wx.setBackgroundColor({ backgroundColor: snap.isDark ? '#141928' : '#e5c3a1' });
      } catch (_) {}
    }
  },

  _showToast(msg) {
    if (!msg) return;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this.setData({ toast: msg });
    this._toastTimer = setTimeout(() => this.setData({ toast: '' }), 1800);
  },

  _mapTouch(t) {
    const winW = (this._win && this._win.windowWidth) || 375;
    const fallbackLeft = Math.max(0, (winW - this.data.boardSize) * 0.5);
    const r = this._boardRect || { left: fallbackLeft, top: this.data.boardTop, width: this.data.boardSize, height: this.data.boardSize };
    const hasLocal = typeof t.x === 'number' && (t.x !== 0 || t.y !== 0 || !t.clientX);
    const lx = hasLocal ? t.x : (t.clientX - r.left);
    const ly = hasLocal ? t.y : (t.clientY - r.top);
    const force = typeof t.force === 'number' && t.force > 0 ? t.force : 0.5;
    return [
      Math.max(0, Math.min(S, lx * S / r.width)),
      Math.max(0, Math.min(S, ly * S / r.height)),
      force
    ];
  },

  onTouchStart(e) {
    if (!this._engine) return;
    this._lastMoveTs = 0;
    const list = e.changedTouches || [];
    if (!list.length) return;
    if (this.data.toppingOpen && this.data.state.activeTopping) {
      this._shakerDown = true;
      const [x, y] = this._mapTouch(list[0]);
      this._engine.moveShaker(x, y, true);
      return;
    }
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const id = t.identifier === undefined ? i : t.identifier;
      const [x, y, force] = this._mapTouch(t);
      this._engine.press(id, x, y, force);
      if (this.data.dualMode) {
        this._mirrored.add(id);
        this._engine.press(-id - 10, S - x, S - y, force);
      }
    }
  },

  onTouchMove(e) {
    if (!this._engine) return;
    const now = Date.now();
    if (now - (this._lastMoveTs || 0) < 24) return;
    this._lastMoveTs = now;
    const list = e.changedTouches || [];
    if (!list.length) return;
    if (this.data.toppingOpen && this.data.state.activeTopping) {
      const [x, y] = this._mapTouch(list[0]);
      this._engine.moveShaker(x, y, this._shakerDown);
      return;
    }
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const id = t.identifier === undefined ? i : t.identifier;
      const [x, y, force] = this._mapTouch(t);
      this._engine.move(id, x, y, force);
      if (this._mirrored.has(id)) {
        this._engine.move(-id - 10, S - x, S - y, force);
      }
    }
  },

  onTouchEnd(e) {
    this._endTouches(e, false);
  },

  onTouchCancel(e) {
    this._endTouches(e, true);
  },

  _endTouches(e, cancel) {
    if (!this._engine) return;
    this._lastMoveTs = 0;
    const list = e.changedTouches || [];
    if (this.data.toppingOpen && this.data.state.activeTopping) {
      this._shakerDown = false;
      if (list.length) {
        const [x, y] = this._mapTouch(list[0]);
        this._engine.moveShaker(x, y, false);
      }
      return;
    }
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const id = t.identifier === undefined ? i : t.identifier;
      if (!cancel) {
        const [x, y, force] = this._mapTouch(t);
        this._engine.move(id, x, y, force);
      }
      this._engine.lift(id, cancel);
      if (this._mirrored.has(id)) {
        const mid = -id - 10;
        if (!cancel) {
          const [x, y, force] = this._mapTouch(t);
          this._engine.move(mid, S - x, S - y, force);
        }
        this._engine.lift(mid, cancel);
        this._mirrored.delete(id);
      }
    }
    if (cancel) {
      this._mirrored.clear();
      this._engine.cancelAll();
    }
  },

  _saveLast(id) {
    try { wx.setStorageSync('squeeze.last', String(id)); } catch (_) {}
  },

  _chooseItem(id) {
    if (!this._engine) return;
    this._closeToppingBar(true);
    this._mirrored.clear();
    this._saveLast(id);
    this._engine.choose(id);
  },

  onCycleSeries() {
    if (!this._engine) return;
    this._closeToppingBar(true);
    this._engine.cycleSeries();
    if (this.data.state) this._saveLast(this.data.state.index);
  },

  onReset() {
    if (!this._engine) return;
    this._closeToppingBar(true);
    this._engine.reset();
  },

  onNext() {
    if (!this._engine) return;
    this._closeToppingBar(true);
    this._engine.next();
    if (this.data.state) this._saveLast(this.data.state.index);
  },

  onToggleBuzz() {
    if (!this._engine) return;
    const next = this.data.state.level ? 0 : 2;
    this._engine.setLevel(next);
    this._showToast(next ? '震动已开启 · 长按打开调馅' : '震动已关闭 · 长按打开调馅');
  },

  onToggleBag() {
    if (!this._engine) return;
    const was = this.data.state.bagged;
    this._engine.toggleBag();
    this._showToast(was ? '已拆袋' : '已套袋');
  },

  onToggleDual() {
    if (this.data.toppingOpen) this._closeToppingBar(true);
    const next = !this.data.dualMode;
    this.setData({ dualMode: next });
    this._showToast(next ? '双指模式已开启' : '双指模式已关闭');
  },

  /* Topping Shaker Bar */
  onToggleToppingBar() {
    if (!this._engine) return;
    if (this.data.toppingOpen) {
      this._closeToppingBar(false);
      return;
    }
    this._mirrored.clear();
    this._engine.cancelAll();
    const list = this.data.toppings;
    const first = (this.data.state && this.data.state.activeTopping) || (list[0] && list[0].id) || 'sesame';
    this.setData({ dualMode: false, toppingOpen: true });
    this._computeLayout(true);
    this._engine.setActiveTopping(first);
    this._showToast('按住移动小料罐即可倾倒');
  },

  _closeToppingBar(silent) {
    this._shakerDown = false;
    if (!this.data.toppingOpen) return;
    this.setData({ toppingOpen: false });
    this._computeLayout(false);
    if (this._engine) this._engine.setActiveTopping(null);
    if (!silent) this._showToast('撒好啦，快捏开试试');
  },

  onSelectTopping(e) {
    const id = e.currentTarget.dataset.id;
    if (!id || !this._engine) return;
    this._engine.setActiveTopping(id);
  },

  onShakeOnce() {
    if (!this._engine) return;
    const id = this.data.state.activeTopping || 'sesame';
    this._engine.sprinkleBurst(id, 216, 200, 16);
  },

  onClearToppings() {
    if (!this._engine) return;
    this._engine.clearToppings();
    this._showToast('已清空小料');
  },

  onFinishToppings() {
    this._closeToppingBar(false);
  },

  /* Catalog Overlay */
  openShelf() {
    if (!this._engine) return;
    this._closeToppingBar(true);
    this._mirrored.clear();
    this._engine.cancelAll();
    const meta = this._engine.getItemsMeta();
    const cur = meta[this.data.state.index];
    const activeKey = (cur && cur.seriesKey) || 'all';
    const tabs = this._engine.getSeriesList().map(s => ({
      key: s.key,
      label: s.label,
      count: (s.ids || []).length
    }));
    this.setData({
      shelfOpen: true,
      seriesTabs: tabs,
      activeSeriesKey: activeKey,
      searchQuery: '',
      searchPlaceholder: '搜' + meta.length + '款名称或标签（夜光/茶点/宇宙）'
    });
    this._renderShelf(activeKey, '');
  },

  closeShelf() {
    this._stopThumbBatch();
    this.setData({ shelfOpen: false });
    if (this._engine) {
      this._engine.onShow();
      this._engine.redrawNow();
    }
  },

  onSelectSeries(e) {
    const key = e.currentTarget.dataset.key;
    if (!key) return;
    this.setData({ activeSeriesKey: key, searchQuery: '' });
    this._renderShelf(key, '');
  },

  onSearchInput(e) {
    const q = (e.detail && e.detail.value) || '';
    this.setData({ searchQuery: q });
    this._renderShelf(this.data.activeSeriesKey, q);
  },

  _renderShelf(seriesKey, query) {
    if (!this._engine) return;
    this._stopThumbBatch();
    const meta = this._engine.getItemsMeta();
    const seriesList = this._engine.getSeriesList();
    const totalTried = meta.filter(m => m.tried).length;
    const q = (query || '').trim().toLowerCase();
    let list;
    let scoreText;

    if (q) {
      list = meta.filter(m => {
        const hay = (m.name + ' ' + (m.bagTitle || '') + ' ' + (m.bagSubtitle || '') + ' ' + (m.tag || '') + ' ' + (m.badge || '')).toLowerCase();
        return hay.indexOf(q) >= 0;
      });
      scoreText = '命中 ' + list.length + ' · ' + totalTried + '/' + meta.length;
    } else {
      const entry = seriesList.find(s => s.key === seriesKey) || seriesList[0];
      const idSet = new Set(entry.ids || []);
      list = (entry.ids || []).map(id => meta[id]).filter(Boolean);
      if (entry.key === 'all') {
        scoreText = totalTried + ' / ' + meta.length;
      } else {
        const done = list.filter(m => m.tried || (idSet.has(m.id) && m.tried)).length;
        scoreText = done + '/' + list.length + ' · ' + totalTried + '/' + meta.length;
      }
    }

    this._allFiltered = list;
    this._renderCount = 12;
    const visible = list.slice(0, this._renderCount);
    this.setData({
      filteredCount: list.length,
      visibleCards: visible,
      shelfScore: scoreText
    }, () => this._pumpVisibleThumbs());
  },

  onLoadMoreCards() {
    if (this._renderCount >= this._allFiltered.length) return;
    this._renderCount = Math.min(this._allFiltered.length, this._renderCount + 12);
    this.setData({
      visibleCards: this._allFiltered.slice(0, this._renderCount)
    }, () => this._pumpVisibleThumbs());
  },

  _stopThumbBatch() {
    this._thumbToken++;
    if (this._thumbTimer) {
      clearTimeout(this._thumbTimer);
      this._thumbTimer = null;
    }
  },

  _pumpVisibleThumbs() {
    if (!this._engine || !this.data.shelfOpen) return;
    const token = this._thumbToken;
    const pending = [];
    const visible = this.data.visibleCards;
    for (let i = 0; i < visible.length; i++) {
      const id = visible[i].id;
      if (!this._thumbCache[id]) pending.push(id);
    }
    if (!pending.length) return;

    const step = () => {
      if (token !== this._thumbToken || !this.data.shelfOpen || !this._engine) return;
      const id = pending.shift();
      try {
        const url = this._engine.getThumbnailDataUrl(id);
        if (url) {
          this._thumbCache[id] = url;
          this.setData({ ['thumbMap.' + id]: url });
        }
      } catch (_) {}
      if (pending.length) this._thumbTimer = setTimeout(step, 20);
      else this._thumbTimer = null;
    };
    this._thumbTimer = setTimeout(step, 20);
  },

  onPickItem(e) {
    const id = Number(e.currentTarget.dataset.id);
    if (!Number.isInteger(id)) return;
    this.closeShelf();
    this._chooseItem(id);
  },

  onRandomItem() {
    if (!this._engine) return;
    const meta = this._engine.getItemsMeta();
    const curId = this.data.state.index;
    const untried = meta.filter(m => !m.tried && m.id !== curId);
    const pool = untried.length ? untried : meta.filter(m => m.id !== curId);
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    this.closeShelf();
    this._chooseItem(pick.id);
    this._showToast('随机选中 · ' + pick.name);
  },

  onCreateFromEmpty() {
    this.closeShelf();
    this.openStudio();
  },

  /* Clean 调馅 Modal */
  openSettings() {
    if (!this._engine) return;
    this._engine.cancelAll();
    this.setData({
      settingsOpen: true,
      hapticText: this._engine.getHapticStatus ? this._engine.getHapticStatus() : this.data.hapticText
    });
  },

  closeSettings() {
    this.setData({ settingsOpen: false });
    if (this._engine) this._engine.onShow();
  },

  onSelectFill(e) {
    const hex = e.currentTarget.dataset.hex;
    if (hex === undefined || !this._engine) return;
    this._engine.setDiy({ fillHex: hex });
    try { wx.setStorageSync('squeeze.fillHex', hex); } catch (_) {}
    this.setData({ diyFill: hex });
  },

  onSwirlMix() {
    if (!this._engine) return;
    const hex = this.data.diyFill || 'f47b96';
    this._engine.dropColorSwirl(hex);
    this._showToast('已挤入一勺新颜色，去揉匀混色吧！');
  },

  onResetFill() {
    if (!this._engine) return;
    this._engine.setDiy({ fillHex: '' });
    try { wx.setStorageSync('squeeze.fillHex', ''); } catch (_) {}
    this.setData({ diyFill: '' });
    this._showToast('已恢复原馅');
  },

  onSelectViscosity(e) {
    const val = Number(e.currentTarget.dataset.val);
    if (!this._engine) return;
    this._engine.setDiy({ viscosity: val });
    try { wx.setStorageSync('squeeze.viscosity', String(val)); } catch (_) {}
    this.setData({ diyViscosity: val });
  },

  onSelectLevel(e) {
    const val = Number(e.currentTarget.dataset.val);
    if (!this._engine) return;
    this._engine.setLevel(val);
  },

  onSelectSound(e) {
    const val = Number(e.currentTarget.dataset.val);
    if (!this._engine) return;
    this._engine.setSound(val);
  },

  onSelectThread(e) {
    const val = e.currentTarget.dataset.val;
    if (!this._engine) return;
    this._engine.setDiy({ thread: val });
    try { wx.setStorageSync('squeeze.thread', val); } catch (_) {}
    this.setData({ diyThread: val });
  },

  onSelectBubbles(e) {
    const val = Number(e.currentTarget.dataset.val);
    if (!this._engine) return;
    this._engine.setDiy({ bubbles: val });
    try { wx.setStorageSync('squeeze.bubbles', String(val)); } catch (_) {}
    this.setData({ diyBubbles: val });
  },

  /* Standalone DIY Studio */
  openStudio() {
    if (!this._engine) return;
    this._closeToppingBar(true);
    this._mirrored.clear();
    this._engine.cancelAll();
    this.setData({ studioOpen: true }, () => {
      setTimeout(() => this._initStudioPreview(), 40);
    });
  },

  closeStudio() {
    this._studioPreviewCanvas = null;
    this.setData({ studioOpen: false });
    if (this._engine) this._engine.onShow();
  },

  _initStudioPreview() {
    if (!this.data.studioOpen) return;
    wx.createSelectorQuery().in(this).select('#diyPreview').fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0] || !res[0].node) return;
      this._studioPreviewCanvas = res[0].node;
      this._studioPreviewCanvas.width = 320;
      this._studioPreviewCanvas.height = 320;
      this._renderStudioPreview();
    });
  },

  _renderStudioPreview() {
    if (!this._engine || !this._studioPreviewCanvas || !this._engine.renderCustomPreview) return;
    const cfg = Object.assign({}, this.data.studio, {
      shellImg: this._studioShellImg,
      innerImg: this._studioInnerImg
    });
    try {
      this._engine.renderCustomPreview(this._studioPreviewCanvas, cfg);
    } catch (_) {}
  },

  _patchStudio(patch) {
    const next = Object.assign({}, this.data.studio, patch);
    this.setData({ studio: next }, () => this._renderStudioPreview());
  },

  onStudioName(e) {
    const name = (e.detail && e.detail.value) || '';
    this.setData({ 'studio.name': name });
  },
  onStudioShape(e) { this._patchStudio({ shapeKey: e.currentTarget.dataset.key }); },
  onStudioStyle(e) { this._patchStudio({ shellStyle: e.currentTarget.dataset.key }); },
  onStudioShellHex(e) { this._patchStudio({ shellHex: e.currentTarget.dataset.hex }); },
  onStudioFillHex(e) { this._patchStudio({ fillHex: e.currentTarget.dataset.hex }); },
  onStudioFill2Hex(e) { this._patchStudio({ fillHex2: e.currentTarget.dataset.hex }); },
  onStudioViscosity(e) { this._patchStudio({ viscosity: Number(e.currentTarget.dataset.val) }); },
  onStudioThread(e) { this._patchStudio({ thread: e.currentTarget.dataset.val }); },
  onStudioBubbles(e) { this._patchStudio({ bubbles: Number(e.currentTarget.dataset.val) }); },
  onStudioToggleBag() { this._patchStudio({ bagged: !this.data.studio.bagged }); },
  onStudioToggleDark() { this._patchStudio({ dark: !this.data.studio.dark }); },
  onStudioToggleSpark() { this._patchStudio({ sparkles: !this.data.studio.sparkles }); },

  _loadImageFromPath(tempPath, targetSize, cb) {
    const hostCanvas = this._studioPreviewCanvas || this._surfaceCanvas;
    if (!hostCanvas || !hostCanvas.createImage || !wx.createOffscreenCanvas) {
      this._showToast('当前环境不支持图片导入');
      return;
    }
    const img = hostCanvas.createImage();
    img.onload = () => {
      try {
        const off = wx.createOffscreenCanvas({ type: '2d', width: targetSize, height: targetSize });
        const ctx = off.getContext('2d');
        const iw = img.width || targetSize;
        const ih = img.height || targetSize;
        const side = Math.min(iw, ih);
        const sx = (iw - side) * 0.5;
        const sy = (ih - side) * 0.5;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
        cb(off);
      } catch (_) {
        this._showToast('图片处理失败，请换一张');
      }
    };
    img.onerror = () => this._showToast('图片读取失败');
    img.src = tempPath;
  },

  onPickStudioShell() {
    if (!wx.chooseMedia) {
      this._showToast('请在真机微信中导入图片');
      return;
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: (res) => {
        const path = res.tempFiles && res.tempFiles[0] && res.tempFiles[0].tempFilePath;
        if (!path) return;
        this._loadImageFromPath(path, S * 2, (cv) => {
          this._studioShellImg = cv;
          this.setData({ studioShellPrev: path }, () => this._renderStudioPreview());
          this._showToast('已导入脆皮图片');
        });
      }
    });
  },

  onClearStudioShell() {
    this._studioShellImg = null;
    this.setData({ studioShellPrev: '' }, () => this._renderStudioPreview());
  },

  onPickStudioInner() {
    if (!wx.chooseMedia) {
      this._showToast('请在真机微信中导入图片');
      return;
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: (res) => {
        const path = res.tempFiles && res.tempFiles[0] && res.tempFiles[0].tempFilePath;
        if (!path) return;
        this._loadImageFromPath(path, S, (cv) => {
          this._studioInnerImg = cv;
          this.setData({ studioInnerPrev: path }, () => this._renderStudioPreview());
          this._showToast('已导入内芯图片');
        });
      }
    });
  },

  onClearStudioInner() {
    this._studioInnerImg = null;
    this.setData({ studioInnerPrev: '' }, () => this._renderStudioPreview());
  },

  _restoreCustomSlimes() {
    if (!this._engine || !this._engine.restoreCustomSlimes) return;
    try {
      const raw = wx.getStorageSync('squeeze.customSlimes');
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      const restored = this._engine.restoreCustomSlimes(list);
      const nextList = Array.isArray(restored) ? restored : list;
      let migrated = nextList.length !== list.length;
      if (!migrated) {
        for (let i = 0; i < list.length; i++) {
          if (!nextList[i] || !list[i] || nextList[i].id !== list[i].id) {
            migrated = true;
            break;
          }
        }
      }
      this._savedCustom = nextList;
      if (migrated) {
        try { wx.setStorageSync('squeeze.customSlimes', JSON.stringify(nextList)); } catch (_) {}
      }
    } catch (_) {}
  },

  onStudioSave() {
    if (!this._engine || !this._engine.registerCustomSlime) return;
    const s = this.data.studio;
    const label = (s.name || '').trim() || ('我的脆皮' + (this._savedCustom.length + 1));
    const cfg = {
      name: label,
      shapeKey: s.shapeKey,
      shellHex: s.shellHex || 'f49bb2',
      shellStyle: s.shellStyle,
      fillHex: s.fillHex || 'ffe08a',
      fillHex2: s.fillHex2 || '',
      viscosity: s.viscosity,
      bagged: s.bagged,
      thread: s.thread,
      bubbles: s.bubbles,
      sparkles: s.sparkles,
      dark: s.dark
    };
    const newId = this._engine.registerCustomSlime(cfg);
    if (this._engine.loadCustomSlimeMedia) {
      this._engine.loadCustomSlimeMedia(newId, this._studioShellImg, this._studioInnerImg);
    }
    this._savedCustom.push(Object.assign({}, cfg, { id: newId }));
    try {
      wx.setStorageSync('squeeze.customSlimes', JSON.stringify(this._savedCustom));
    } catch (_) {}
    delete this._thumbCache[newId];
    this.setData({ ['thumbMap.' + newId]: '' });
    this._engine.setDiy({
      fillHex: '',
      shellHex: '',
      thread: cfg.thread,
      bubbles: cfg.bubbles,
      viscosity: cfg.viscosity
    });
    this.closeStudio();
    this._chooseItem(newId);
    this._showToast('已保存「' + label + '」，开捏吧！');
  }
});
