# OSRS Clan Bingo Board Maker

Make bingo boards for Old School RuneScape clan events and save them as an image to share.

**Use it:** https://xmistikmanx.github.io/osrs-bingo/

## What it does

- Pick a board size (3x3 to 7x7), an optional free centre, and how many tiles of each difficulty
  (Easy, Medium, Hard, Elite, Master, Grandmaster).
- Click **Generate** to fill the board at random from the tile list.
- Click any tile to swap it, pick a specific tile, change its text, or give it your own picture.
- Add a title, subtitle, clan logo and background.
- **Save image** downloads a PNG. **Copy image** copies it for pasting into Discord.

Pictures you add (logo, background, tile pictures) stay in your browser. They are never uploaded.

## Suggest a tile

[Open a tile suggestion](../../issues/new?template=suggest-tile.yml), or edit `data/tiles.json` in a
pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for the format.

## For maintainers

After merging new tiles, download their icons once and commit them:

```sh
python3 scripts/fetch-icons.py            # downloads only icons that are missing
python3 scripts/fetch-icons.py --dry-run  # just list them
```

The script is gentle on the Wiki: one request at a time with a pause in between, and it never
downloads an icon twice. The website itself never loads anything from the Wiki.

Run the checks locally:

```sh
node scripts/validate-tiles.mjs
npm test
python3 -m unittest discover -s tests -p "test_*.py"
```

Preview locally with `python3 -m http.server` and open http://localhost:8000.

To publish, set **Settings → Pages → Source** to **GitHub Actions**. Every push to `main` updates the site.

## Credits

Item images from the [Old School RuneScape Wiki](https://oldschool.runescape.wiki/) (CC BY-NC-SA 3.0).
Old School RuneScape is © Jagex. This project is not affiliated with Jagex. Non-commercial use only.
