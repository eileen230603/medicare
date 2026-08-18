import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';

import rutasEstudios from './routes/estudios.js';

const app = express();
const puerto = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req: Request, res: Response) => {
  res.json({ status: 'API Marketplace en línea' });
});

app.use('/api/estudios', rutasEstudios);

app.listen(puerto, () => {
  console.log(`🚀 API Marketplace en línea en http://localhost:${puerto}`);
});
