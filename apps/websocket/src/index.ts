import { WebSocketServer, WebSocket } from "ws";
import { User } from "./User";

const wss = new WebSocketServer({
  port: 3003,
  verifyClient: (info, cb) => {
      const origin = info.origin || null;
      console.log(origin)
      const allowedOrigins = ['http://localhost:5173']; // Your React app's origin

      if (origin === null) {
          console.log("Connection from unknown origin");
          return cb(false, 401, 'Unauthorized');
      }

      if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
          cb(true);
      } else {
          console.log(`Blocked connection from: ${origin}`);
          return cb(false, 401, 'Unauthorized');
      }
  },
});

wss.on('connection', (ws) => {
  console.log('connected')
  let user: User | undefined;
  user = new User(ws);

  ws.on('error', (error) => {
    console.log(error)
    ws.close();
  });

  ws.onclose = () => {
    user?.destroy();
    console.log('WebSocket was closed')
  }

  ws.send('something')
})

console.log('WEBSOCKET SERVER STARTED ON 3003')
