import app from './app.js';
import pool from './db.js';

app.locals.db = pool;
const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Sombr API listening on port ${port}`);
});
