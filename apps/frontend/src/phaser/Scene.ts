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

export class GameScene extends Phaser.Scene {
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
    this.load.image('player', '/assets/player.png');
    this.load.tilemapTiledJSON('map', '/assets/first-map/map.json');
    this.load.image('tiles', '/assets/first-map/spritesheet.png');
  }

  create(data: { spaceId: string }) {
    this.spaceId = data.spaceId

    const map = this.make.tilemap({ key: 'map' });
    map.addTilesetImage('spritesheet', 'tiles');

    map.layers.forEach((layer) => {
      map.createLayer(layer.name, 'spritesheet', 0, 0);
    });

    this.socket = io('http://localhost:3003');
    this.socket.on('connect', () => {
      console.log('Connected to server');
      console.log('spaceID', this.spaceId);
      this.socket.emit('join', { spaceId: this.spaceId, token: token });
    });
    console.log(this.socket);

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
        console.log('space - joined', data.users);
      }
    );

    this.socket.on('user-join', (data: PlayerInfo) => {
      console.log('user-join', data);
      this.addOtherPlayer(data);
    });

    this.socket.on('movement', (data: PlayerInfo) => {
      console.log('movement data', data);
      // @ts-ignore
      const otherPlayer = this.otherPlayers[data.userId];
      if (otherPlayer) {
        otherPlayer.setPosition(data.x, data.y);
      }
    });

    this.socket.on('user-left', (data: { userId: string }) => {
      console.log('user-left');
      // @ts-ignore
      // this.otherPlayers[data].playerNameText.destroy();
      // @ts-ignore
      this.otherPlayers[data.userId].playerNameText.destroy();
      // @ts-ignore
      console.log(this.otherPlayers[data.userId], data.userId);
      // @ts-ignore
      this.otherPlayers[data.userId].destroy();
      // @ts-ignore
      // delete this.otherPlayers[data.usedId];
    });
  }

  update() {
    const cursors = this.input.keyboard?.createCursorKeys();
    if (this.player) {
      let x = 0;
      let y = 0;

      if (cursors?.left.isDown) {
        x = -300;
      } else if (cursors?.right.isDown) {
        x = 300;
      }
      if (cursors?.up.isDown) {
        y = -300;
      } else if (cursors?.down.isDown) {
        y = 300;
      }

      this.player.setVelocity(x, y);

      if (
        this.player.oldPosition &&
        (this.player.x !== this.player.oldPosition.x ||
          this.player.y !== this.player.oldPosition.y)
      ) {
        this.socket.emit('move', {
          x: this.player.x,
          y: this.player.y,
          userId: this.player.userId,
        });
        console.log('object', this.otherPlayers);
        this.player.oldPosition = {
          x: this.player.x,
          y: this.player.y,
        };
      }
    }
  }

  addPlayer(playerInfo: PlayerInfo) {
    if (!this.player) {
      this.player = this.physics.add.sprite(
        playerInfo.x,
        playerInfo.y,
        'player'
      );
      this.player.userId = playerInfo.userId;
      this.player.oldPosition = {
        x: this.player.x,
        y: this.player.y,
      };
      this.player.setCollideWorldBounds(true);

      this.player.playerNameText = this.add
        .text(playerInfo.x, playerInfo.y - 20, playerInfo.userId, {
          fontSize: '12px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5, 0.5);
      console.log('useridLog currentPlayer', playerInfo.userId);
    }
  }

  addOtherPlayer(players: PlayerInfo) {
    console.log('in add other player', players);
    if (!players.userId) return;
    // @ts-ignore
    if (!this.otherPlayers[players.userId]) {
      const otherPlayer = this.physics.add.sprite(
        players.x,
        players.y,
        'player'
      );
      const randomColor = this.getRandomColor();
      otherPlayer.setTint(randomColor);
      // @ts-ignore
      this.otherPlayers[players.userId] = otherPlayer;

      // @ts-ignore
      this.otherPlayers[players.userId].playerNameText = this.add
        .text(players.x, players.y - 20, players.userId, {
          fontSize: '12px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(-0.5, -0.5);
      console.log('useridLog', players.userId);
    }
  }

  getRandomColor() {
    // Generate a random 24-bit number (representing RGB)
    const randomColor = Math.floor(Math.random() * 16777215);
    // Convert it to a hexadecimal string
    const hexColor = randomColor.toString(16);
    // Pad with leading zeros if necessary to ensure 6 digits
    return parseInt(`0x${hexColor.padStart(6, '0')}`);
  }
}
