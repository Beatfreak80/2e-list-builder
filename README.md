# 2nd Edition List Builder

An army list builder for Warhammer 40,000 2nd edition. It covers the Imperial Guard from the 1995 Codex and the Necrons from an unofficial, home-made codex, and is built so other factions can be added.

- Pick units, weapons, wargear cards, vehicle cards and upgrades, with points kept as you go.
- Checks the Codex army rules and explains anything that breaks them. It never stops you editing.
- Prints a roster with stat lines, weapon profiles, cards and rules, or saves it as a PDF.
- Shares an army as a link, as text or as a file.
- Works offline after the first visit, and can be added to a phone's home screen.

There is no account and no database. Armies are saved in the browser on each person's own device. Clearing the browser's data deletes them, so use the backup file for anything you want to keep.

## Run it

Needs Node 24.

```
npm install
npm run dev        # http://localhost:5174
```

| Command | What it does |
| --- | --- |
| `npm test` | Rules and points tests, including the Codex sample army |
| `npm run test:ui` | Browser tests at phone size |
| `npm run lint` | Code checks |
| `npm run build` | Builds the site into `dist` |

## Put it on GitHub Pages

1. Push this folder to a GitHub repository, on the `main` branch.
2. In the repository, open Settings, then Pages, and set Source to **GitHub Actions**.
3. Each push to `main` then builds and publishes the site.

## Add a faction

1. Copy `src/data/factions/imperial-guard.ts` as a starting point. A faction file holds its units, weapon lists, army percentages and special army rules.
2. Add any new weapons to `src/data/weapons.ts`, cards to `cards.ts`, special rules to `rules.ts` and vehicles to `datafaxes.ts`.
3. Register the faction in `src/data/factions/index.ts`.

The engine and screens read this data, so most factions shouldn't need changes to them. Add a sample army from the faction's Codex to `tests/engine.test.ts` to check the points.

Don't rename the `id` of a unit, option, weapon or card once people are using it: saved armies and shared links refer to them.

## Rules notes

- Wargear cards can go to one model each, as the Codex says (page 73). The later White Dwarf 195 rule, which allows repeats by rarity, is a setting in each army's details.
- White Dwarf and Citadel Journal options are off unless you turn them on in the army's details.
- Necrons use the rarity limits in their own codex (page 14): any number of Uncommon cards, one each of Rare and Unique, and one Unique per model.
- Allies and vehicle damage tables aren't included.
- Rules text is summarised. You need the books to play.

Rules reference: [2ed1993.com](https://2ed1993.com/factions).

This is an unofficial fan project. It is not endorsed by Games Workshop. Warhammer 40,000 and related names are trademarks of Games Workshop Ltd.
