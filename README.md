# MechaSense

Expo SDK 54 app for on-device engine audio analysis (FFT, MFCC, heuristics). Use **Expo Go** from the App Store or Play Store (version **54.x**).

## Requirements

- [Node.js](https://nodejs.org/) 20 LTS or newer
- npm (comes with Node)
- Phone with **Expo Go** supporting SDK **54** (same major/minor as this repo’s `expo` version in `package.json`)

## Clone and run

```bash
git clone https://github.com/<your-username>/MechaSense.git
cd MechaSense
npm install
npm start
```

Then scan the QR code with Expo Go (Android) or the Camera app (iOS).

Use a clean Metro cache if something looks stuck:

```bash
npx expo start --clear
```

## Project layout

- `App.jsx` — root component
- `index.js` — entry (registers the app with Expo)
- `src/` — screens, audio pipeline, ML helpers, navigation

## Notes

- `npm install` runs a small postinstall script that adjusts the local Expo CLI when the Expo API is unreachable (corporate networks, SSL issues). It only touches files under `node_modules/expo/.../@expo/cli`.
- This app is configured with **New Architecture disabled** (`newArchEnabled: false` in `app.json`) for the most reliable experience in **Expo Go**.
