# Adding tiles

All tiles live in `data/tiles.json`. Each tile looks like this:

```json
{
  "id": "dragon-warhammer",
  "text": "Dragon warhammer",
  "difficulty": "hard",
  "category": "Slayer",
  "icons": ["icons/Dragon_warhammer.png"],
  "wikiFiles": ["Dragon_warhammer.png"]
}
```

- `id`: unique, lowercase, words joined with `-`.
- `text`: what the tile says.
- `difficulty`: `easy`, `medium`, `hard`, `elite`, `master` or `grandmaster`.
- `category`: optional, used to filter boards (e.g. Bosses, Raids, Slayer, Skilling, Minigames, Pets).
- `wikiFiles`: up to 4 image file names from the OSRS Wiki. Find one by opening the item's Wiki page,
  clicking its picture, and copying the file name (spaces become `_`).
- `icons`: the same names with `icons/` in front, in the same order.
- A tile with no pictures is fine: leave both lists empty (`[]`).

Don't add the image files yourself. A maintainer downloads them after your change is merged.

Every pull request is checked automatically. If the check fails, its log says which tile is wrong.
