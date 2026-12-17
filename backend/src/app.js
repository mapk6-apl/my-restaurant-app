import express from 'express';
import { fileURLToPath } from 'node:url';

const app = express();

app.use(express.json());
const menuPhotos = fileURLToPath(new URL('../public/menu/', import.meta.url));
app.use('/images/menu', express.static(menuPhotos));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;
