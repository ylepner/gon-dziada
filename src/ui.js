import Phaser from 'phaser';
import { sfx } from './audio.js';

export const FONT = '"Courier New", Consolas, monospace';

// The canvas is 720x1280; every scene draws in 360x640 "logical" pixels via camera zoom 2.
export function setupCam(scene) {
  const c = scene.cameras.main;
  c.setZoom(2);
  c.centerOn(180, 320);
  c.setBackgroundColor('#05070f');
}

export function txt(scene, x, y, str, size = 14, color = '#ffffff', o = {}) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: size + 'px',
    fontStyle: 'bold',
    color,
    stroke: o.stroke ?? '#000000',
    strokeThickness: o.st ?? 3,
    align: o.align || 'left',
    wordWrap: o.w ? { width: o.w } : undefined,
    resolution: 2,
    lineSpacing: o.ls ?? 0,
  }).setOrigin(o.ox ?? 0, o.oy ?? 0);
}

// Speech bubble whose tail tip sits at (x, y). Auto-destroys after `ms`.
export function bubble(scene, x, y, str, ms = 1800, o = {}) {
  const t = txt(scene, 0, 0, str, o.size ?? 12, '#10142b', { st: 0, w: o.w ?? 140, align: 'center', ox: 0.5, oy: 0.5 });
  const w = t.width + 14;
  const h = t.height + 10;
  const cx = Phaser.Math.Clamp(x, w / 2 + 4, 356 - w / 2);
  const tail = Phaser.Math.Clamp(x - cx, -(w / 2 - 10), w / 2 - 10);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25); g.fillRoundedRect(-w / 2 + 2, -h - 8 + 3, w, h, 7);
  g.fillStyle(0xffffff, 1); g.fillRoundedRect(-w / 2, -h - 8, w, h, 7);
  g.fillTriangle(tail - 5, -9, tail + 5, -9, tail, 0);
  t.setPosition(0, -8 - h / 2);
  const c = scene.add.container(cx, y, [g, t]).setDepth(o.depth ?? 110);
  c.setAlpha(0);
  scene.tweens.add({ targets: c, alpha: 1, duration: 120 });
  scene.tweens.add({ targets: c, alpha: 0, delay: ms, duration: 250, onComplete: () => c.destroy() });
  sfx.play('bubble');
  return c;
}

// Press-able rounded button. Returns { c, zone }.
export function button(scene, x, y, w, h, label, color, cb, size = 18) {
  const c = scene.add.container(x, y).setDepth(120);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35); g.fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 12);
  g.fillStyle(color, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
  g.lineStyle(3, 0xffffff, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
  const t = txt(scene, 0, 0, label, size, '#ffffff', { ox: 0.5, oy: 0.5 });
  c.add([g, t]);
  const zone = scene.add.zone(x, y, w, h).setInteractive().setDepth(121);
  zone.on('pointerdown', () => { c.setScale(0.95); cb(); });
  zone.on('pointerup', () => c.setScale(1));
  zone.on('pointerout', () => c.setScale(1));
  return { c, zone, t };
}

export function animFrames(prefix, n = 4) {
  return Array.from({ length: n }, (_, i) => `${prefix}${i}`);
}
