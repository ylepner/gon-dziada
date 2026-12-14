import Phaser from 'phaser';
import { CFG } from '../config.js';
import { createSim, step, modeAt, eggHit, shoes, trip, banana } from '../sim.js';
import { setupCam, txt, bubble, button } from '../ui.js';
import { buildStadium } from '../art.js';
import { sfx, initAudio, CAROL_SECONDS } from '../audio.js';

const { W, H, GROUND_Y, PLAYER_X } = CFG;

const OBSTACLES = {
  cone: { tex: 'cone', w: 14, h: 28 },
  hurdle: { tex: 'hurdle', w: 42, h: 30 },
  bag: { tex: 'bag', w: 38, h: 22 },
};

const RELAY_Q = 'Już się zapisałeś na sztafetę?';

const QUOTES = [
  RELAY_Q,
  'Ktoś widział Olimpię?',
];

const DZIAD_TAUNTS = ['Nie dogonisz!', 'Bananowiec mój!', 'Ha ha ha!'];

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  // ------------------------------------------------------------------ setup
  create() {
    setupCam(this);
    initAudio();
    this.sim = createSim();
    this.state = 'run';
    this.paused = false;
    this.t = 0;
    this.items = [];
    this.eggs = [];
    this.bananas = 0;
    this.eggsLeft = CFG.EGGS;
    this.py = GROUND_Y;
    this.pvy = 0;
    this.jumpBuf = 0;
    this.stumbleBlink = 0;
    this.afterT = 0;
    this.spawnIn = 650;
    this.nextShoeM = 40;
    this.bananaRainObjs = [];
    this.group = null;
    this.modal = false;
    this.replyPending = false;
    this.lastLap = 0;
    this.speech = null;
    this.nextCloudM = 60;
    this.nextEggM = 35;
    this.quotes = Phaser.Utils.Array.Shuffle([...QUOTES]);
    this.lastCoach = '';
    this.lastModeIdx = 0;
    this.coachCd = 0;
    this.tauntCd = 8;
    this.firedEvents = new Set();
    this.darkOn = false;
    this.darkAlpha = 0;
    this.dziadStun = 0;
    this.curSpeedPx = 0;
    this.cakeFree = false;
    this.endScroll = 0;

    this.bg = buildStadium(this);
    this.buildActors();
    this.buildDark();
    this.buildHud();
    this.buildControls();

    this.onVis = () => { if (document.hidden && this.state === 'run') this.setPaused(true); };
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => document.removeEventListener('visibilitychange', this.onVis));

    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.time.delayedCall(500, () => this.flash('4× SZYBKO!', '#ff7a5c'));
    this.coachSay('Spokojnie, to dopiero rozgrzewka!', 'coach');
  }

  buildActors() {
    this.shadowP = this.add.ellipse(PLAYER_X, GROUND_Y + 1, 30, 7, 0x000000, 0.35).setDepth(19);
    this.player = this.add.image(PLAYER_X, GROUND_Y, 'pl1').setOrigin(0.5, 1).setScale(3).setDepth(21);
    this.dziadX = PLAYER_X + CFG.START_GAP * CFG.GAP_PX_PER_M;
    this.shadowD = this.add.ellipse(this.dziadX, GROUND_Y + 1, 32, 7, 0x000000, 0.35).setDepth(19);
    this.dziad = this.add.image(this.dziadX, GROUND_Y, 'dz1').setOrigin(0.5, 1).setScale(3).setDepth(20);
    this.cake = this.add.image(0, 0, 'cake').setScale(2).setDepth(22);
    this.yolk = this.add.image(0, 0, 'splat').setScale(3).setDepth(23).setVisible(false);
    this.boostGlow = this.add.ellipse(PLAYER_X, GROUND_Y - 25, 56, 70, 0xffe135, 0.25).setDepth(18).setVisible(false);
  }

  buildDark() {
    if (this.textures.exists('dark')) this.textures.remove('dark');
    this.darkTex = this.textures.createCanvas('dark', W, H);
    this.darkTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.darkCtx = this.darkTex.context;
    this.dark = this.add.image(0, 0, 'dark').setOrigin(0).setDepth(50).setVisible(false);
  }

  buildHud() {
    const D = 100;
    this.add.image(22, 18, 'banana').setScale(2).setDepth(D);
    this.tBan = txt(this, 36, 18, '0', 17, '#ffe135', { oy: 0.5 }).setDepth(D);
    this.add.image(92, 18, 'egg').setScale(2).setDepth(D);
    this.tEgg = txt(this, 104, 18, String(CFG.EGGS), 17, '#ffffff', { oy: 0.5 }).setDepth(D);
    // little wooden sign: "jaja Daniela"
    const sg = this.add.graphics().setDepth(D);
    sg.fillStyle(0x000000, 0.3); sg.fillRoundedRect(139, 9, 84, 20, 3);
    sg.fillStyle(0x8a5a2b, 1); sg.fillRoundedRect(137, 6, 84, 20, 3);
    sg.lineStyle(2, 0x5a3a18, 1); sg.strokeRoundedRect(137, 6, 84, 20, 3);
    txt(this, 179, 16, 'jaja Daniela', 11, '#fff3d0', { ox: 0.5, oy: 0.5, st: 2, stroke: '#3a2208' }).setDepth(D);

    // mute + pause
    this.tMute = txt(this, 278, 17, sfx.muted ? '✕' : '♪', 18, '#ffffff', { ox: 0.5, oy: 0.5 }).setDepth(D);
    this.add.zone(278, 17, 40, 40).setInteractive().setDepth(D + 5).on('pointerdown', () => {
      this.tMute.setText(sfx.toggle() ? '✕' : '♪');
    });
    this.tPause = txt(this, 326, 17, 'II', 17, '#ffffff', { ox: 0.5, oy: 0.5 }).setDepth(D);
    this.add.zone(326, 17, 44, 40).setInteractive().setDepth(D + 5).on('pointerdown', () => this.setPaused(!this.paused));

    // interval badge, distance, lap
    this.badge = this.add.graphics().setDepth(D);
    this.tMode = txt(this, 66, 46, 'SZYBKO 1/4', 13, '#ffffff', { ox: 0.5, oy: 0.5, st: 2 }).setDepth(D + 1);
    this.tDist = txt(this, 350, 46, '0 m', 17, '#ffffff', { ox: 1, oy: 0.5 }).setDepth(D);
    this.tLap = txt(this, 262, 46, 'Kółko 1', 12, '#cfe3ff', { ox: 1, oy: 0.5, st: 2 }).setDepth(D);
    this.badgeKey = null;

    // gap to Dziad
    this.tGap = txt(this, 180, 70, '', 14, '#ffffff', { ox: 0.5, oy: 0.5 }).setDepth(D);
    this.bar = this.add.graphics().setDepth(D);
    this.barRunner = this.add.image(0, 90, 'pl1').setScale(0.9).setOrigin(0.5, 0.5).setDepth(D + 1);
    this.barDziad = this.add.image(350, 90, 'dz1').setScale(0.9).setOrigin(0.5, 0.5).setDepth(D + 1);
    this.setBadge(true, 1);
  }

  buildControls() {
    const D = 100;
    const mk = (x, color, label, sub) => {
      const g = this.add.graphics().setDepth(D);
      g.fillStyle(0x000000, 0.35); g.fillCircle(x + 2, 578 + 5, 46);
      g.fillStyle(color, 1); g.fillCircle(x, 578, 46);
      g.lineStyle(4, 0xffffff, 0.9); g.strokeCircle(x, 578, 46);
      const t = txt(this, x, 570, label, 18, '#ffffff', { ox: 0.5, oy: 0.5 }).setDepth(D + 1);
      const s = txt(this, x, 592, sub, 11, '#ffffff', { ox: 0.5, oy: 0.5, st: 2 }).setDepth(D + 1);
      return { g, t, s };
    };
    this.btnJump = mk(90, 0x2e9d4f, 'SKOK', '▲');
    this.btnEgg = mk(270, 0xd98a1f, 'JAJKO', '');
    this.eggIcon = this.add.image(270, 596, 'egg').setScale(1.5).setDepth(D + 1);
    this.tEggBtn = txt(this, 284, 596, '×' + CFG.EGGS, 12, '#ffffff', { ox: 0, oy: 0.5, st: 2 }).setDepth(D + 1);

    // big thumb zones: left half = jump, right half = egg
    const zl = this.add.zone(0, 508, W / 2, H - 508).setOrigin(0).setInteractive().setDepth(90);
    const zr = this.add.zone(W / 2, 508, W / 2, H - 508).setOrigin(0).setInteractive().setDepth(90);
    zl.on('pointerdown', () => this.pressJump());
    zr.on('pointerdown', () => this.pressEgg());

    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', () => this.pressJump());
    kb?.on('keydown-UP', () => this.pressJump());
    kb?.on('keydown-X', () => this.pressEgg());
    kb?.on('keydown-E', () => this.pressEgg());
    kb?.on('keydown-RIGHT', () => this.pressEgg());
    kb?.on('keydown-P', () => this.setPaused(!this.paused));
  }

  // ------------------------------------------------------------------ input
  pressJump() {
    if (this.modal) return;
    if (this.paused) { this.setPaused(false); return; }
    if (this.state !== 'run') return;
    this.jumpBuf = 0.12;
    this.pulse(this.btnJump);
  }

  pressEgg() {
    if (this.modal) return;
    if (this.paused) { this.setPaused(false); return; }
    if (this.state !== 'run') return;
    this.pulse(this.btnEgg);
    if (this.eggsLeft <= 0) {
      sfx.play('empty');
      this.float(PLAYER_X, this.py - 70, 'BRAK JAJ!', '#ff8a8a');
      return;
    }
    this.eggsLeft--;
    sfx.play('throw');
    const e = this.add.image(PLAYER_X + 16, this.py - 42, 'egg').setScale(1.6).setDepth(24);
    this.eggs.push({ obj: e, vy: -20 });
    this.refreshEggs();
  }

  refreshEggs() {
    this.tEgg.setText(String(this.eggsLeft)).setColor(this.eggsLeft < 0 ? '#ff6b6b' : '#ffffff');
    if (this.eggsLeft < 0) {
      // eggs owed: make it unmistakable on the button
      this.eggIcon.setVisible(false);
      this.tEggBtn.setText('MINUS ' + Math.abs(this.eggsLeft)).setOrigin(0.5, 0.5).setPosition(270, 596).setFontSize(16).setStroke('#a00000', 5);
    } else {
      this.eggIcon.setVisible(true);
      this.tEggBtn.setText('×' + this.eggsLeft).setOrigin(0, 0.5).setPosition(284, 596).setFontSize(12).setStroke('#000000', 2);
    }
    this.btnEgg.t.setAlpha(this.eggsLeft > 0 ? 1 : 0.5);
    this.tweens.add({ targets: this.tEgg, scale: 1.4, duration: 80, yoyo: true });
  }

  pulse(btn) {
    this.tweens.add({ targets: [btn.t], scale: 1.25, duration: 70, yoyo: true });
  }

  setPaused(p) {
    if (this.modal) return;
    if (this.state !== 'run' && p) return;
    this.paused = p;
    this.time.paused = p;
    if (p) {
      this.tweens.pauseAll();
      this.pauseUi = [
        this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setDepth(200).setInteractive().on('pointerdown', () => this.setPaused(false)),
        txt(this, 180, 270, 'PAUZA', 40, '#ffe135', { ox: 0.5, oy: 0.5, st: 6 }).setDepth(201),
        txt(this, 180, 330, 'Dotknij ekranu,\naby wrócić do biegu', 15, '#ffffff', { ox: 0.5, oy: 0.5, align: 'center' }).setDepth(201),
      ];
    } else {
      this.tweens.resumeAll();
      this.pauseUi?.forEach((o) => o.destroy());
      this.pauseUi = null;
    }
  }

  // ------------------------------------------------------------------ helpers
  float(x, y, str, color = '#ffffff', size = 15) {
    const t = txt(this, x, y, str, size, color, { ox: 0.5, oy: 0.5 }).setDepth(115);
    this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  flash(str, color = '#ffffff', ms = 1300) {
    const t = txt(this, 180, 235, str, 26, color, { ox: 0.5, oy: 0.5, st: 6, align: 'center', w: 330 }).setDepth(118);
    t.setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
    return t;
  }

  // Dialogue from the coach / a club member, shown as a portrait bubble under the HUD.
  coachSay(str, who = 'coach', ms = 2400) {
    if (this.speech) this.speech.destroy();
    const tex = who === 'coach' ? 'co1' : who === 'member' ? 'm3_1' : who;
    const label = who === 'coach' ? 'TRENER' : 'KLUBOWICZ';
    if (who === 'coach') this.lastCoach = str;
    const t = txt(this, 0, 0, str, 14, '#10142b', { st: 0, w: 220, ox: 0, oy: 0.5, align: 'left' });
    const w = Math.max(t.width + 74, 150);
    const h = Math.max(t.height + 26, 56);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3); g.fillRoundedRect(-w / 2 + 2, 3, w, h, 8);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(-w / 2, 0, w, h, 8);
    const pic = this.add.image(-w / 2 + 22, h / 2 + 4, tex).setScale(2).setOrigin(0.5, 0.5);
    const lab = txt(this, -w / 2 + 44, 10, label, 9, '#8a93b8', { st: 0, ox: 0, oy: 0 });
    t.setPosition(-w / 2 + 44, h / 2 + 6);
    const c = this.add.container(180, 108, [g, pic, lab, t]).setDepth(112).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y: 112, duration: 150 });
    this.tweens.add({ targets: c, alpha: 0, delay: ms, duration: 250, onComplete: () => { c.destroy(); if (this.speech === c) this.speech = null; } });
    this.speech = c;
    this.coachCd = ms / 1000 + 3;
    sfx.play('bubble');
  }

  setBadge(fast, n) {
    const key = `${fast}${n}`;
    if (key === this.badgeKey) return;
    this.badgeKey = key;
    const g = this.badge;
    g.clear();
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(12, 36, 108, 24, 6);
    g.fillStyle(fast ? 0xe5482f : 0x2a8fd6, 1); g.fillRoundedRect(10, 33, 108, 24, 6);
    g.lineStyle(2, 0xffffff, 0.9); g.strokeRoundedRect(10, 33, 108, 24, 6);
    this.tMode.setText(`${fast ? 'SZYBKO' : 'WOLNO'} ${n}/4`).setPosition(64, 45);
  }

  // ------------------------------------------------------------------ world
  addItem(kind, obj, extra = {}) {
    obj.setDepth(extra.depth ?? 17);
    this.items.push({ kind, obj, ...extra });
    return obj;
  }

  spawnPattern() {
    const fast = modeAt(this.sim.m).fast;
    const r = Math.random();
    const x0 = W + 40;
    const obstacle = (x) => {
      const key = Phaser.Utils.Array.GetRandom(Object.keys(OBSTACLES));
      const d = OBSTACLES[key];
      const o = this.add.image(x, GROUND_Y + 2, d.tex).setOrigin(0.5, 1).setScale(3);
      this.addItem('obs', o, { w: d.w, h: d.h });
      return d;
    };
    const ban = (x, y) => {
      const b = this.add.image(x, y, 'banana').setScale(2.2);
      this.addItem('ban', b, { depth: 18 });
    };
    if (r < 0.28) {
      obstacle(x0);
    } else if (r < 0.52) {
      // jump over the obstacle through an arch of bananas
      obstacle(x0);
      [[-42, 66], [-14, 88], [14, 88], [42, 66]].forEach(([dx, h]) => ban(x0 + dx, GROUND_Y - h));
    } else if (r < 0.72) {
      const n = Phaser.Math.Between(3, 5);
      for (let i = 0; i < n; i++) ban(x0 + i * 26, GROUND_Y - 16);
    } else if (r < 0.88) {
      // floating chain, needs a jump
      const n = Phaser.Math.Between(3, 5);
      for (let i = 0; i < n; i++) ban(x0 + i * 28, GROUND_Y - 62 - Math.sin((i / (n - 1)) * Math.PI) * 26);
    } else {
      obstacle(x0);
      obstacle(x0 + 200);
    }
    const rare = (key, tex, scale, y, label) => {
      const x = x0 + 260;
      const o = this.add.image(x, y, tex).setScale(scale);
      const glow = this.add.ellipse(x, y, 46, 38, 0xffe135, 0.3).setDepth(17);
      this.tweens.add({ targets: glow, alpha: 0.1, scale: 1.3, duration: 400, yoyo: true, repeat: -1 });
      const extras = [glow];
      if (label) extras.push(txt(this, x, y - 26, label, 10, '#ffe135', { ox: 0.5, oy: 0.5, st: 3 }).setDepth(19));
      this.addItem(key, o, { depth: 18, extras });
      this.spawnIn += 300;
    };
    const hi = () => (Math.random() < 0.5 ? GROUND_Y - 70 : GROUND_Y - 18);
    if (this.sim.m > this.nextShoeM) {
      rare('shoe', 'shoes', 2.2, GROUND_Y - 72, 'NOWE BUTY = TURBO'); // always high: you have to jump for it
      this.nextShoeM = this.sim.m + Phaser.Math.Between(...CFG.SHOES_EVERY_M);
    } else if (this.sim.m > this.nextCloudM) {
      rare('cloud', 'cloud', 2.4, hi(), 'KLUBOWICZ MÓWI');
      this.nextCloudM = this.sim.m + Phaser.Math.Between(...CFG.CLOUD_EVERY_M);
    } else if (this.sim.m > this.nextEggM) {
      rare('egg', 'egg', 2.6, Phaser.Utils.Array.GetRandom([GROUND_Y - 18, GROUND_Y - 18, GROUND_Y - 72]), 'UMYTE JAJKO');
      this.nextEggM = this.sim.m + Phaser.Math.Between(...CFG.EGG_PICKUP_EVERY_M);
    }
    const gap = Phaser.Math.Between(520, 920) * (fast ? 0.85 : 1);
    this.spawnIn = (this.spawnIn > 0 ? this.spawnIn : 0) + gap;
  }

  scrollWorld(sc) {
    this.bg.stands.tilePositionX += sc * 0.25;
    this.bg.towers.tilePositionX += sc * 0.5;
    this.bg.boards.tilePositionX += sc * 0.8;
    this.bg.grass.tilePositionX += sc * 0.9;
    this.bg.track.tilePositionX += sc;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it.obj.active) { this.items.splice(i, 1); continue; }
      it.obj.x -= sc;
      it.extras?.forEach((e) => { e.x = it.obj.x; });
      if (it.obj.x < -80) { it.obj.destroy(); it.extras?.forEach((e) => e.destroy()); this.items.splice(i, 1); }
    }
  }

  onInterval(md) {
    const col = md.fast ? 0xff7a5c : 0x5cc0ff;
    const line = this.add.rectangle(PLAYER_X, 440, 4, 120, col, 0.8).setDepth(5);
    this.addItem('fx', line, { depth: 5 });
    sfx.play('tick');
    if (md.n === 1) this.flash(md.fast ? '4× SZYBKO!' : '4× WOLNO', md.fast ? '#ff7a5c' : '#5cc0ff', 1000);
  }

  setTowers(on) {
    this.bg.towers.setTexture(on ? 'towerOn' : 'towerOff');
  }

  // ------------------------------------------------------------------ events
  fireOnce(key, cond, fn) {
    if (this.firedEvents.has(key) || !cond) return;
    this.firedEvents.add(key);
    fn();
  }

  storyEvents() {
    const s = this.sim;
    const R = CFG.RACE_M;
    this.fireOnce('lights', s.m >= R * CFG.LIGHTS_OUT_AT, () => this.lightsOff());
    this.fireOnce('lightson', this.darkOn && s.m >= R * CFG.LIGHTS_ON_AT, () => this.lightsOn());
    this.fireOnce('relay', s.m >= R * CFG.RELAY_AT, () => this.askRelay());
    if (this.replyPending) return;
    const lap = Math.floor(s.m / CFG.LAP_M);
    if (lap > (this.lastLap ?? 0)) {
      this.lastLap = lap;
      this.coachSay('Jeszcze jedno kółko!');
      return;
    }
    // the coach keeps talking all the time, also in the dark
    if (this.coachCd > 0 || this.speech) return;
    const md = modeAt(s.m);
    let pool;
    if (s.gap < 12 && s.m > R * 0.5) pool = ['Ostatnie kółko!', 'DASZ RADĘ!'];
    else if (s.gap > 45) pool = ['ŻWAWIEJ!', 'Tempo, tempo!'];
    else if (s.gap < 25) pool = ['DASZ RADĘ!', 'Tak trzymaj!'];
    else pool = md.fast ? ['Tempo, tempo!', 'Ręce luźno!', 'Oddychaj równo!'] : ['Spokojnie, to dopiero rozgrzewka!', 'Plecy prosto!', 'Nie śpimy!'];
    if (this.darkOn) pool = pool.concat(['Biegniemy dalej, bez światła!', 'Patrz pod nogi!']);
    pool = pool.filter((l) => l !== this.lastCoach);
    this.coachSay(Phaser.Utils.Array.GetRandom(pool));
  }

  // Game stops; the player must tap TAK or NIE. The answer appears in the same dialog.
  askRelay() {
    if (this.modal) return;
    this.modal = true;
    this.paused = true;
    this.time.paused = true;
    this.tweens.pauseAll();
    this.speech?.destroy();
    this.speech = null;
    sfx.play('bubble');
    const ui = [];
    const D = 150;
    const overlay = this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setDepth(D).setInteractive();
    ui.push(overlay);
    const g = this.add.graphics().setDepth(D + 1);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(30, 200, 300, 110, 12);
    g.fillTriangle(70, 309, 90, 309, 66, 330);
    ui.push(g);
    ui.push(this.add.image(62, 262, 'm2_1').setScale(3).setDepth(D + 2));
    ui.push(txt(this, 96, 212, 'KLUBOWICZ', 10, '#8a93b8', { st: 0 }).setDepth(D + 2));
    const body = txt(this, 96, 232, RELAY_Q, 17, '#10142b', { st: 0, w: 220 }).setDepth(D + 2);
    ui.push(body);

    const closeDialog = () => {
      ui.forEach((o) => o.destroy());
      this.modal = false;
      this.paused = false;
      this.time.paused = false;
      this.tweens.resumeAll();
      this.jumpBuf = 0;
    };
    const answer = (yes) => {
      buttons.forEach((b) => { b.c.destroy(); b.zone.destroy(); });
      if (yes) {
        this.eggsLeft = Math.min(CFG.EGG_MAX, this.eggsLeft + CFG.RELAY_YES_BONUS);
        body.setText('Brawo! Dostajesz dodatkowe jajo.');
        sfx.play('shoes');
      } else {
        this.eggsLeft -= CFG.RELAY_NO_PENALTY; // may go below zero: eggs found later pay the debt back
        body.setText(`Szkoda... Tracisz ${CFG.RELAY_NO_PENALTY} jajka.`);
        sfx.play('stumble');
      }
      this.refreshEggs();
      // timers/tweens are paused while the dialog is open, so use real timers
      let tapOk = false;
      window.setTimeout(() => { tapOk = true; }, 600);
      overlay.on('pointerdown', () => { if (tapOk) closeDialog(); });
      window.setTimeout(() => { if (this.modal) closeDialog(); }, 3000);
    };
    const yesBtn = button(this, 100, 400, 120, 58, 'TAK', 0x2e9d4f, () => answer(true), 26);
    const noBtn = button(this, 260, 400, 120, 58, 'NIE', 0xd13b3b, () => answer(false), 26);
    const buttons = [yesBtn, noBtn];
    buttons.forEach((b) => { b.c.setDepth(D + 5); b.zone.setDepth(D + 6); ui.push(b.c, b.zone); });
  }

  lightsOn() {
    sfx.play('lightson');
    this.setTowers(true);
    this.tweens.addCounter({
      from: this.darkAlpha, to: 0, duration: 700,
      onUpdate: (tw) => { this.darkAlpha = tw.getValue(); },
      onComplete: () => { this.darkOn = false; this.dark.setVisible(false); },
    });
    this.flash('Światło wróciło!', '#ffe135', 1800);
  }

  lightsOff() {
    this.darkOn = true;
    this.dark.setVisible(true);
    sfx.play('lights');
    [[0, 0.5], [130, 0.05], [260, 0.7], [380, 0.1], [520, 0.9]].forEach(([d, a]) => {
      this.time.delayedCall(d, () => {
        this.darkAlpha = a;
        this.setTowers(a < 0.3);
        if (a > 0.9) this.setTowers(false);
      });
    });
    this.time.delayedCall(700, () => {
      if (this.state !== 'run') return;
      this.flash('Światło na stadionie tylko dla płacących!', '#ffe135', 2800);
    });
  }

  drawDark() {
    const c = this.darkCtx;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, W, H);
    c.fillStyle = `rgba(2,3,12,${this.darkAlpha})`;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => {
      const g = c.createRadialGradient(x, y, r * 0.25, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    hole(PLAYER_X + 10, Math.min(this.py - 24, GROUND_Y - 24), 120);
    if (this.dziad.x < W + 20) hole(this.dziad.x, GROUND_Y - 30, 75);
    this.darkTex.refresh();
  }

  // ------------------------------------------------------------------ main loop
  update(_, delta) {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.t += dt;
    if (this.state === 'run') this.runUpdate(dt);
    else if (this.state === 'ending') this.endingUpdate(dt);
    if (this.darkOn && this.dark.visible) this.drawDark();
  }

  runUpdate(dt) {
    const s = this.sim;
    const pv = step(s, dt);
    const sc = pv * CFG.SCROLL_PX_PER_M * dt;
    this.curSpeedPx = pv * CFG.SCROLL_PX_PER_M;
    this.scrollWorld(sc);

    const md = modeAt(s.m);
    if (md.idx !== this.lastModeIdx) { this.lastModeIdx = md.idx; this.onInterval(md); }

    this.updatePlayer(dt, pv);
    this.spawnIn -= sc;
    if (this.spawnIn <= 0) this.spawnPattern();
    this.collide();
    this.updateEggs(dt);
    this.updateDziad(dt);

    this.coachCd -= dt;
    this.tauntCd -= dt;
    this.storyEvents();
    if (this.tauntCd <= 0 && s.gap > 25 && !this.darkOn) {
      this.tauntCd = Phaser.Math.Between(14, 22);
      bubble(this, this.dziad.x, GROUND_Y - 62, Phaser.Utils.Array.GetRandom(DZIAD_TAUNTS), 1500, { size: 11, w: 100 });
    }
    this.updateHud(md);
    if (s.caught) this.startEnding();
  }

  updatePlayer(dt, pv) {
    const p = this.player;
    // jump
    this.jumpBuf -= dt;
    const onGround = this.py >= GROUND_Y && this.pvy >= 0;
    if (this.jumpBuf > 0 && onGround) {
      this.pvy = -CFG.JUMP_V;
      this.jumpBuf = 0;
      sfx.play('jump');
    }
    this.pvy += CFG.GRAVITY * dt;
    this.py += this.pvy * dt;
    if (this.py >= GROUND_Y) { this.py = GROUND_Y; this.pvy = 0; }
    p.y = this.py;
    this.shadowP.setScale(1 - (GROUND_Y - this.py) / 160, 1).setAlpha(0.35);

    // run animation
    const air = this.py < GROUND_Y;
    p.setTexture('pl' + (air ? 0 : Math.floor(this.t * (6 + pv * 1.1)) % 4));

    // stumble blink
    if (this.sim.stumble > 0) {
      this.stumbleBlink += dt;
      p.setAlpha(Math.floor(this.stumbleBlink * 14) % 2 ? 0.35 : 1);
      p.setAngle(-8);
    } else { p.setAlpha(1); p.setAngle(0); }

    // shoes boost glow + trail
    const boosted = this.sim.boost > 0;
    this.boostGlow.setVisible(boosted).setPosition(PLAYER_X, this.py - 25);
    if (boosted) {
      this.afterT -= dt;
      if (this.afterT <= 0) {
        this.afterT = 0.05;
        const a = this.add.image(PLAYER_X, this.py, p.texture.key).setOrigin(0.5, 1).setScale(3).setAlpha(0.4).setTint(0xffe135);
        this.addItem('fx', a, { depth: 16 });
        this.tweens.add({ targets: a, alpha: 0, duration: 220, onComplete: () => a.destroy() });
      }
    }
  }

  collide() {
    const s = this.sim;
    const cx = PLAYER_X + 2;
    const cy = this.py - 27;
    const jumpH = GROUND_Y - this.py;
    for (const it of this.items) {
      if (!it.obj.active || it.taken) continue;
      if (it.kind === 'obs') {
        if (s.stumble > 0) continue;
        if (Math.abs(it.obj.x - cx) < it.w / 2 + 8 && jumpH < it.h - 4) {
          it.taken = true;
          trip(s);
          sfx.play('stumble');
          this.float(PLAYER_X, this.py - 66, 'AU!', '#ff8a8a');
          this.cameras.main.shake(120, 0.004);
          this.tweens.add({ targets: it.obj, angle: 90, y: GROUND_Y + 2, alpha: 0.5, duration: 200 });
        }
      } else if (it.kind === 'ban') {
        if (Math.abs(it.obj.x - cx) < 20 && Math.abs(it.obj.y - cy) < 28) {
          it.taken = true;
          this.bananas++;
          banana(s);
          sfx.play('banana');
          this.tBan.setText(String(this.bananas));
          this.tweens.add({ targets: this.tBan, scale: 1.4, duration: 80, yoyo: true });
          this.float(it.obj.x, it.obj.y - 8, '+1', '#ffe135', 13);
          it.obj.destroy();
        }
      } else if (it.kind === 'cloud') {
        if (Math.abs(it.obj.x - cx) < 28 && Math.abs(it.obj.y - cy) < 36) {
          it.taken = true;
          if (!this.quotes.length) this.quotes = Phaser.Utils.Array.Shuffle([...QUOTES]);
          const q = this.quotes.pop();
          if (q === RELAY_Q) { it.obj.destroy(); it.extras?.forEach((e) => e.destroy()); this.askRelay(); continue; }
          this.coachSay(q, Phaser.Utils.Array.GetRandom(['m1_1', 'm2_1', 'm3_1', 'm4_1']), 3200);
          this.time.delayedCall(1900, () => {
            if (this.state === 'run') bubble(this, PLAYER_X + 10, this.py - 62, Math.random() < 0.5 ? 'Tak!' : 'Nie.', 1300, { size: 13, w: 60 });
          });
          sfx.play('banana');
          it.obj.destroy(); it.extras?.forEach((e) => e.destroy());
        }
      } else if (it.kind === 'egg') {
        if (Math.abs(it.obj.x - cx) < 26 && Math.abs(it.obj.y - cy) < 34) {
          it.taken = true;
          this.eggsLeft = Math.min(CFG.EGG_MAX, this.eggsLeft + 1);
          this.refreshEggs();
          sfx.play('shoes');
          this.float(it.obj.x, it.obj.y - 8, '+1 umyte jajko', '#ffffff', 13);
          it.obj.destroy(); it.extras?.forEach((e) => e.destroy());
        }
      } else if (it.kind === 'shoe') {
        if (Math.abs(it.obj.x - cx) < 26 && Math.abs(it.obj.y - cy) < 34) {
          it.taken = true;
          shoes(s);
          sfx.play('shoes');
          const line = Phaser.Utils.Array.GetRandom(['O, masz nowe buty!', 'Jakie ładne nowe buty!']);
          bubble(this, PLAYER_X + 10, this.py - 62, line, 2000, { size: 12, w: 130 });
          this.float(PLAYER_X + 40, this.py - 30, 'TURBO!', '#ffe135');
          it.obj.destroy(); it.extras?.forEach((e) => e.destroy());
        }
      }
    }
  }

  updateEggs(dt) {
    const dx = this.dziad.x;
    for (let i = this.eggs.length - 1; i >= 0; i--) {
      const e = this.eggs[i];
      const o = e.obj;
      o.x += 330 * dt;
      e.vy += 140 * dt;
      o.y += e.vy * dt;
      o.angle += 420 * dt;
      const hitY = o.y > GROUND_Y - 62 && o.y < GROUND_Y + 2;
      if (hitY && Math.abs(o.x - dx) < 22 && dx < W + 10) {
        this.eggHitDziad(o.x, o.y);
        o.destroy(); this.eggs.splice(i, 1);
      } else if (o.y > GROUND_Y + 2 || o.x > W + 30) {
        if (o.y > GROUND_Y + 2 && o.x < W) this.splat(o.x, GROUND_Y, 3);
        o.destroy(); this.eggs.splice(i, 1);
      }
    }
  }

  splat(x, y, n) {
    for (let i = 0; i < n; i++) {
      const r = this.add.rectangle(x, y, 4, 4, i % 2 ? 0xffc800 : 0xffffff).setDepth(25);
      this.tweens.add({
        targets: r, x: x + Phaser.Math.Between(-22, 22), y: y - Phaser.Math.Between(6, 26),
        alpha: 0, duration: 400, onComplete: () => r.destroy(),
      });
    }
  }

  eggHitDziad(x, y) {
    eggHit(this.sim);
    this.dziadStun = 0.4;
    sfx.play('hit');
    this.splat(x, y, 8);
    this.float(this.dziad.x, GROUND_Y - 70, 'TRAFIONY!', '#ffe135');
  }

  updateDziad(dt) {
    const s = this.sim;
    const target = PLAYER_X + Math.min(s.gap, CFG.GAP_MAX_DRAWN) * CFG.GAP_PX_PER_M;
    this.dziadX += (target - this.dziadX) * Math.min(1, dt * 8);
    const slowed = s.dSlow > 0;
    this.dziadStun -= dt;
    const fps = slowed ? 5 : 10;
    const hop = slowed ? 0 : Math.abs(Math.sin(this.t * 5)) * 4;
    const d = this.dziad;
    d.setPosition(this.dziadX, GROUND_Y - hop);
    d.setTexture('dz' + Math.floor(this.t * fps) % 4);
    d.setAngle(this.dziadStun > 0 ? -12 : 0);
    d.setTint(slowed ? 0xffeeaa : 0xffffff);
    this.shadowD.setPosition(this.dziadX, GROUND_Y + 1);
    this.cake.setPosition(this.dziadX + 17, GROUND_Y - 30 - hop + (Math.floor(this.t * fps) % 2) * 2);
    this.yolk.setVisible(slowed).setPosition(this.dziadX - 4, GROUND_Y - 36);
  }

  updateHud(md) {
    const s = this.sim;
    this.setBadge(md.fast, md.n);
    this.tDist.setText(`${Math.floor(s.m)} m`);
    this.tLap.setText(`Kółko ${Math.floor(s.m / CFG.LAP_M) + 1}`);
    const gap = Math.max(0, Math.ceil(s.gap));
    this.tGap.setText(`${gap} m do dziada`);
    const frac = 1 - Phaser.Math.Clamp(s.gap / CFG.GAP_MAX_DRAWN, 0, 1);
    const x0 = 24, x1 = 336;
    const g = this.bar;
    g.clear();
    g.fillStyle(0x000000, 0.45); g.fillRoundedRect(x0 - 4, 83, x1 - x0 + 8, 14, 7);
    g.fillStyle(s.boost > 0 ? 0xffe135 : 0x4cd964, 1);
    g.fillRoundedRect(x0, 86, Math.max(8, (x1 - x0) * frac), 8, 4);
    this.barRunner.setPosition(x0 + (x1 - x0) * frac - 4, 90).setTexture('pl1');
    this.barDziad.setPosition(x1 + 12, 90);
  }

  // ------------------------------------------------------------------ ending
  startEnding() {
    this.state = 'ending';
    this.hideTopPanel();
    this.hideControls();
    sfx.play('catch');
    this.eggs.forEach((e) => e.obj.destroy());
    this.eggs = [];
    this.speech?.destroy();
    this.boostGlow.setVisible(false);
    this.player.setAlpha(1).setAngle(0);
    this.endScroll = this.curSpeedPx;
    this.tweens.addCounter({
      from: this.endScroll, to: 0, duration: 900,
      onUpdate: (tw) => { this.endScroll = tw.getValue(); },
    });
    this.tweens.add({ targets: this, dziadX: PLAYER_X + 48, duration: 600, ease: 'Sine.out' });
    this.catchFrozen = false;
    this.flash('ZŁAPANY!', '#ffe135', 1400);
    this.cameras.main.shake(200, 0.006);

    this.time.delayedCall(1000, () => {
      this.catchFrozen = true;
      bubble(this, this.dziadX, GROUND_Y - 62, 'No dobra, oddaję...', 1800, { size: 12, w: 120 });
    });
    this.time.delayedCall(2200, () => {
      // cake flies from Dziad to the player
      this.cakeFree = true;
      this.tweens.add({
        targets: this.cake, x: PLAYER_X + 6, y: GROUND_Y - 95, scale: 3, duration: 600, ease: 'Sine.inOut',
      });
      sfx.play('shoes');
    });
    this.time.delayedCall(2300, () => this.groupArrives());
    this.time.delayedCall(4100, () => this.finale());
  }

  // Jump / egg buttons: hide the circles together with their labels (never just half of them).
  hideControls() {
    [this.btnJump, this.btnEgg].forEach((b) => [b.g, b.t, b.s].forEach((o) => o.setVisible(false)));
    [this.eggIcon, this.tEggBtn].forEach((o) => o.setVisible(false));
  }

  // The finale is a clean scene: hide the whole top HUD (only the mute button stays).
  hideTopPanel() {
    this.children.list.forEach((o) => {
      if (o === this.tMute || o.type === 'Zone') return;
      if (o.depth >= 100 && o.depth <= 106 && (o.y < 105 || o.type === 'Graphics')) o.setVisible(false);
    });
  }

  // Phase 2 of the finale: tree, snow, music and a typed-out greeting.
  snowGreeting() {
    this.bananaRainObjs?.forEach((b) => { this.tweens.killTweensOf(b); this.tweens.add({ targets: b, alpha: 0, duration: 600, onComplete: () => b.destroy() }); });
    sfx.play('carol');
    this.time.delayedCall(CAROL_SECONDS * 1000 + 1200, () => sfx.play('carol')); // plays twice

    // snow first
    for (let i = 0; i < 70; i++) {
      const sz = Phaser.Math.Between(2, 4);
      const f = this.add.rectangle(Phaser.Math.Between(0, W), -10 - Math.random() * 300, sz, sz, 0xffffff, 0.9).setDepth(135);
      this.tweens.add({ targets: f, y: H + 10, duration: Phaser.Math.Between(3500, 7000), delay: Phaser.Math.Between(0, 2500), repeat: -1 });
      this.tweens.add({ targets: f, x: f.x + Phaser.Math.Between(-25, 25), duration: Phaser.Math.Between(900, 1800), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    // Christmas tree at the right, on the track next to the club
    const TX = 318;
    const tree = this.add.image(TX, GROUND_Y + 4, 'tree').setOrigin(0.5, 1).setScale(0).setDepth(21);
    this.tweens.add({ targets: tree, scale: 3, duration: 700, ease: 'Back.out', delay: 400 });
    const left = TX - 7.5 * 3;
    const top = GROUND_Y + 4 - 22 * 3;
    [[5, 7], [8, 9], [4, 12], [9, 13], [6, 15], [10, 16], [3, 17], [7, 5]].forEach(([px, py], i) => {
      const L = this.add.rectangle(left + px * 3 + 1, top + py * 3 + 1, 4, 4, [0xff3b5c, 0xffe135, 0x5cc0ff][i % 3]).setDepth(22).setAlpha(0);
      this.tweens.add({ targets: L, alpha: { from: 0.2, to: 1 }, duration: 350 + i * 60, yoyo: true, repeat: -1, delay: 1100 });
    });

    // greeting types itself out letter by letter
    const full = 'Kocham Was, GB 65!\nWesołych Świąt!';
    this.finalTitle.setText('').setColor('#ffffff').setFontSize(27);
    let n = 0;
    this.time.delayedCall(900, () => {
      this.time.addEvent({
        delay: 90, repeat: full.length - 1,
        callback: () => {
          n++;
          this.finalTitle.setText(full.slice(0, n));
          if (full[n - 1] !== ' ' && full[n - 1] !== '\n') sfx.play('tick');
        },
      });
    });

    // buttons appear only after the greeting has played for a while
    this.time.delayedCall(10000, () => {
      this.endButtons?.forEach((b) => {
        b.zone.setInteractive();
        this.tweens.add({ targets: b.c, alpha: 1, duration: 600 });
      });
    });
  }

  // The whole club runs in and gathers around, like in the opening scene.
  groupArrives() {
    const spots = [['m1_', 24, 8], ['m2_', 58, -6], ['m3_', 200, 6], ['m4_', 244, -8]];
    this.group = spots.map(([k, tx, dy], i) => {
      const img = this.add.image(-40 - i * 45, GROUND_Y + dy, k + '0').setOrigin(0.5, 1).setScale(3).setDepth(20 + dy / 100);
      return { img, k, tx, done: false };
    });
  }

  endingUpdate(dt) {
    this.group?.forEach((m) => {
      if (m.done) return;
      m.img.x += 270 * dt;
      m.img.setTexture(m.k + (Math.floor(this.t * 12) % 4));
      if (m.img.x >= m.tx) {
        m.done = true;
        m.img.x = m.tx;
        m.img.setTexture(m.k + '1');
        this.tweens.add({ targets: m.img, y: m.img.y - 14, duration: 140, yoyo: true, repeat: 2 });
        if (m.k === 'm1_' || m.k === 'm3_') bubble(this, m.tx, m.img.y - 58, 'Bananowiec!', 1800, { size: 12, w: 90 });
      }
    });
    this.scrollWorld(this.endScroll * dt);
    const f = this.catchFrozen ? 1 : Math.floor(this.t * 10) % 4;
    this.player.setTexture('pl' + (this.catchFrozen ? 1 : f));
    this.dziad.setTexture('dz' + (this.catchFrozen ? 1 : f));
    this.dziad.setPosition(this.dziadX, GROUND_Y);
    this.shadowD.setPosition(this.dziadX, GROUND_Y + 1);
    this.yolk.setVisible(false);
    if (!this.cakeFree) this.cake.setPosition(this.dziadX + 17, GROUND_Y - 30);
  }

  finale() {
    sfx.play('win');
    if (this.darkOn) {
      sfx.play('lightson');
      this.darkOn = false;
      this.setTowers(true);
      this.tweens.add({ targets: this.dark, alpha: 0, duration: 600, onComplete: () => this.dark.setVisible(false) });
    }
    // banana confetti
    for (let i = 0; i < 26; i++) {
      const b = this.add.image(Phaser.Math.Between(10, 350), -20 - Math.random() * 200, 'banana').setScale(2.2).setDepth(130);
      (this.bananaRainObjs = this.bananaRainObjs || []).push(b);
      this.tweens.add({
        targets: b, y: H + 30, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(1800, 3200),
        delay: Phaser.Math.Between(0, 1200), repeat: -1,
      });
    }
    [this.btnJump, this.btnEgg].forEach((b) => [b.g, b.t, b.s].forEach((o) => o.setVisible(false)));
    [this.eggIcon, this.tEggBtn].forEach((o) => o.setVisible(false));
    this.add.rectangle(0, 100, W, 200, 0x000000, 0.6).setOrigin(0).setDepth(131);
    this.finalTitle = txt(this, 180, 160, 'Teraz bananowiec\ni odpoczynek!', 29, '#ffe135', { ox: 0.5, oy: 0.5, align: 'center', st: 7, ls: 4 }).setDepth(140);
    txt(this, 180, 262, `Banany: ${this.bananas}   •   Czas: ${fmtTime(this.sim.t)}`, 14, '#ffffff', { ox: 0.5, oy: 0.5 }).setDepth(140);
    const again = button(this, 180, 560, 250, 56, 'ZAGRAJ JESZCZE RAZ', 0xe23b3b, () => this.scene.restart(), 15);
    again.c.setDepth(140); again.zone.setDepth(141);
    const menu = button(this, 180, 616, 120, 32, 'MENU', 0x2a3358, () => this.scene.start('Menu'), 15);
    menu.c.setDepth(140); menu.zone.setDepth(141);
    this.tweens.add({ targets: again.c, scale: 1.05, duration: 500, yoyo: true, repeat: -1 });
    this.endButtons = [again, menu];
    this.endButtons.forEach((b) => { b.c.setAlpha(0); b.zone.disableInteractive(); });
    this.finaleShown = true;
    // phase 1: bananas for a few seconds, then phase 2: snow + tree + music + greeting
    this.time.delayedCall(3800, () => this.snowGreeting());
  }
}
