# DrumFreaks website

The download site for [DrumFreaks](https://github.com/mattekudacy/dtx-python), built with Astro.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # writes dist/
```

## Put it online

Every push to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`).
The repository's Settings > Pages > Source must be GitHub Actions.

It also works on Cloudflare Pages: build command `npm run build`, output directory `dist`.

## Change things

- Downloads, file names and the trailer: `src/site.ts`
- Your own gameplay video: put it in `public/media/` and name it in `src/site.ts`
- Text: `src/pages/index.astro`
- The three looping recordings: `public/media/{practice,songs,results}.mp4`, each with a `.webp` still
- The chart editor picture: `public/media/editor.webp`, a screenshot of the game
- The drumstick cursor: `src/styles/site.css`; its fairy dust: `src/scripts/dust.ts`
- The playable board: `src/scripts/board.ts`

The page asks GitHub for the latest release of the game when it opens, so a new release
needs no change here. Until the first release it says so and hides the download buttons.

Fonts: Kanit and Barlow Semi Condensed, under the SIL Open Font License (`public/fonts/`).
