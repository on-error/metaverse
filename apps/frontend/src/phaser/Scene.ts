import io from 'socket.io-client';
const token =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbTVoMnByMmQwMDAwaWNtd3diNDI0czJyIiwidXNlcm5hbWUiOiJzaGl2YW5zaCIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTczNjI1MjAxNH0.E83kPcGpD4HW-BhaTQKoOfbynpcPBzvGZoSX6WesOv0';

type PlayerInfo = {
  x: number;
  y: number;
  userId: string;
};

interface Player extends Phaser.Types.Physics.Arcade.SpriteWithDynamicBody {
  userId: string;
  x: number;
  y: number;
}

type OtherPlayers = { [key: string]: Player };

export class ExampleScene extends Phaser.Scene {
  constructor() {
    super({
      key: 'ExampleScene',
    });
  }
  preload() {
    // Load assets here
    this.load.image(
      'background',
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR20tHqEWHExschpwUqKrrnRlZ5nLOyrdnMpg&s'
    );
  }
  create() {
    // Create game objects here
    // this.stage.backgroundColor = '#4488AA';
    // this.game.stage.backgroundColor = '#4488AA';
    this.add.image(800, 100, 'background');
  }
  update(time: number, delta: number) {
    // Update game objects here
  }
}

export class GameSceme extends Phaser.Scene {
  // @ts-ignore
  private player;
  // @ts-ignore
  private socket;
  private otherPlayers;
  private spaceId: string;

  constructor() {
    super({ key: 'GameScene' });
    this.player = null;
    this.socket = null;
    this.otherPlayers = {};
    this.spaceId = '';
  }

  preload() {
    this.load.image('player', '../assets/player.png');
  }

  create() {
    console.log('create is running')
    this.socket = io('http://localhost:3003');
    console.log(this.socket)
    this.socket.io.on('connect', () => {
      console.log('Connected to server');
      this.socket.emit('join', { spaceId: this.spaceId, token: token });
    });

    this.socket.on(
      'space-joined',
      (data: {
        users: PlayerInfo[];
        spawn: { x: number; y: number };
        userId: string;
      }) => {
        this.addPlayer({ ...data.spawn, userId: data.userId });
        data.users.forEach((user) => {
          this.addOtherPlayer(user);
        });
      }
    );

    this.socket.on('user-join', (data: PlayerInfo) => {
      this.addOtherPlayer(data);
    });

    this.socket.on('movement', (data: PlayerInfo) => {
      // @ts-ignore
      const otherPlayer = this.otherPlayers[data.userId];
      if (otherPlayer) {
        otherPlayer.setPosition(data.x, data.y);
      }
    });
  }

  update(time: number, delta: number) {
    const cursors = this.input.keyboard?.createCursorKeys();
    if(this.player) {
      let x = 0;
      let y = 0;

      if(cursors?.left.isDown) {
        x = -1;
      } else if(cursors?.right.isDown) {
        x = 1;
      }
      if(cursors?.up.isDown) {
        y = -1;
      } else if(cursors?.down.isDown) {
        y = 1;
      }

      this.player.setVelocity(x, y)

      if(this.player.oldPosition && (this.player.x !== this.player.oldPosition.x || this.player.y !== this.player.oldPosition.y)) {
        this.socket.emit('move', {
          x: this.player.x,
          y: this.player.y,
          userId: this.player.userId
        })

        this.player.oldPosition = {
          x: this.player.x,
          y: this.player.y
        }
      }

    }
  }

  addPlayer(playerInfo: PlayerInfo) {
    this.player = this.physics.add.sprite(playerInfo.x, playerInfo.y, 'player');
    this.player.userId = playerInfo.userId;
    this.player.setCollideWorldBounds(true);
  }

  addOtherPlayer(players: PlayerInfo) {
    const otherPlayer = this.physics.add.sprite(players.x, players.y, 'player');
    otherPlayer.setTint(0xff0000);
    // @ts-ignore
    this.otherPlayers[playerInfo.userId] = otherPlayer;
  }
}
