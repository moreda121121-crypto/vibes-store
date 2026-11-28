# Vibes Store

Egyptian streetwear store: storefront plus an admin CRM, in one static project on Firebase (Auth, Firestore, Hosting).

- Live site: https://vibes-store-mreda.web.app
- Admin CRM: `/crm/` on the same site (admin sign-in required)
- Firebase project: `vibes-store-mreda`

## Structure

- `public/` storefront (`index.html`, `assets/`), CRM (`crm/`), product images (`img/`)
- `firestore.rules` security rules (users, orders, payments, admins, activity, chat_logs)
- `firebase.json` hosting and Firestore config

## Notes

- The Firebase web config in the JS files is public by design. Access is controlled by `firestore.rules`.
- Payment handle: the `INSTAPAY` constant in `public/assets/app.js` (single place to change).

## Deploy

```
firebase deploy --only firestore:rules,hosting --project vibes-store-mreda
```
