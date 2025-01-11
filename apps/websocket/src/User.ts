import { WebSocket } from 'ws';
import { RoomManager } from './RoomManager';
import client from '@repo/db/client'
import jwt, { JwtPayload } from 'jsonwebtoken';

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
  private ws: WebSocket;
  public x;
  public y;
  private spaceId: string;
  public userId: string;

  constructor(ws: WebSocket) {
    this.id = generateRandomString();
    this.ws = ws;
    this.x = 0;
    this.y = 0;
    this.userId = '';
    this.spaceId = '';
    this.initHandlers();
  }

  initHandlers() {
    this.ws.on('message', async (data) => {
      const parsedData = JSON.parse(data.toString());
      switch (parsedData.type) {
        case 'join':
          const spaceId = parsedData.payload.spaceId;
          const token = parsedData.payload.token;
          const userId = (jwt.verify(token, process.env.JWT_SECRET || '') as JwtPayload).userId;
          if(!userId) {
            this.ws.close();
            return;
          }
          this.userId = userId;
          RoomManager.getInstance().addUser(spaceId, this);
          const space = await client.space.findFirst({
            where: spaceId
          })
          if(!space) {
            this.ws.close();
            console.log('Space not found')
            return;
          }
          this.x = Math.floor(Math.random() * Number(space.height));
          this.y = Math.floor(Math.random() * Number(space.width));

          this.send({
            type: 'space-joined',
            payload: {
              userId,
              users: RoomManager.getInstance().rooms.get(spaceId)?.map(user => ({  id: user.userId, x: user.x, y: user.y })) || [],
              spawn: {
                x: this.x,
                y: this.y,
              }
            },
          });

          RoomManager.getInstance().broadcast({
            type: 'user-join',
            payload: {
              x: this.x,
              y: this.y,
              userId,
            }
          }, spaceId, this)
          this.spaceId = spaceId;
          break;
        case 'move': 
          const moveX = parsedData.payload.x;
          const moveY = parsedData.payload.y;
          const displacementX = Math.abs(this.x - moveX);
          const displacementY = Math.abs(this.y - moveY);

          if((displacementX === 0 && displacementY === 1) || (displacementX === 1 && displacementY === 0)) {
            this.x = moveX;
            this.y = moveY;

            RoomManager.getInstance().broadcast({
              type: 'movement',
              payload: {
                x: this.x,
                y: this.y,
                userId: this.id,
              }
            }, this.spaceId, this)
            return;
          }

          this.send({
            type: 'movement-rejected',
            payload: {
              x: this.x,
              y: this.y,
            }
          })

        default:
          break;
      }
    });
  }

  destroy() {
    RoomManager.getInstance().broadcast({
      type: 'user-left',
      payload: {
        userId: this.id,
      }
    }, this.spaceId, this)
    RoomManager.getInstance().removeUser(this, this.spaceId);
  }

  send(outgoingMessage: any) {
    this.ws.send(JSON.stringify(outgoingMessage))
  }
}
