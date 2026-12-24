# QR Scanner Pro

A fast, privacy-focused Progressive Web App (PWA) for scanning, decoding, and generating QR codes locally on your device. Built with React, TypeScript, Vite, Tailwind CSS, `jsQR`, and `qrcode`.

## Included Features

- **Home Dashboard**: Quick access to image upload, live scanner, QR generator, batch scan, real scan statistics, and recent scans.
- **Upload QR Image**: Drag-and-drop or gallery picker supporting PNG, JPG, JPEG, and WebP. Decodes locally using native `BarcodeDetector` (multiple QR codes per image when supported) and multi-pass `jsQR`.
- **Batch Image Scanning**: Select multiple images at once, process them sequentially with live progress tracking, review combined results, copy/share/open individual items, and retry failed files.
- **Live Camera Scanner**: Real-time camera scanning with front/rear camera switching, desktop webcam support, flashlight/torch control when hardware supports it, duplicate suppression, and clear error guidance.
- **QR Code Generator**: Create custom QR codes for URLs, plain text, Wi-Fi networks, and contact cards (vCard). Customize pattern style (square, rounded, dots), corner eyes, colors, presets, and error correction level. Download as PNG or SVG, or share directly.
- **Smart Result & Security Checks**: Detects URLs, text, email, phone, Wi-Fi, contacts (vCard/MECARD), geo/map links, SMS, calendar events, and app links. Rejects unsafe schemes (`javascript:`, `data:`, `file:`, etc.), flags suspicious URLs, masks Wi-Fi passwords by default, and redacts Wi-Fi passwords from saved history unless enabled in Settings.
- **Scan History**: Persistent local storage history with search, content-type filters, copy, share, single delete, and clear-all confirmation.
- **Settings, Themes & PWA**: Persisted light/dark mode, haptic vibration, audio chime, Wi-Fi password privacy option, in-app PWA install prompt, offline shell support, About screen, and a Premium roadmap screen (free features stay unlocked; no fake billing).

## Requirements

- Node.js 18+
- **HTTPS or `localhost`** is required by browsers to access the live camera API.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

The static production output is written to `dist/`.

## GitHub & Deployment

### Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: QR Scanner Pro"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### Static Hosting Options

- **GitHub Pages (configured)**: This project is pre-configured with `base: '/Scanning-App/'` for production builds and includes `.github/workflows/deploy.yml`.
  1. Push your repository to `main` on GitHub (`vibecoding458-arch/Scanning-App`).
  2. Open **Settings → Pages** in your GitHub repository.
  3. Under **Build and deployment → Source**, choose **GitHub Actions** (do **not** serve the raw repository root, or browsers will try to load `/src/main.tsx`).
  4. Wait for the **Deploy QR Scanner Pro to GitHub Pages** workflow to finish, then open `https://vibecoding458-arch.github.io/Scanning-App/`.
- **Vercel / Netlify / Cloudflare Pages**: Set `VITE_BASE_PATH=/` as a build environment variable, build command `npm run build`, and output directory `dist`. HTTPS is enabled automatically for live camera scanning.

## Future Android Packaging (Capacitor)

A starter `capacitor.config.json` is included. Replace `com.example.qrscannerpro` with your own reverse-domain app ID before packaging:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run build
npx cap sync android
npx cap open android
```

Add `<uses-permission android:name="android.permission.CAMERA" />` in `android/app/src/main/AndroidManifest.xml`, update the placeholder support email/legal policies, test thoroughly on real Android hardware, and follow Google Play Console privacy disclosures before publishing.
