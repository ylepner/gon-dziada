import Phaser from 'phaser';
import { setupCam, txt, bubble, button } from '../ui.js';
import { buildStadium } from '../art.js';
import { sfx } from '../audio.js';

const FEET = 455;

export default class Intro extends Phaser.Scene {
  constructor() { super('Intro'); }

  create() {
    setupCam(this);
    buildStadium(this);
    this.done = false;

    // A table with the bananowiec
    const g = this.add.graphics().setDepth(18);
    g.fillStyle(0x6b4a2b, 1); g.fillRect(238, FEET - 30, 62, 6);
    g.fillRect(242, FEET - 24, 5, 24); g.fillRect(291, FEET - 24, 5, 24);
    this.cake = this.add.image(268, FEET - 38, 'cake').setScale(2).setDepth(19);

    // Club members hanging around before training
    const spots = [
      ['m1_', 36], ['m2_', 78], ['m3_', 120], ['m4_', 162], ['pl', 204],
    ];
    this.crowd = spots.map(([k, x]) => this.add.image(x, FEET, k + '1').setOrigin(0.5, 1).setScale(3).setDepth(20));
    this.dziad = this.add.image(312, FEET, 'dz1').setOrigin(0.5, 1).setScale(3).setDepth(20);
    this.dziad.setFlipX(true);

    const cap = txt(this, 180, 70, 'Gdańsk, wieczór.\nStadion. Trening za chwilę.', 15, '#ffffff', { ox: 0.5, align: 'center' }).setDepth(40).setAlpha(0);
    this.tweens.add({ targets: cap, alpha: 1, duration: 500 });

    const skip = button(this, 318, 28, 76, 34, 'POMIŃ ▸', 0x2a3358, () => this.finish(), 12);
    skip.c.setAlpha(0.85);

    const at = (ms, fn) => this.time.delayedCall(ms, () => { if (!this.done) fn(); });

    at(1800, () => {
      cap.setVisible(false);
      bubble(this, this.crowd[1].x, FEET - 58, 'Bananowiec będzie?', 2200, { size: 13, w: 110 });
    });
    at(3700, () => {
      sfx.play('win');
      [0, 2, 3, 4].forEach((i) => {
        const m = this.crowd[i];
        bubble(this, m.x, FEET - 58, 'TAK!', 1400, { size: 14, w: 60 });
        this.tweens.add({ targets: m, y: FEET - 14, duration: 140, yoyo: true, repeat: 1 });
      });
    });
    at(5400, () => {
      // Dziad grabs the cake...
      this.tweens.add({
        targets: this.dziad, x: 276, duration: 400,
        onComplete: () => {
          this.dziad.setFlipX(false);
          this.cake.setDepth(21);
          bubble(this, this.dziad.x, FEET - 58, 'Mój!', 900, { size: 14, w: 50 });
          this.tweens.add({ targets: this.cake, x: 292, y: FEET - 30, scale: 2, duration: 250 });
        },
      });
    });
    at(6500, () => {
      // ...and runs
      sfx.play('catch');
      this.running = true;
      this.crowd.forEach((m) => this.tweens.add({ targets: m, y: FEET - 12, duration: 120, yoyo: true }));
    });
    at(8000, () => {
      sfx.play('lights');
      const t = txt(this, 180, 260, 'O NIE!\nDZIAD UKRADŁ\nBANANOWIEC!', 28, '#ff4b4b', { ox: 0.5, oy: 0.5, align: 'center', st: 6, ls: 2 }).setDepth(60);
      t.setScale(0.2);
      this.tweens.add({ targets: t, scale: 1, duration: 280, ease: 'Back.out' });
      this.tweens.add({ targets: t, x: { from: 176, to: 184 }, duration: 60, yoyo: true, repeat: 8, delay: 300 });
      this.cameras.main.shake(300, 0.006);
      this.bigText = t;
    });
    at(10300, () => {
      this.bigText?.destroy();
      sfx.play('win');
      const t = txt(this, 180, 300, 'GOŃ DZIADA!', 42, '#ffe135', { ox: 0.5, oy: 0.5, st: 8 }).setDepth(60);
      t.setScale(0.2);
      this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.out' });
      this.cameras.main.flash(250, 255, 255, 255);
    });
    at(11800, () => this.finish());

    this.input.keyboard?.on('keydown-SPACE', () => this.finish());
    this.t = 0;
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.scene.start('Game');
  }

  update(_, delta) {
    const dt = delta / 1000;
    this.t += dt;
    if (this.running) {
      this.dziad.x += 230 * dt;
      this.dziad.setTexture('dz' + (Math.floor(this.t * 10) % 4));
      this.cake.x = this.dziad.x + 16;
      this.cake.y = FEET - 30;
    }
  }
}
