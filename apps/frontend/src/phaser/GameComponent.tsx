import React, { useEffect, useRef } from 'react'
import { getConfig } from './config'
import { GameScene } from './Scene';

type Props = {}

interface PhaserConfigWithScene {
  create: () => void;
  game: Phaser.Game; // Reference to the Phaser game instance
}

const GameComponent = (props: Props) => {
  const gameRef = useRef<Phaser.Game | null>(null);
//   config = {...config, scene: {
//     create: () => {
//       this?.game.scene.add('GameScene', GameSceme);
//       this.scene.start('GameScene', {});
//     },
//     game: gameRef.current
//   } as PhaserConfigWithScene 
// }
  useEffect(() => {
    const config = getConfig(GameScene);
    // Create a new Phaser game instance
    const game = new Phaser.Game(config)
    // console.log('startfn', game.scene.start)
    game.scene.start('GameScene', { spaceId: 'cm5mgumbb0001ybwq9nxd4qir' });
    gameRef.current = game;
    
    //@ts-ignore
    // scene.spaceId = 'cm5mgumbb0001ybwq9nxd4qir';

    return () => {
      // Clean up the game instance when the component unmounts
      if(gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    }
  }, [])

  // useEffect(() => {
  //   if(!gameRef.current) return;
  //   console.log('scene first',gameRef.current, gameRef.current?.scene.getScene('GameScene'))
  //   console.log('scene', gameRef.current?.scene.scenes)
  //   const scene = gameRef?.current?.scene;
  //   if(scene?.scenes[0]) {
  //     scene.scenes[0].scene.start('GameScene', { data: { spaceId: 'cm5mgumbb0001ybwq9nxd4qir'}});
  //   }
  // }, [gameRef])

  return (
    <div id="phaser-container"/>
  )
}

export default GameComponent