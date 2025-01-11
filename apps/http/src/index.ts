import express from 'express'
import { router } from './routes/v1';
import client from '@repo/db/client';
require('dotenv').config();

const app = express();

app.use(express.json());  
app.use('/api/v1', router);

app.listen(3002, () => {
  console.log('Server is running on port 3002');
});

