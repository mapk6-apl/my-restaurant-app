import express from 'express';
import { fileURLToPath } from 'node:url';
import menuRoutes from './routes/menu.js';
import authRoutes from './routes/auth.js';

const app = express();

app.use(express.json());
const menuPhotos = fileURLToPath(new URL('../public/menu/', import.meta.url));
app.use('/images/menu', express.static(menuPhotos));
app.use('/api/menu', menuRoutes);
app.use('/api/auth', authRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;
