# DrumFreaks website

The download site for [DrumFreaks](https://github.com/mattekudacy/dtx-python), built with Astro.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # writes dist/
```

## Put it online

Cloudflare Pages: connect this repository and choose the Astro preset. Build command
`npm run build`, output directory `dist`. Every push to `main` then deploys.
With your own domain, add an environment variable `SITE`, such as `https://example.com`,
so shared links show the right picture.

## Change things

- Downloads, file names and the trailer: `src/site.ts`
- Your own gameplay video: put it in `public/media/` and name it in `src/site.ts`
- Text: `src/pages/index.astro`
- The playable board: `src/scripts/board.ts`

The page asks GitHub for the latest release of the game when it opens, so a new release
needs no change here. Until the first release it says so and hides the download buttons.

Fonts: Kanit and Barlow Semi Condensed, under the SIL Open Font License (`public/fonts/`).
