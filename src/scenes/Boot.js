import Phaser from 'phaser';
import { buildTextures } from '../art.js';

export default class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    buildTextures(this);
    // Dev shortcuts: #game, #intro
    const h = location.hash.replace('#', '');
    if (h === 'game') this.scene.start('Game');
    else if (h === 'intro') this.scene.start('Intro');
    else this.scene.start('Menu');
  }
}
