# Earth shoop

## Run locally

Open PowerShell in this folder and run:

```powershell
php -S 127.0.0.1:8000 router.php
```

Open `http://127.0.0.1:8000` in a browser. The admin login needs the PHP server; opening `index.html` directly will not provide session authentication.

## First admin account

Choose **จัดการร้าน** and create a username and password. Use at least 10 characters for the password. The password is stored as a hash in `data/admin.json`; that file is excluded from Git and blocked by the local router. Keep the PHP development server on `127.0.0.1`; it is intended for local coursework, not public hosting.

## Product images and demo data

The admin form accepts an `https://` image URL or a built-in asset path such as `assets/xbox.svg`, `assets/steam.svg`, `assets/playstation.svg`, or `assets/nintendo.svg`. A custom `assets/` filename must exist in the project. Product and order data are stored in this browser's `localStorage`, so they are not shared with other devices or browsers.