import type { User } from "./User";


export class RoomManager {
  rooms: Map<string, User[]> = new Map();
  static instance: RoomManager;

  private constructor() {
    this.rooms = new Map();
  }

  static getInstance() {
    if(!this.instance) {
      this.instance = new RoomManager();
    }

    return this.instance;
  }

  public addUser(spaceId: string, user: User) {
    if(!this.rooms.has(spaceId)) {
      this.rooms.set(spaceId, [user]);
      return;
    }

    this.rooms.set(spaceId, [...(this.rooms.get(spaceId) || []), user]);
  }

  public broadcast(outgoingMessage: any, spaceId: string, user: User) {
    const users = this.rooms.get(spaceId);

    users?.forEach((u) => {
      if(u.id !== user.id) {
        u.send(outgoingMessage);
      }
    });
  }

  public removeUser(user: User, spaceId: string) {
    const users = this.rooms.get(spaceId);
    if(!users) {
      return;
    }
    this.rooms.set(spaceId, users.filter(u => u.id !== user.id));
  }
}
