# North Bay Games & Hobbies — Judgement League Dashboard

A static, responsive scoreboard for the quarterly Creature Caster: Judgement
League. Open `index.html` in a browser to preview it; no build step or runtime
dependencies are required.

## Updating the standings

The dashboard reads its periods from `data.js`. Replace the clearly labeled
preview records with verified results, keeping this shape:

```js
window.leagueData = {
  periods: [{
    id: "2027-q1",
    label: "Q1 · 2027",
    dates: "JAN 01 — MAR 31, 2027",
    year: 2027,
    champion: "Player name",
    drawPrize: "Player name",
    players: [
      { name: "Player name", wins: 5, losses: 2, faction: "Spires" }
    ]
  }]
};
```

Add a `faction` value (the player's race, tribe, or god) starting in 2027;
earlier periods omit that field and the column is hidden. The win rate is
calculated from wins and losses. The match count assumes all players' results
are recorded, so each match appears once as a win and once as a loss. Periods
are shown in the order they appear in the data.

The linked Google Sheet could not be reached from the authoring environment.
The bundled names and standings are fictional preview data, not league
results. The header uses a simple brand-colored emblem; replace its inline SVG
in `index.html` with the supplied logo asset when that file is available.