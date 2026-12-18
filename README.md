<p align="center">
  <img src="assets/images/iced-latte.png" width="160" alt="Sombr iced latte">
</p>

<h1 align="center">Sombr</h1>

<p align="center">
  Coffee ordering and restaurant management in one React Native app.<br>
  <strong>CodeTribe Academy · React Native Task 5</strong>
</p>

<p align="center">
  <a href="https://drive.google.com/file/d/1HdVJoOeNVYK5ykvr50h1fYmni-riVfPo/view?usp=sharing"><strong>Download Android APK</strong></a> ·
  <a href="https://www.figma.com/board/KVSu3PvzLudTMmpVAt9SeO/my-restaurant-app">View prototype</a> ·
  <a href="#development">Run locally</a>
</p>

---

## ☕ About Sombr

> Order an iced latte with oat milk, add a croissant and follow the order from the kitchen to your door.

Sombr connects customers and restaurant staff through the same order. Customers choose their extras, see the full price and place an order. Staff see the exact customisations in the live queue and update the customer as the order progresses.

## 📲 Download and install

**[Sombr 1.0.0 for Android · Google Drive · 96.6 MB](https://drive.google.com/file/d/1HdVJoOeNVYK5ykvr50h1fYmni-riVfPo/view?usp=sharing)**

1. Open the link on an Android device and tap **Download**.
2. Open **Sombr-1.0.0.apk** from Downloads and follow the installation prompts.
3. Launch Sombr and tap **Browse menu** to explore as a guest, or sign in to place an order.

The APK connects to the hosted API and runs without Expo Go.

> **Test payments** · Use Paystack test cards only. No real money is charged. Use sample customer details when testing on the shared database.

---

## 📸 App screenshots

### Customer

Menu · Drink customisation · Checkout · Order tracking

<!--
<table>
  <tr>
    <td align="center"><img src="screenshots/customer-1.png" width="200" alt="Menu"><br>Menu</td>
    <td align="center"><img src="screenshots/customer-2.png" width="200" alt="Drink customisation"><br>Drink customisation</td>
    <td align="center"><img src="screenshots/customer-3.png" width="200" alt="Checkout"><br>Checkout</td>
    <td align="center"><img src="screenshots/customer-4.png" width="200" alt="Order tracking"><br>Order tracking</td>
  </tr>
</table>
-->

### Admin

Sales overview · Live queue · Menu management · Order history

<!--
<table>
  <tr>
    <td align="center"><img src="screenshots/admin-1.png" width="200" alt="Sales overview"><br>Sales overview</td>
    <td align="center"><img src="screenshots/admin-2.png" width="200" alt="Live queue"><br>Live queue</td>
    <td align="center"><img src="screenshots/admin-3.png" width="200" alt="Menu management"><br>Menu management</td>
    <td align="center"><img src="screenshots/admin-4.png" width="200" alt="Order history"><br>Order history</td>
  </tr>
</table>
-->

---

## ✨ Features

| Customers | Restaurant staff |
| --- | --- |
| Search the menu and filter by category | Add menu items, upload photos and update availability |
| Choose size, milk, sweetness and quantity | See each customer’s selections in the live queue |
| Edit extras in the cart and review delivery costs | Set delivery fees, opening hours and contact details |
| Use a saved address, type a new one or use GPS | Check delivery instructions and update order status |
| Pay through Paystack or select a saved card | Review daily sales and order counts over seven days |
| Track orders and view receipts | Search completed orders by date, customer, phone or order ID |

### Order tracking

**Pending → Preparing → Out for delivery → Completed**

Staff advance orders one step at a time. Customers see the updates in **My orders**. Once an order is complete, it moves from the live queue to the restaurant’s order history.

---

## 🎨 Design and planning

- [Wireframes and prototype in FigJam](https://www.figma.com/board/KVSu3PvzLudTMmpVAt9SeO/my-restaurant-app)
- [Moodboard in Figma Slides](https://www.figma.com/slides/SD89AfP4UUZP2JaPgJBAVF/Sombr-%E2%80%93-Moodboard?node-id=7-30)
- [App sitemap in Canva](https://www.canva.com/design/DAHd1EaKxjk/U6FoHcxU3tEsGWuSuxGKMA/edit)

| Canva designs | Customer | Admin |
| --- | --- | --- |
| Personas | [Customer persona](https://www.canva.com/design/DAHd1E8SWn8/jqzyJRz1OQkWwgYGTLjMig/edit) | [Admin persona](https://www.canva.com/design/DAHd1NMlDFo/N081wAXpPYEpbdDekCsA8A/edit) |
| User stories | [Customer stories](https://www.canva.com/design/DAHd6F__w50/4XLqIY3RP2bXbt4kqjl1QA/edit) | [Admin stories](https://www.canva.com/design/DAHd6Dw6rF8/euJ6awyEwxG5FpL2W9OOxw/edit) |
| User flows | [Placing an order](https://www.canva.com/design/DAHd1KoBPeE/O-KmivmJBkJuJbmhLSvOew/edit) | [Managing an order](https://www.canva.com/design/DAHd1HFcv_8/0XWo4rYM547ufanO1GBdeg/edit) |

---

## 🛠️ Tools and technologies

| Area | Tools |
| --- | --- |
| Mobile app | React Native, Expo SDK 58, Expo Router and TypeScript |
| Cart and session storage | Redux Toolkit, AsyncStorage and Expo SecureStore |
| Location and photos | Expo Location and Expo ImagePicker |
| Backend | Express and TypeScript on Vercel, PostgreSQL on Neon |
| Sign-in and payments | Email and password, Google Sign-In, JWT and Paystack test mode |
| Android builds | Expo EAS Build with the `preview` profile |

## 🗄️ Data management

- **Cart** — Redux Toolkit manages quantities and customisations. AsyncStorage keeps guest and customer carts separate. Guests can sign in at checkout and continue their order.
- **Accounts** — Expo SecureStore stores the session token. The API checks the user’s role before allowing access to admin features.
- **Orders** — The API checks menu prices and extras against PostgreSQL and adds delivery once per order. Receipts keep the original item names and prices even when the menu changes.
- **Cards** — Customers enter card details on Paystack. Sombr stores a reusable payment authorisation and displays the card brand and last four digits.

---

<a id="development"></a>

## ⚙️ Run Sombr locally

### 1. Install the mobile app dependencies

Use Node.js 24 and npm. From the project root, install the mobile dependencies.

```bash
npm ci
```

### 2. Connect to the hosted API

To use the hosted API, create a `.env` file in the project root with this line.

```dotenv
EXPO_PUBLIC_API_URL=https://sombr-api-mapk6.vercel.app/api
```

### 3. Start Expo

```bash
npx expo start
```

Scan the QR code with Expo Go on your phone.

<details>
<summary><strong>Optional · Run your own Express and PostgreSQL backend</strong></summary>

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

</details>

### Run checks

Run these checks from the project root.

```bash
npx expo lint
npx tsc --noEmit
npm --prefix backend run typecheck
npm --prefix backend test
```

Database tests skip when `DATABASE_URL` is unset. To run the full suite with the seeded test database, run `node --env-file=.env --test --test-concurrency=1 test/*.test.ts` from `backend/`.

---

## 📱 Build the Android APK

To build an Android APK with access to the linked Expo project, run the following command from the project root. The `preview` profile in [eas.json](eas.json) uses the hosted API.

```bash
npx eas-cli@latest build --platform android --profile preview
```

---

## 📝 Credits

Copyright © 2026 Sombr. All rights reserved.
