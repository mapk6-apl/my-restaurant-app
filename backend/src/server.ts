import express from 'express';
import { configureApp } from './application.ts';
import pool from './db.ts';

const app = express();
configureApp(app);
app.locals.db = pool;

if (process.env.VERCEL) {
  app.set('trust proxy', 1);
} else {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`Sombr API listening on port ${port}`);
  });
}

export default app;
