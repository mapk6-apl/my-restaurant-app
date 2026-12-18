import app from './app.ts';
import pool from './db.ts';

app.locals.db = pool;
const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Sombr API listening on port ${port}`);
});
