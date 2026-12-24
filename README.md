# Penny Wallet Admin

The control panel for Penny Wallet administrators. It has no database and no money rules of its own: every
action goes to the API in the Penny Wallet website (`../Penny_Wallet_US`), which checks that you are an admin,
does the work and writes the audit log.

## Run it

1. Start the website (`Penny_Wallet_US`) on port 3000.
2. `npm install`
3. `npm run dev`, then open http://localhost:3001

Log in with an account whose role is `admin`. The website's `npm run seed` script creates one.

## Put it online

Set `BACKEND_URL` to the website's https address **before** `npm run build`, because it is fixed at build time.
Host the panel on its own address, such as `admin.your-domain.com`, and keep that address private.
