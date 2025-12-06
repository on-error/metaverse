import { WebSocket } from 'ws';
import { RoomManager } from './RoomManager';
import client from '@repo/db/client';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { Socket } from 'socket.io';

const generateRandomString = () => {
  const characters =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

export class User {
  public id: string;
  private ws: Socket;
  public x;
  public y;
  private spaceId: string;
  public userId: string;

  constructor(ws: Socket) {
    this.id = generateRandomString();
    this.ws = ws;
    this.x = 0;
    this.y = 0;
    this.userId = '';
    this.spaceId = '';
    this.initHandlers();
  }

  initHandlers() {
    this.ws.on('join', async (data) => {
      try {
        console.log('join socket');
        const spaceId = data.spaceId;
        console.log('spaceID', spaceId);
        const token = data.token;
        console.log(process.env.JWT_SECRET);
        const userId = (
          jwt.verify(token, process.env.JWT_SECRET || '') as JwtPayload
        ).userId;
        if (!userId) {
          this.ws.disconnect();
          return;
        }
        this.userId = userId;
        RoomManager.getInstance().addUser(spaceId, this);
        const space = await client.space.findFirst({
          where: {
            id: spaceId,
          },
        });
        if (!space) {
          this.ws.disconnect();
          console.log('Space not found');
          return;
        }
        this.x = Math.floor(Math.random() * Number(space.height));
        this.y = Math.floor(Math.random() * Number(space.width));

        this.send({
          type: 'space-joined',
          payload: {
            userId: this.id,
            users:
              RoomManager.getInstance()
                .rooms.get(spaceId)
                ?.map((user) => ({ userId: user.id, x: user.x, y: user.y }))
                .filter((user) => user.userId !== this.id) || [],
            spawn: {
              x: this.x,
              y: this.y,
            },
          },
        });

        RoomManager.getInstance().broadcast(
          {
            type: 'user-join',
            payload: {
              x: this.x,
              y: this.y,
              userId: this.id,
            },
          },
          spaceId,
          this
        );
        console.log(
          'length of room',
          RoomManager.getInstance().rooms.get(spaceId)?.length
        );
        this.spaceId = spaceId;
        console.log('joined');
      } catch (e) {
        console.log(e);
      }
    });

    this.ws.on('move', (data) => {
      console.log('move socket');

      const moveX = data.x;
      const moveY = data.y;
      const displacementX = Math.abs(this.x - moveX);
      const displacementY = Math.abs(this.y - moveY);

      console.log('displacement', displacementX, displacementY);
      if (
        true
        // (displacementX === 0 && displacementY === 1) ||
        // (displacementX === 1 && displacementY === 0)
      ) {
        this.x = moveX;
        this.y = moveY;

        RoomManager.getInstance().broadcast(
          {
            type: 'movement',
            payload: {
              x: this.x,
              y: this.y,
              userId: this.id,
            },
          },
          this.spaceId,
          this
        );
        return;
      }

      this.send({
        type: 'movement-rejected',
        payload: {
          x: this.x,
          y: this.y,
        },
      });
    });
  }

  // initHandlers() {
  //   this.ws.on('message', async (data) => {
  //     console.log(data.toString())
  //     const parsedData = JSON.parse(data.toString());
  //     switch (parsedData.type) {
  //       case 'join':
  //         const spaceId = parsedData.payload.spaceId;
  //         const token = parsedData.payload.token;
  //         const userId = (jwt.verify(token, process.env.JWT_SECRET || '') as JwtPayload).userId;
  //         if(!userId) {
  //           this.ws.disconnect();
  //           return;
  //         }
  //         this.userId = userId;
  //         RoomManager.getInstance().addUser(spaceId, this);
  //         const space = await client.space.findFirst({
  //           where: spaceId
  //         })
  //         if(!space) {
  //           this.ws.disconnect();
  //           console.log('Space not found')
  //           return;
  //         }
  //         this.x = Math.floor(Math.random() * Number(space.height));
  //         this.y = Math.floor(Math.random() * Number(space.width));

  //         this.send({
  //           type: 'space-joined',
  //           payload: {
  //             userId,
  //             users: RoomManager.getInstance().rooms.get(spaceId)?.map(user => ({  id: user.userId, x: user.x, y: user.y })) || [],
  //             spawn: {
  //               x: this.x,
  //               y: this.y,
  //             }
  //           },
  //         });

  //         RoomManager.getInstance().broadcast({
  //           type: 'user-join',
  //           payload: {
  //             x: this.x,
  //             y: this.y,
  //             userId,
  //           }
  //         }, spaceId, this)
  //         this.spaceId = spaceId;
  //         break;
  //       case 'move':
  //         const moveX = parsedData.payload.x;
  //         const moveY = parsedData.payload.y;
  //         const displacementX = Math.abs(this.x - moveX);
  //         const displacementY = Math.abs(this.y - moveY);

  //         if((displacementX === 0 && displacementY === 1) || (displacementX === 1 && displacementY === 0)) {
  //           this.x = moveX;
  //           this.y = moveY;

  //           RoomManager.getInstance().broadcast({
  //             type: 'movement',
  //             payload: {
  //               x: this.x,
  //               y: this.y,
  //               userId: this.id,
  //             }
  //           }, this.spaceId, this)
  //           return;
  //         }

  //         this.send({
  //           type: 'movement-rejected',
  //           payload: {
  //             x: this.x,
  //             y: this.y,
  //           }
  //         })

  //       default:
  //         break;
  //     }
  //   });
  // }

  destroy(userId: string) {
    console.log('destroy userid', userId)
    RoomManager.getInstance().broadcast(
      {
        type: 'user-left',
        payload: {
          userId,
        },
      },
      this.spaceId,
      this
    );
    RoomManager.getInstance().removeUser(this, this.spaceId);
  }

  send(outgoingMessage: any) {
    if (outgoingMessage.type === 'user-join') {
      console.log('lets work');
    }
    this.ws.emit(outgoingMessage.type, outgoingMessage.payload);
  }
}
