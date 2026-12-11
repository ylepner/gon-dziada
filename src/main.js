import Phaser from 'phaser';
import Boot from './scenes/Boot.js';
import Menu from './scenes/Menu.js';
import Intro from './scenes/Intro.js';
import Game from './scenes/Game.js';
import { installAudioUnlock } from './audio.js';

document.addEventListener('contextmenu', (e) => e.preventDefault());
installAudioUnlock();

window.__game = new Phaser.Game({
  type: location.search.includes('canvas') ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#05070f',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 720,
    height: 1280,
  },
  input: { activePointers: 3 },
  scene: [Boot, Menu, Intro, Game],
});
