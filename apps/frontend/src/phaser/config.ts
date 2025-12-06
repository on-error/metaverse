import GridEngine from "grid-engine";
import Phaser from "phaser";

// export const config = {
//   type: Phaser.AUTO,
//   width: 800,
//   height: 600,
  
// };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getConfig = (scene: any): Phaser.Types.Core.GameConfig => {
  return {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    width: 800,
    height: 600,
    backgroundColor: '#4488AA',
    scene: [scene],
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 0, x: 0 },
        debug: true
      }
    },
    plugins: {
      scene: [
        {
          key: 'gridEngine',
          plugin: GridEngine,
          mapping: 'gridEngine'
        }
      ]
    }
  }
}
