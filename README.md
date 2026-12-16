# FrameFit Live

Live virtual glasses try-on with the phone's front camera. A Lensora Solutions prototype for ENT600.

- Face tracking: Google MediaPipe Face Landmarker (runs on the phone, nothing is uploaded)
- 3D frames: Three.js, five frames sized true to scale (assumes a 63 mm pupillary distance)
- Compare: see two frames side by side on your face, then keep the one you like
- Where to buy: stock at five sample outlets, sorted by distance if you share your location, with Google Maps directions
- No camera? Tap "Try with a sample photo" on the start screen

## Files

| File | What it is |
|---|---|
| `index.html` | The page and its styling |
| `app.js` | Camera, face tracking and the try-on screen |
| `frames.js` | The five 3D frame models (same as the pitch deck) |
| `assets/` | Product photos of the frames and three sample faces |

## Publish on GitHub Pages

1. Go to github.com and sign in.
2. Click **+** (top right) → **New repository**. Name it `framefit-live`, set it to **Public**, then click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Drag in everything inside this folder: `index.html`, `app.js`, `frames.js`, `README.md` and the `assets` folder. Do not drag the `live-tryon` folder itself; `index.html` must sit at the top level of the repository.
5. Click **Commit changes**.
6. Go to **Settings** → **Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, **Branch** to `main` and the folder to `/ (root)`, then click **Save**.
7. Wait 1–2 minutes and refresh. The address appears at the top of the Pages screen: `https://YOUR-USERNAME.github.io/framefit-live/`

## Use it on a phone

1. Open the address in Chrome (Android) or Safari (iPhone).
2. Tap **Start camera** and allow camera access.
3. Tap or swipe through the frames. The side buttons save a favourite, open **Compare**, show **where to buy**, and change the fit. The camera button saves a photo.

The first load downloads about 4 MB of face-tracking files, so test it once on the venue's Wi-Fi before presenting.

## Updating

Upload the changed files again in the repository (**Add file** → **Upload files**) and commit. GitHub Pages refreshes within a minute or two.
