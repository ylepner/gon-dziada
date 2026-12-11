// All pixel art is generated in code (no asset files needed).
import Phaser from 'phaser';

const NEAREST = Phaser.Textures.FilterMode.NEAREST;

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.context, w, h);
  tex.refresh();
  tex.setFilter(NEAREST);
}

function pixels(scene, key, rows, pal, flip = false) {
  canvasTex(scene, key, rows[0].length, rows.length, (c) => {
    rows.forEach((row, y) => {
      const chars = flip ? [...row].reverse() : [...row];
      chars.forEach((ch, x) => {
        if (pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(x, y, 1, 1); }
      });
    });
  });
}

// ---------- characters: 12x18, side view facing right, 4 run frames ----------
const HEAD = ['....HHHH....', '...HHHHHH...', '...HSSSSS...', '...HSSDSS...', '....SSSSS...', '....SSS.....'];
const HEAD_BEARD = ['....HHHH....', '...HHHHHH...', '...HSSSSS...', '...HSSDSS...', '....SEEEE...', '....EEEEE...'];
const TORSO = ['...BBBBBB...', '..SBBBBBBS..', '..SBBBBBB...', '...BBBBBB...', '...PPPPPP...', '...PPPPPP...'];
const LEGS_A = ['...PP..PP...', '..PP....PP..', '.PP......PP.', '.PP......KKK', 'KKK.........', '............'];
const LEGS_B = ['....PPPP....', '....PP.PP...', '....PP.PP...', '....PP.PP...', '...KKK.KKK..', '............'];
const mirror = (rows) => rows.map((r) => [...r].reverse().join(''));

function character(scene, prefix, pal, beard = false) {
  const head = beard ? HEAD_BEARD : HEAD;
  const frames = [LEGS_A, LEGS_B, mirror(LEGS_A), LEGS_B];
  frames.forEach((legs, i) => pixels(scene, `${prefix}${i}`, [...head, ...TORSO, ...legs], pal));
}

const base = { S: '#f2c79a', D: '#111111', K: '#f4f4f4', P: '#23295a' };
export const MEMBERS = ['m1_', 'm2_', 'm3_', 'm4_'];

export function buildTextures(scene) {
  character(scene, 'pl', { ...base, H: '#3b2314', B: '#2e8bff' });
  character(scene, 'dz', { ...base, H: '#d8d8d8', E: '#f4f4f4', B: '#e8742a', P: '#4b5d73', K: '#2a2a2a', S: '#e9b88f' }, true);
  character(scene, 'co', { ...base, H: '#444444', B: '#2fa84f', P: '#1d3b27', K: '#222222' });
  character(scene, 'm1_', { ...base, H: '#e6c44a', B: '#ff4f7b', P: '#333344' });
  character(scene, 'm2_', { ...base, H: '#2b2b2b', B: '#ffd23c', P: '#2d3a55', S: '#d9a577' });
  character(scene, 'm3_', { ...base, H: '#9b4a1d', B: '#9c5bff', P: '#222222', S: '#f7d3b0' });
  character(scene, 'm4_', { ...base, H: '#111111', B: '#2fd3c0', P: '#3b2b55', S: '#c68a5c' });

  pixels(scene, 'cone', ['...OO...', '..OOOO..', '..OOOO..', '..WWWW..', '.OOOOOO.', '.OOOOOO.', '.WWWWWW.', 'OOOOOOOO', 'OOOOOOOO', 'KKKKKKKK'],
    { O: '#ff7a1a', W: '#ffffff', K: '#2a2a2a' });
  pixels(scene, 'hurdle', ['RR............RR', 'RR............RR', 'WWWWWWWWWWWWWWWW', 'RRRRRRRRRRRRRRRR', 'WWWWWWWWWWWWWWWW', 'RR............RR', 'RR............RR', 'RR............RR', 'RR............RR', 'KK............KK'],
    { R: '#e23b3b', W: '#ffffff', K: '#222222' });
  pixels(scene, 'bag', ['....KKKKKK....', '...K......K...', '.BBBBBBBBBBBB.', 'BBBBBBBBBBBBBB', 'BBWWWWBBBBBBBB', 'BBBBBBBBBBBBBB', 'BBBBBBBBBBBBBB', '.DDDDDDDDDDDD.'],
    { B: '#3b6fd8', W: '#ffffff', K: '#222222', D: '#24448a' });
  pixels(scene, 'banana', ['......bb..', '.....bYYb.', '....bYYb..', '...bYYb...', '..bYYYb...', '.bYYYYb...', '.bYYYYYbb.', '..bYYYYYYb', '...bbbbbb.', '..........'],
    { Y: '#ffe135', b: '#9a7200' });
  pixels(scene, 'egg', ['..WW..', '.WWWW.', 'WWWWWW', 'WWWWWW', 'WWWWWg', 'WWWWgg', '.WWgg.', '..WW..'],
    { W: '#ffffff', g: '#cfcfcf' });
  pixels(scene, 'shoes', ['......KKKKK.....', '.....KWWWWWK....', '.....KWRRRWK....', '.....KWRRRWWK...', '....KWWRRRRWWK..', '...KWWWWRRRRWWK.', '..KWWWWWWWWWWWWK', '..KRRRRRRRRRRRRK', '..KWWWWWWWWWWWWK', '...KKKKKKKKKKKK.'],
    { W: '#ffffff', R: '#ff3b5c', K: '#1a1a2e' });
  pixels(scene, 'cloud', ['......WWWW......', '....WWWWWWWW....', '..WWWWWWWWWWWW..', '.WWWWWWWWWWWWWW.', 'WWWWWWWWWWWWWWWW', 'WWWDWWWDWWWDWWWW', 'WWWWWWWWWWWWWWWW', '.WWWWWWWWWWWWWW.', '..SSSSSSSSSSSS..', '..WWW...........', '..W.............'],
    { W: '#ffffff', D: '#3a4a8a', S: '#bcd0ff' });
  pixels(scene, 'splat', ['.Y.YY.Y.', 'YYWWWYY.', '.WWYWWYY', 'Y.WWW.Y.', '..Y.Y...'], { Y: '#ffc800', W: '#ffffff' });
  pixels(scene, 'cake', ['..YYYYYYYYYYYY..', '.YyYyYyYyYyYyYY.', 'BBBBBBBBBBBBBBBB', 'BbBBBbBBBbBBBbBB', 'BBBBBBBBBBBBBBBB', 'DDDDDDDDDDDDDDDD', '.WWWWWWWWWWWWWW.'],
    { Y: '#fff3a0', y: '#ffd21f', B: '#c8873a', b: '#8a5a22', D: '#6b4218', W: '#eeeeee' });

  // Christmas tree (15x22)
  canvasTex(scene, 'tree', 15, 22, (c) => {
    c.fillStyle = '#ffe135'; c.fillRect(7, 0, 1, 1); c.fillRect(6, 1, 3, 1);
    for (let y = 2; y <= 17; y++) {
      const hw = Math.floor((y - 2) * 0.43);
      c.fillStyle = Math.floor((y - 2) / 4) % 2 ? '#2fa84f' : '#1f7a3a';
      c.fillRect(7 - hw, y, hw * 2 + 1, 1);
    }
    c.fillStyle = '#6b4218'; c.fillRect(6, 18, 3, 4);
    [[5, 7, '#ff3b5c'], [8, 9, '#ffe135'], [4, 12, '#5cc0ff'], [9, 13, '#ff3b5c'], [6, 15, '#ffe135'], [10, 16, '#5cc0ff'], [3, 17, '#ffe135']]
      .forEach(([x, y, col]) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); });
  });

  // ---------- backgrounds ----------
  canvasTex(scene, 'sky', 360, 300, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#050818'); g.addColorStop(1, '#22336b');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`;
      c.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * 190), 1, 1);
    }
  });

  canvasTex(scene, 'stands', 96, 100, (c, w, h) => {
    c.fillStyle = '#262e4d'; c.fillRect(0, 0, w, h);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const seats = ['#3a4d92', '#a3343b', '#3a4d92', '#d58b2a'];
    for (let r = 0; r < 10; r++) {
      const y = r * 10;
      c.fillStyle = '#1a2038'; c.fillRect(0, y + 8, w, 2);
      for (let x = 0; x < w; x += 8) {
        c.fillStyle = seats[(x / 8 + r) % seats.length]; c.fillRect(x + 1, y + 4, 6, 4);
        if (rnd() < 0.35) {
          c.fillStyle = ['#f2c79a', '#d9a577', '#c68a5c'][Math.floor(rnd() * 3)]; c.fillRect(x + 3, y + 1, 3, 3);
          c.fillStyle = ['#e04040', '#40a0e0', '#e0c040', '#40c080'][Math.floor(rnd() * 4)]; c.fillRect(x + 2, y + 4, 5, 3);
        }
      }
    }
  });

  const tower = (on) => (c, w, h) => {
    c.fillStyle = '#3b4258'; c.fillRect(w / 2 - 3, 58, 6, h - 58);
    c.fillStyle = '#2b3146'; c.fillRect(w / 2 - 28, 28, 56, 30);
    if (on) {
      const g = c.createRadialGradient(w / 2, 44, 4, w / 2, 44, 80);
      g.addColorStop(0, 'rgba(255,245,190,0.55)'); g.addColorStop(1, 'rgba(255,245,190,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      c.fillStyle = on ? '#fffbd0' : '#454b60';
      c.fillRect(w / 2 - 24 + i * 17, 32 + j * 12, 14, 9);
    }
  };
  canvasTex(scene, 'towerOn', 180, 240, tower(true));
  canvasTex(scene, 'towerOff', 180, 240, tower(false));

  canvasTex(scene, 'boards', 360, 22, (c, w, h) => {
    const draw = (x, bg, label) => {
      c.fillStyle = bg; c.fillRect(x, 0, 180, h);
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x, 0, 180, 2);
      c.fillStyle = '#ffffff'; c.font = 'bold 13px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(label, x + 90, 12);
    };
    draw(0, '#c9302c', 'GOŃ DZIADA!');
    draw(180, '#2a6fd0', 'JAJA DANIELA');
  });

  canvasTex(scene, 'grass', 32, 58, (c, w, h) => {
    c.fillStyle = '#1f5a2e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#25693a'; c.fillRect(0, 0, 16, h);
  });

  canvasTex(scene, 'track', 64, 120, (c, w, h) => {
    c.fillStyle = '#a63f2b'; c.fillRect(0, 0, w, h);
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {
      c.fillStyle = rnd() < 0.5 ? '#b44a34' : '#963725';
      c.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 1);
    }
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, 2); c.fillRect(0, h - 2, w, 2);
    [30, 60, 90].forEach((y) => c.fillRect(0, y, w, 1));
  });
}

// Static stadium used by every scene. Returns the parallax layers.
export function buildStadium(scene) {
  const o = {};
  o.sky = scene.add.image(0, 0, 'sky').setOrigin(0).setDepth(0);
  scene.add.circle(318, 150, 13, 0xfff2c0).setDepth(0);
  o.stands = scene.add.tileSprite(0, 200, 360, 100, 'stands').setOrigin(0).setDepth(1);
  o.towers = scene.add.tileSprite(0, 70, 360, 240, 'towerOn').setOrigin(0).setDepth(2);
  o.boards = scene.add.tileSprite(0, 300, 360, 22, 'boards').setOrigin(0).setDepth(3);
  o.grass = scene.add.tileSprite(0, 322, 360, 58, 'grass').setOrigin(0).setDepth(3);
  o.track = scene.add.tileSprite(0, 380, 360, 120, 'track').setOrigin(0).setDepth(4);
  scene.add.rectangle(0, 500, 360, 140, 0x0c1020).setOrigin(0).setDepth(4);
  scene.add.rectangle(0, 500, 360, 2, 0x2a3358).setOrigin(0).setDepth(4);
  return o;
}
