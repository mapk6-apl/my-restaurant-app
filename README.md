# Sombr

Sombr is a React Native coffee shop app built with Expo. Customers can customise items, place orders and track deliveries. Restaurant staff can manage the menu, update orders and review sales.

## Android download

[Download Sombr 1.0.0 for Android (APK, Google Drive)](https://drive.google.com/file/d/1HdVJoOeNVYK5ykvr50h1fYmni-riVfPo/view?usp=sharing)

Open the link on an Android device, tap **Download** and open the APK to install it. This build connects to the hosted API and runs without Expo Go. Checkout uses Paystack test mode. Use test cards only.

## App screenshots Coming Soon

### Customer

<!-- Menu, item customisation, checkout and order tracking -->

### Admin

<!-- Sales overview, live order queue, menu management and order history -->

## Design and planning

- [Wireframes and prototype in FigJam](https://www.figma.com/board/KVSu3PvzLudTMmpVAt9SeO/my-restaurant-app)
- [Moodboard in Figma Slides](https://www.figma.com/slides/SD89AfP4UUZP2JaPgJBAVF/Sombr-%E2%80%93-Moodboard?node-id=7-30)
- [App sitemap in Canva](https://www.canva.com/design/DAHd1EaKxjk/U6FoHcxU3tEsGWuSuxGKMA/edit)

| Canva designs | Customer | Admin |
| --- | --- | --- |
| Personas | [Customer persona](https://www.canva.com/design/DAHd1E8SWn8/jqzyJRz1OQkWwgYGTLjMig/edit) | [Admin persona](https://www.canva.com/design/DAHd1NMlDFo/N081wAXpPYEpbdDekCsA8A/edit) |
| User stories | [Customer stories](https://www.canva.com/design/DAHd6F__w50/4XLqIY3RP2bXbt4kqjl1QA/edit) | [Admin stories](https://www.canva.com/design/DAHd6Dw6rF8/euJ6awyEwxG5FpL2W9OOxw/edit) |
| User flows | [Placing an order](https://www.canva.com/design/DAHd1KoBPeE/O-KmivmJBkJuJbmhLSvOew/edit) | [Managing an order](https://www.canva.com/design/DAHd1HFcv_8/0XWo4rYM547ufanO1GBdeg/edit) |

## How ordering works

Customers can browse as guests, search the menu and customise drinks by size, milk and sweetness. Signing in at checkout keeps the guest cart. Customers can use their saved address, type a different one or use their current location for that order.

The server checks item prices and extras against the menu and adds the restaurant’s delivery fee once per order. Customers can pay with a saved card or enter a new card on Paystack. After payment, they can follow the order in **My orders**.

**Pending → Preparing → Out for delivery → Completed**

Staff advance paid orders through the live queue. Completed orders move to a searchable history with itemised receipts. Admins can also update the menu, upload photos, set opening hours and delivery fees, and review seven days of sales.

## Tech stack

| Area | Tools |
| --- | --- |
| Mobile app | React Native, Expo SDK 58, Expo Router and TypeScript |
| Cart and session storage | Redux Toolkit, AsyncStorage and Expo SecureStore |
| Location and photos | Expo Location and Expo ImagePicker |
| Backend | Express and TypeScript on Vercel, PostgreSQL on Neon |
| Sign-in and payments | Email and password, Google Sign-In, JWT and Paystack test mode |

## Run the app from source

Use Node.js 24 and npm. From the project root, install the mobile dependencies.

```bash
npm ci
```

To use the hosted API, create a `.env` file in the project root with this line.

```dotenv
EXPO_PUBLIC_API_URL=https://sombr-api-mapk6.vercel.app/api
```

Run `npx expo start` and scan the QR code with Expo Go. The hosted API uses a shared database. Use sample customer details when testing.

## Run your own backend

For an isolated development setup, use a fresh PostgreSQL database. In a separate terminal, run these commands from the project root.

```bash
cd backend
npm ci
cp -n .env.example .env
```

Set the following values in `backend/.env`. Keep server credentials out of the mobile app.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Random session signing secret of at least 32 characters |
| `PORT` | Local API port, normally `3000` |
| `PAYSTACK_SECRET_KEY` | Paystack test secret key for card setup and checkout |
| `GOOGLE_WEB_CLIENT_ID` | Google web client ID for Google Sign-In |
| `PUBLIC_API_ORIGIN` | Browser origin for Google Sign-In, for example `http://localhost:3000` |

From `backend/`, check the connection, create the schema and load the starter menu. Run setup and seeding only on a new database.

```bash
npm run db:check
npm run db:setup
npm run db:seed
npm run dev
```

Check [API health](http://localhost:3000/api/health) and [the menu](http://localhost:3000/api/menu). To use this server on a phone, set the root `EXPO_PUBLIC_API_URL` to `http://<computer-LAN-IP>:3000/api`, connect both devices to the same Wi-Fi and restart Expo.

For local Google Sign-In, add `http://localhost` and `http://localhost:3000` to the Google client’s authorised JavaScript origins. Open [Sombr sign-in](http://localhost:3000/api/auth/google) on the computer running the API. In the app, tap **Continue with Google** and enter the code within five minutes.

New accounts start as customers. To test the admin screens, assign the `admin` role to a dedicated test account in your own database, then sign in again.

## Checks and Android builds

Run these checks from the project root.

```bash
npx expo lint
npx tsc --noEmit
npm --prefix backend run typecheck
npm --prefix backend test
```

Database tests skip when `DATABASE_URL` is unset. To run the full suite with the seeded test database, run `node --env-file=.env --test --test-concurrency=1 test/*.test.ts` from `backend/`.

To build an Android APK with access to the linked Expo project, run the following command from the project root. The `preview` profile in [eas.json](eas.json) uses the hosted API.

```bash
npx eas-cli@latest build --platform android --profile preview
```

## Credits

Copyright © 2026 Sombr. All rights reserved.
