# QuickInvoice Pro

Single-page web app to generate professional invoices instantly. Free download adds small branding; upgrade for $2 to remove branding and add your logo.

## Features
- No sign-up, fast invoice form
- PDF generation via jsPDF
- Free and Pro downloads
- Stripe Checkout (global cards)
- Razorpay Checkout (India: UPI/cards)
- Mobile-first, responsive UI

## Local use (Free downloads work immediately)
- Open `quickinvoice-pro/index.html` in a browser, or run a static server:

```bash
npm i -g serve
serve . -l 5173
```

Visit `http://localhost:5173/quickinvoice-pro/`.

## Enabling payments (Netlify)
1. Push this repo to Git and import into Netlify.
2. Set environment variables in your Netlify site settings:
   - `STRIPE_PUBLISHABLE_KEY` (pk_...)
   - `STRIPE_SECRET_KEY` (sk_...)
   - Optional: `STRIPE_AMOUNT_CENTS` (default `200`), `STRIPE_CURRENCY` (default `usd`)
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - Optional: `RAZORPAY_AMOUNT_PAISE` (default `20000`), `RAZORPAY_CURRENCY` (default `INR`)
3. Deploy. The app calls `/.netlify/functions/*` endpoints automatically.

Stripe flow: creates a Checkout Session for $2 and redirects; on success, user returns with `session_id` for server-side verification, then auto-downloads the Pro PDF.

Razorpay flow: creates an order server-side; the client opens the Razorpay modal, completes payment, then server verifies the signature and triggers Pro PDF download.

## Notes
- Free version adds a tiny "Made with QuickInvoice" footer on the PDF.
- Pro version removes branding and includes your uploaded logo.
- The app stores draft data and logo in `localStorage` to persist through payment redirects.
- Do not expose secret keys in client code. Only publishable keys are returned by `getPublicConfig`.

## Deploy elsewhere
- GitHub Pages: works for free downloads, but payments require serverless functions. Use Netlify/Vercel for functions.

## License
MIT