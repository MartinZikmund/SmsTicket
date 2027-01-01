# Store images

One command makes every image for Google Play and the App Store in English and Czech. The results go to `out/`, which git ignores.

```
cd docs/store
npm ci
npm run build
```

It needs Node.js 22, Microsoft Edge and the .NET SDK with the WebAssembly workload. The headlines use Bahnschrift on Windows and DIN Alternate on macOS.

The script publishes the WebAssembly app, fills it with sample purchases, takes its screens in headless Edge and draws the store images around them. The browser version has no ads and no status bar, so neither can end up in a store image.

| File in `out/<lang>/` | Where it goes | Size |
| --- | --- | --- |
| `play-phone-*.jpg` | Google Play, phone | 1080×1920 |
| `play-tablet-*.jpg` | Google Play, 7" and 10" tablet. No headlines, Google asks for the bare app there | 1440×2560 |
| `play-feature-graphic.jpg` | Google Play, feature graphic | 1024×500 |
| `iphone-6.9-*.jpg` | App Store, 6.9" iPhone | 1290×2796 |
| `iphone-6.3-*.jpg` | App Store, 6.3" iPhone | 1206×2622 |
| `ipad-13-*.jpg` | App Store, 13" iPad | 2064×2752 |

`out/play-icon.png` (512×512) is the Google Play icon. The App Store takes its icon from the app package.

Upload the screenshots in the order of their numbers: the tram line continues from one to the next.

## Changing them

- Headlines, sample purchases, cities and themes: `content.mjs`
- Look and sizes: `render.mjs`
- `npm run build -- --render-only` redraws the images from the last screens.
- `--lang en` and `--format play-phone` take only some of the screens. `--app <wwwroot>` uses an app that is already published.
