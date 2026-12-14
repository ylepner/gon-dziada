import Phaser from 'phaser';
import { setupCam, txt, button } from '../ui.js';
import { buildStadium } from '../art.js';
import { initAudio, sfx } from '../audio.js';

export default class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    setupCam(this);
    this.leaving = false;
    this.bg = buildStadium(this);

    // Dziad running with the cake, forever, as decoration
    this.dz = this.add.image(-30, 455, 'dz0').setOrigin(0.5, 1).setScale(3).setDepth(20);
    this.cake = this.add.image(0, 0, 'cake').setScale(2).setDepth(21);
    this.chaser = this.add.image(-140, 455, 'pl0').setOrigin(0.5, 1).setScale(3).setDepth(20);

    const title = txt(this, 180, 150, 'GOŃ\nDZIADA!', 54, '#ffe135', { ox: 0.5, oy: 0.5, align: 'center', st: 8, ls: -6 });
    title.setDepth(30);
    this.tweens.add({ targets: title, y: 160, angle: { from: -2, to: 2 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    txt(this, 180, 245, 'Bananowiec uciekł.\nDogoń Dziada!', 17, '#ffffff', { ox: 0.5, align: 'center' }).setDepth(30);

    const start = button(this, 180, 340, 220, 60, 'START', 0xe23b3b, () => this.go(), 28);
    this.tweens.add({ targets: start.c, scale: 1.06, duration: 500, yoyo: true, repeat: -1 });

    txt(this, 180, 530, 'SKOK  –  przeskakuj przeszkody', 12, '#cfe3ff', { ox: 0.5 }).setDepth(30);
    txt(this, 180, 552, 'JAJKO  –  spowalniaj Dziada', 12, '#cfe3ff', { ox: 0.5 }).setDepth(30);
    txt(this, 180, 574, 'Zbieraj banany, umyte jajka i buty!', 12, '#ffe135', { ox: 0.5 }).setDepth(30);
    txt(this, 180, 618, 'dla klubu biegowego 65  •  Gdańsk', 10, '#6d7aa8', { ox: 0.5, st: 0 }).setDepth(30);

    this.muteTxt = txt(this, 340, 12, '♪', 18, '#ffffff', { ox: 1 }).setDepth(30);
    const mz = this.add.zone(325, 24, 50, 44).setInteractive().setDepth(31);
    mz.on('pointerdown', () => { initAudio(); this.muteTxt.setText(sfx.toggle() ? '✕' : '♪'); });
    if (sfx.muted) this.muteTxt.setText('✕');

    this.t = 0;
    this.input.keyboard?.on('keydown-SPACE', () => this.go());
    this.input.keyboard?.on('keydown-ENTER', () => this.go());
  }

  go() {
    if (this.leaving) return;
    this.leaving = true;
    initAudio();
    sfx.play('tick');
    this.scene.start('Intro');
  }

  update(_, delta) {
    const dt = delta / 1000;
    this.t += dt;
    const sc = 120 * dt;
    this.bg.stands.tilePositionX += sc * 0.25;
    this.bg.towers.tilePositionX += sc * 0.5;
    this.bg.boards.tilePositionX += sc * 0.8;
    this.bg.grass.tilePositionX += sc * 0.9;
    this.bg.track.tilePositionX += sc;
    const f = Math.floor(this.t * 9) % 4;
    // Dziad ahead, chaser behind, looping across the screen
    const dx = ((this.t * 70) % 520) - 80;
    this.dz.setTexture('dz' + f).setX(dx);
    this.cake.setPosition(dx + 16, 455 - 30 + (f % 2) * 2);
    this.chaser.setTexture('pl' + f).setX(dx - 90);
  }
}
