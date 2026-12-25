# Publishing First Light

[Play on GitHub Pages](https://venkatchm.github.io/birdwatching/) · [Source](https://github.com/venkatchm/birdwatching) · [Published files](https://github.com/venkatchm/birdwatching/tree/gh-pages)

The source and tests live on `main`. GitHub Pages serves the root of `gh-pages`. This is a static deployment with no backend. The game loads its compressed models, textures, sounds, fonts and credits from the same project path. Journal entries and settings remain in browser storage. Local testing and the HTTPS site have separate journals.

## Build and check a release

Use Node 24 with npm. The ordinary `npm run build` keeps the existing local preview in `dist/`. The separate Pages build uses [Vite's relative base](https://vite.dev/guide/build.html#relative-base) to preserve the repository path when loading assets.

```sh
npm ci
npm test
npm run build:pages
python3 -m http.server 47993 --bind 127.0.0.1 --directory .work/pages
```

Open [the project path](http://127.0.0.1:47993/birdwatching/) and [the Tree line deep link](http://127.0.0.1:47993/birdwatching/?walk=trees). In another terminal, run the browser suite with an installed Chrome.

```sh
GAME_URL=http://127.0.0.1:47993/birdwatching/ npm run test:e2e
```

## Publish a reviewed build

Publishing is a separate step from pushing source. Use the [configured publishing branch](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and a fresh worktree. Run the following from the repository root after testing and pushing the source commit.

```sh
git fetch origin gh-pages
git worktree add --detach --no-checkout .work/pages-publish origin/gh-pages
cp -R .work/pages/birdwatching/. .work/pages-publish/
touch .work/pages-publish/.nojekyll
git -C .work/pages-publish add -A
git -C .work/pages-publish diff --cached --stat
```

Review the file list. It should contain only built HTML, scripts, styles, licensed game assets, credits, licence files and the empty `.nojekyll` marker. For a changed build, commit and push without forcing.

```sh
git -C .work/pages-publish commit -m "Publish First Light from $(git rev-parse --short HEAD)"
git -C .work/pages-publish push origin HEAD:gh-pages
git worktree remove .work/pages-publish
```

Check the Pages deployment for that commit, then open the public site in a fresh browser profile. Photograph the roller, confirm it, reload and open the journal. Check the credits from Settings. Leave the original reference photographs, private notes, generated videos and local archives out of the published branch.
