# মমমা প্রকাশনী (Momma Prokashoni)

A bilingual (Bangla default + English toggle) online bookstore, special package portal, and e-book platform for **মমমা প্রকাশনী**, Badalgachhi, Naogaon.

## Brand & Contact
- **Name:** মমমা প্রকাশনী (Momma Prokashoni)
- **Address:** বদলগাছী, নওগাঁ (Badalgachhi, Naogaon)
- **Mobile & WhatsApp:** 01795-635872

## Core Features
- **Bilingual Storefront (`বাং | ইং`)** defaulting to Bangla with `Hind Siliguri` & `Inter` typography
- **Responsive Grids:** 2-column mobile, 3-column tablet, 4-5 column desktop book showcases
- **Dynamic Book Covers:** Clean watermark-free `<BookCover />` SVG/linen fallback + Firebase Storage upload or external URL support
- **Sections:** Newly Published (Pre-order), Popular Books (Discounts & Free E-books), Upcoming Books (Notify-me / Disabled cart), Special Packages/Bundles, Category Filtering, Trust Highlights, 4-Step Delivery Workflow, Dark Navy Footer & floating WhatsApp button
- **Cart, Checkout & Account:** Slide-over cart drawer, Naogaon (৳ 60) vs Outside (৳ 120) delivery selector, Cash on Delivery & bKash/Nagad TrxID payment, WhatsApp order confirmation summary, Firebase Google Sign-in & order history
- **Protected Admin Dashboard (`/admin`):** Overview KPIs, Books CRUD (cover upload / URL + preview), Packages CRUD, Orders status updates + 1-click WhatsApp customer contact, Hero & delivery settings editor, and 1-click Seed Demo Data tool

## Firebase Setup
1. Create or connect a Firebase project with **Firestore**, **Authentication (Google Sign-in)**, and **Storage**.
2. Deploy `firestore.rules` and `storage.rules` from the project root.
3. Update `firebase-applet-config.json` (in AI Studio this is provisioned automatically) or set environment variables from `.env.example`.
4. Add admin email(s) to `NEXT_PUBLIC_ADMIN_EMAILS` and verify the admin email in `firestore.rules` & `storage.rules`.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Vercel Deployment
1. Push this repository to **GitHub**.
2. Import the repository in **Vercel**.
3. Configure environment variables listed in `.env.example` in Vercel Project Settings.
4. Set Build Command to `npm run build` and Output Directory to `dist`.
5. Deploy!
