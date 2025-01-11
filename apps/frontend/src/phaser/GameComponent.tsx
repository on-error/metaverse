import React, { useEffect } from 'react'
import { getConfig } from './config'
import { GameSceme } from './Scene';

type Props = {}

const GameComponent = (props: Props) => {
  const config = getConfig(GameSceme);
  useEffect(() => {
    // Create a new Phaser game instance
    const game = new Phaser.Game(config)

    return () => {
      // Clean up the game instance when the component unmounts
      game.destroy(true)
    }
  }, [])
  return (
    <div id="phaser-container"/>
  )
}

export default GameComponent