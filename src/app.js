import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';

import authRoute from './routes/auth.js';
import booksRoute from './routes/books.js';
import reviewsRoute from './routes/reviews.js';
import authorsRoute from './routes/authors.js';
import genresRoute from './routes/genres.js';

dotenv.config();
const app = express();

// статика клиента
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/', express.static(path.join(__dirname, '../../client')));

app.use(cors());
app.use(express.json());

// API
app.use('/api/auth', authRoute);
app.use('/api/books', booksRoute);
app.use('/api/reviews', reviewsRoute);
app.use('/api/authors', authorsRoute);
app.use('/api/genres', genresRoute);

// ping DB и запуск
const port = process.env.PORT || 3000;
(async () => {
  try {
    await pool.query('SELECT 1');
    app.listen(port, () => console.log(`[server] http://localhost:${port}`));
  } catch (e) {
    console.error('DB init error', e);
    process.exit(1);
  }
})();
