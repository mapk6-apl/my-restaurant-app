import app from './application.ts';
import pool from './db.ts';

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
