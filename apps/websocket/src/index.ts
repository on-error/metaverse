// import { WebSocketServer, WebSocket } from "ws";
// import { User } from "./User";

// const wss = new WebSocketServer({
//   port: 3003,
//   verifyClient: (info, cb) => {
//     console.log('verify client running')
//       console.log(info)
//       const origin = info.origin || null;
//       console.log(origin)
//       const allowedOrigins = ['*']; // Your React app's origin

//       if (origin === null) {
//           console.log("Connection from unknown origin");
//           return cb(false, 401, 'Unauthorized');
//       }

//       if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
//           cb(true);
//       } else {
//           console.log(`Blocked connection from: ${origin}`);
//           return cb(false, 401, 'Unauthorized');
//       }
//   }
// });

// wss.on('connection', (ws) => {
//   console.log('connected')
//   let user: User | undefined;
//   user = new User(ws);

//   ws.on('error', (error) => {
//     console.log(error)
//     ws.close();
//   });

//   ws.onclose = () => {
//     user?.destroy();
//     console.log('WebSocket was closed')
//   }

//   // ws.send('something')
// })

// console.log('WEBSOCKET SERVER STARTED ON 3003')

import express from 'express';
import * as socket from 'socket.io'
import cors from 'cors';
import { User } from './User';
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors({
  origin: '*'
}));


const server = app.listen(3003, () => {
  console.log('Server started on PORT 3003')
})

const io = new socket.Server(server, {
  cors: {
    origin: '*',
    credentials: true
  }
});

io.on('connection', (socket) => {
  console.log('Finally connected')
  let user: User | undefined;
  user = new User(socket);

  socket.on('disconnect', () => {
    user?.destroy(user.id);
    console.log('WebSocket was closed')
  });

})
