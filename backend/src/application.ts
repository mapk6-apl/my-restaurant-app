import { restaurantRoutes } from './routes/restaurant.ts';
import adminMenu from './routes/adminMenu.ts';
import orderRoutes from './routes/orders.ts';
import cardRoutes from './routes/cards.ts';
import express from 'express';
import { fileURLToPath } from 'node:url';
import checkoutRoutes from './routes/checkout.ts';
import menuRoutes from './routes/menu.ts';
import authRoutes from './routes/auth.ts';
import adminRoutes from './routes/admin.ts';
import profileRoutes from './routes/profile.ts';

export function configureApp(app: express.Express) {
  app.use('/api/admin/menu', adminMenu);
  app.use(express.json());
  restaurantRoutes(app);
  // Vercel serves public files directly. Express serves the same paths locally.
  if (!process.env.VERCEL) {
    const menuPhotos = fileURLToPath(new URL('../public/images/menu/', import.meta.url));
    app.use('/images/menu', express.static(menuPhotos));
  }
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
  return app;
}
