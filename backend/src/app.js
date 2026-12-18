import { restaurantRoutes } from './routes/restaurant.js';
import adminMenu from './routes/adminMenu.js';
import orderRoutes from './routes/orders.js';
import cardRoutes from './routes/cards.js';
import express from 'express';
import { fileURLToPath } from 'node:url';
import checkoutRoutes from './routes/checkout.js';
import menuRoutes from './routes/menu.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import profileRoutes from './routes/profile.js';

const app = express();

app.use('/api/admin/menu', adminMenu);
app.use(express.json());
restaurantRoutes(app);
const menuPhotos = fileURLToPath(new URL('../public/menu/', import.meta.url));
app.use('/images/menu', express.static(menuPhotos));
app.use('/api/cards', cardRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/profile', profileRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;
