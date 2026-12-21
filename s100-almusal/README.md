# ☀️ Sinag S100: Almusal & Sari-Sari — Next.js 16 + Supabase

Warm Filipino breakfast (*almusal*) & neighborhood condo *sari-sari tindahan* storefront built specifically for **Sunshine 100 City Plaza, Pioneer St., Mandaluyong**.

## Theme & Features
- **Pinoy Morning Palette & Identity**: *Sinag* (morning sun ray — a nod to Sunshine 100) styled with warm pandesal-crumb cream (`#FFFAF0`), Kapeng Barako espresso brown (`#3B1F0E`), terracotta-atchara orange (`#C84B11`), sunny-side egg yolk gold (`#F59E0B`), banana-leaf green (`#1E5631`), and subtle sari-sari awning stripes + woven *banig* texture.
- **Authentic Filipino Breakfast Menu**:
  - **Silog Meals**: Beef Tapsilog, Vigan Longsilog, Crispy Boneless Bangsilog, Pampanga Tocilog, Toasted Corned Beef Silog.
  - **Pandesal & Lugaw**: Mainit na Malunggay Pandesal (6 pcs), Kesong Puti & Glazed Ham Pandesal, Tablea Champorado & Crispy Tuyo, Arroz Caldo, Suman sa Lihiya at Mangga.
  - **Barako & Taho**: Kapeng Barako (muscovado-sweetened, hot or iced), Tsokolate de Batirol, Taho sa Umaga Cup, Calamansi Honey Salabat.
  - **Sari-Sari Tindahan (1-Click Expansion)**: Pre-seeded with Pancit Canton, Itlog na Pula + Fresh Eggs, 5L Tubig Jug, Kopiko/Milo tingi bundle, Yelo tube ice, and Condo Emergency Tingi Kit.
- **One-Tap Silog Kusina Requests**: Neighbors can tap `+ Malasado (runny) egg`, `+ Well-done egg`, `+ Extra spiced suka`, `+ Extra garlic bits`, or `+ Chili oil on side` right inside the Sunshine 100 checkout modal.
- **Sunshine 100 Free Unit Delivery + COD / GCash / Bank Transfer**: Tower 1, 2 & 3 selector, unit number, door drop-off preference, COD bill change selector (`₱500` / `₱1,000` / `Exact`), copyable GCash/Bank details, and shareable Viber order slip.

## Quick Setup
1. `npm install`
2. Run `supabase/schema.sql` inside your **Supabase SQL Editor** (if upgrading from v1 in the same Supabase project, uncomment the 4 `drop table` lines at the top of `supabase/schema.sql` first).
3. Copy `.env.example` to `.env.local` and paste your Supabase URL, Publishable Key, and GCash/Bank details.
4. Run `npm run dev` and open `http://localhost:3000` (and `http://localhost:3000/admin` for the live Kusina & Tindahan dashboard).
