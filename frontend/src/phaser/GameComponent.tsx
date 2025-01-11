import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';

const GameComponent = () => {
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    // Cleanup previous game instance
    if (gameRef.current) {
      gameRef.current.destroy(true);
    }

    // Create new game instance
    gameRef.current = new Phaser.Game({
      // ... your game config
    });

    // Cleanup on unmount
    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
      }
    };
  }, []); // Empty dependency array for single initialization

  return <div id="game-container" />;
};

export default GameComponent;
