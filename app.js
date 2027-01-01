(function () {
  "use strict";

  const { periods } = window.leagueData;
  const periodSelect = document.getElementById("period-select");
  const searchInput = document.getElementById("player-search");
  const standingsBody = document.getElementById("standings-body");
  const emptyState = document.getElementById("empty-state");
  const factionHeading = document.getElementById("faction-heading");
  let activePeriod;

  function getMatches(period) {
    return period.players.reduce((total, player) => total + player.wins + player.losses, 0) / 2;
  }

  function getWinRate(player) {
    const matches = player.wins + player.losses;
    return matches ? Math.round((player.wins / matches) * 100) : 0;
  }

  function initials(name) {
    return name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  }

  function renderStandings() {
    const hasFaction = activePeriod.year >= 2027;
    factionHeading.hidden = !hasFaction;

    const rankedPlayers = [...activePeriod.players].sort((a, b) => {
      return b.wins - a.wins || getWinRate(b) - getWinRate(a) || a.name.localeCompare(b.name);
    });
    const query = searchInput.value.trim().toLocaleLowerCase();
    const visiblePlayers = rankedPlayers.filter((player) => player.name.toLocaleLowerCase().includes(query));

    standingsBody.innerHTML = visiblePlayers.map((player) => {
      const rank = rankedPlayers.indexOf(player) + 1;
      const rate = getWinRate(player);
      const factionCell = hasFaction
        ? `<td>${player.faction ? `<span class="faction-tag">${escapeHtml(player.faction)}</span>` : '<span class="faction-empty">—</span>'}</td>`
        : "";

      return `<tr>
        <td><span class="rank-number${rank === 1 ? " top-rank" : ""}">${String(rank).padStart(2, "0")}</span></td>
        <td><div class="player-cell"><span class="avatar" aria-hidden="true">${escapeHtml(initials(player.name))}</span><span><span class="player-name">${escapeHtml(player.name)}</span><span class="player-tag">LEAGUE PLAYER</span></span></div></td>
        ${factionCell}
        <td><span class="record">${player.wins} — ${player.losses}</span></td>
        <td><div class="rate-cell"><span class="rate-track" aria-hidden="true"><span class="rate-fill" style="display:block;width:${rate}%"></span></span><span class="rate-value">${rate}%</span></div></td>
        <td><span class="wins-count">${player.wins}</span></td>
      </tr>`;
    }).join("");

    emptyState.hidden = visiblePlayers.length !== 0;
    document.getElementById("results-count").textContent = `${visiblePlayers.length} PLAYER${visiblePlayers.length === 1 ? "" : "S"} SHOWN`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function renderPeriod(period) {
    activePeriod = period;
    document.getElementById("period-dates").textContent = period.dates;
    document.getElementById("champion-name").textContent = period.champion || "To be decided";
    document.getElementById("champion-detail").textContent = "TOP OF THE QUARTER";
    document.getElementById("draw-winner-name").textContent = period.drawPrize || "To be drawn";
    document.getElementById("draw-winner-detail").textContent = "QUARTERLY DRAW";
    document.getElementById("player-count").textContent = period.players.length;
    document.getElementById("match-count").textContent = getMatches(period);
    renderStandings();
  }

  periods.forEach((period) => {
    const option = document.createElement("option");
    option.value = period.id;
    option.textContent = period.label;
    periodSelect.append(option);
  });
  periodSelect.addEventListener("change", () => {
    const selectedPeriod = periods.find((period) => period.id === periodSelect.value);
    if (selectedPeriod) renderPeriod(selectedPeriod);
  });
  searchInput.addEventListener("input", renderStandings);

  renderPeriod(periods[0]);
})();
