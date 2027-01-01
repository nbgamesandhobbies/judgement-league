(() => {
  const cfg = window.LEAGUE_CONFIG || {};
  let rawData = null, selectedQuarter = '2026 Q4', ticketsChart = null, winChart = null;
  const $ = id => document.getElementById(id);
  const els = {
    quarterSelect: $('quarterSelect'), quarterMeta: $('quarterMeta'), syncDot: $('syncDot'),
    syncStatus: $('syncStatus'), lastUpdated: $('lastUpdated'), refreshBtn: $('refreshBtn'),
    kpiGames: $('kpiGames'), kpiActive: $('kpiActive'), kpiActiveSub: $('kpiActiveSub'),
    kpiTickets: $('kpiTickets'), kpiOverallWinner: $('kpiOverallWinner'), kpiOverallSub: $('kpiOverallSub'),
    kpiDrawWinner: $('kpiDrawWinner'), kpiDrawSub: $('kpiDrawSub'), leaderboardTitle: $('leaderboardTitle'),
    leaderboardBody: $('leaderboardBody'), quarterResultsBody: $('quarterResultsBody'),
    gamesBody: $('gamesBody'), paintedBody: $('paintedBody'), rosterGrid: $('rosterGrid'),
    playerSearch: $('playerSearch'), gameSearch: $('gameSearch')
  };
  function setSyncState(isLive, text) {
    els.syncDot.className = isLive ? 'sync-dot' : 'sync-dot fallback';
    els.syncStatus.textContent = text;
    els.lastUpdated.textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  async function loadData() {
    const liveUrl = (cfg.APPS_SCRIPT_URL || '').trim();
    const fallbackUrl = cfg.FALLBACK_DATA_URL || './data/initial-data.json';
    if (liveUrl) {
      try {
        const res = await fetch(liveUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        rawData = await res.json();
        setSyncState(true, 'Live from Google Sheet');
      } catch (e) {
        const res = await fetch(fallbackUrl, { cache: 'no-store' });
        rawData = await res.json();
        setSyncState(false, 'Snapshot Mode (Live Sync Unavailable)');
      }
    } else {
      const res = await fetch(fallbackUrl, { cache: 'no-store' });
      rawData = await res.json();
      setSyncState(false, 'Local Snapshot (Set Apps Script URL in config.js)');
    }
    populateQuarterSelector();
    renderAll();
  }
  function populateQuarterSelector() {
    const quarters = rawData.quarters || [];
    const prev = selectedQuarter;
    els.quarterSelect.innerHTML = '<option value="ALL">All Time</option>';
    quarters.forEach(q => {
      const o = document.createElement('option');
      o.value = q.quarter; o.textContent = q.quarter;
      els.quarterSelect.appendChild(o);
    });
    const defQ = (rawData.meta && rawData.meta.defaultQuarter) || (quarters[0] && quarters[0].quarter) || 'ALL';
    selectedQuarter = [...els.quarterSelect.options].some(o => o.value === prev) ? prev : defQ;
    els.quarterSelect.value = selectedQuarter;
  }
  function computeStandingsForQuarter(qFilter) {
    const roster = (rawData.roster || []).map(r => r.player);
    const games = (rawData.games || []).filter(g => qFilter === 'ALL' || g.quarter === qFilter);
    const painted = (rawData.paintedHeroes || []).filter(p => qFilter === 'ALL' || p.quarter === qFilter);
    const map = {};
    const ensure = name => {
      if (!name) return null;
      if (!map[name]) map[name] = { player: name, played: 0, wins: 0, losses: 0, paintedTickets: 0, winPct: null, wlLabel: '-', tickets: 0 };
      return map[name];
    };
    roster.forEach(ensure);
    games.forEach(g => {
      const p1 = ensure(g.player1), p2 = ensure(g.player2);
      if (p1) p1.played++; if (p2) p2.played++;
      if (g.winner === g.player1) { if (p1) p1.wins++; if (p2) p2.losses++; }
      else if (g.winner === g.player2) { if (p2) p2.wins++; if (p1) p1.losses++; }
    });
    const seen = new Set();
    painted.forEach(p => {
      const key = p.player + '||' + p.quarter;
      const e = ensure(p.player);
      if (e && !seen.has(key)) { seen.add(key); e.paintedTickets += (p.ticketEarned > 0 ? p.ticketEarned : 1); }
    });
    const list = Object.values(map).map(s => {
      s.tickets = s.played + s.wins + s.paintedTickets;
      if (s.played > 0) {
        s.winPct = s.wins / s.played;
        s.wlLabel = (s.losses === 0 && s.wins > 0) ? 'Undefeated' : (s.losses === 0 ? '0.00' : (s.wins / s.losses).toFixed(2));
      }
      return s;
    }).sort((a, b) => b.tickets - a.tickets || b.wins - a.wins || b.played - a.played || a.player.localeCompare(b.player));
    list.forEach((s, i) => s.rank = i + 1);
    const leader = list[0] && list[0].tickets > 0 ? list[0] : null;
    return { standings: list, games, painted, rosterCount: roster.length, activePlayers: list.filter(s => s.played > 0 || s.paintedTickets > 0).length, totalTickets: list.reduce((a, b) => a + b.tickets, 0), leader };
  }
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtDate = d => { if (!d) return ''; const dt = new Date(d + 'T00:00:00'); return isNaN(dt) ? d : dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };
  function renderAll() {
    const qInfo = (rawData.quarters || []).find(q => q.quarter === selectedQuarter);
    const data = computeStandingsForQuarter(selectedQuarter);
    els.quarterMeta.textContent = selectedQuarter === 'ALL' ? 'All Recorded Quarters' : (qInfo ? `${fmtDate(qInfo.start)} – ${fmtDate(qInfo.end)} | ${qInfo.status}` : selectedQuarter);
    els.kpiGames.textContent = data.games.length;
    els.kpiActive.textContent = data.activePlayers;
    els.kpiActiveSub.textContent = `of ${data.rosterCount} on the roster`;
    els.kpiTickets.textContent = data.totalTickets;
    els.kpiOverallWinner.textContent = data.leader ? data.leader.player : '-';
    els.kpiOverallSub.textContent = data.leader ? `${data.leader.tickets} tickets (${data.leader.wins}W–${data.leader.losses}L)` : 'No games recorded yet';
    els.kpiDrawWinner.textContent = selectedQuarter === 'ALL' ? 'Per Quarter' : ((qInfo && qInfo.drawPrizeWinner) || 'Pending');
    els.kpiDrawSub.textContent = selectedQuarter === 'ALL' ? 'Select a quarter to view draw' : `Draw for ${selectedQuarter}`;
    els.leaderboardTitle.textContent = `LEADERBOARD — ${selectedQuarter === 'ALL' ? 'ALL TIME' : selectedQuarter}`;
    const pq = (els.playerSearch.value || '').trim().toLowerCase();
    const maxT = Math.max(1, ...data.standings.map(s => s.tickets));
    els.leaderboardBody.innerHTML = data.standings.filter(s => !pq || s.player.toLowerCase().includes(pq)).map(s => {
      const rc = s.rank <= 3 ? `rank-${s.rank}` : '';
      const wl = s.wlLabel === 'Undefeated' ? '<span class="badge badge-undefeated">Undefeated</span>' : s.wlLabel;
      return `<tr><td><span class="rank-badge ${rc}">${s.rank}</span></td><td class="player-name">${esc(s.player)}</td><td class="num-col">${s.played}</td><td class="num-col">${s.wins}</td><td class="num-col">${s.losses}</td><td class="num-col">${s.winPct === null ? '-' : Math.round(s.winPct*100)+'%'}</td><td class="num-col">${wl}</td><td class="num-col">${s.paintedTickets}</td><td class="num-col"><div class="ticket-bar-wrap"><div class="ticket-bar-bg"><div class="ticket-bar-fill" style="width:${Math.round(s.tickets/maxT*100)}%"></div></div><span class="ticket-total">${s.tickets}</span></div></td></tr>`;
    }).join('');
    els.quarterResultsBody.innerHTML = (rawData.quarters || []).map(q => {
      const qs = computeStandingsForQuarter(q.quarter);
      const cls = (q.status||'').toLowerCase() === 'closed' ? 'badge-closed' : ((q.status||'').toLowerCase() === 'in progress' ? 'badge-active' : 'badge-upcoming');
      return `<tr><td class="player-name">${esc(q.quarter)}</td><td><span class="badge ${cls}">${esc(q.status)}</span></td><td>${qs.leader ? esc(qs.leader.player) : '-'}</td><td>${q.drawPrizeWinner ? esc(q.drawPrizeWinner) : 'Pending'}</td></tr>`;
    }).join('');
    const gq = (els.gameSearch.value || '').trim().toLowerCase();
    const fg = data.games.slice().reverse().filter(g => !gq || [g.player1,g.player2,g.winner,g.date].some(v => (v||'').toLowerCase().includes(gq)));
    els.gamesBody.innerHTML = fg.length ? fg.map(g => `<tr><td>${fmtDate(g.date)}</td><td>${esc(g.quarter)}</td><td>${esc(g.player1)}</td><td>${esc(g.player2)}</td><td><span class="badge badge-winner">${esc(g.winner)}</span></td><td>${esc(g.quarterOverride || '—')}</td></tr>`).join('') : `<tr><td colspan="6"><div class="empty-state">No games recorded for this view.</div></td></tr>`;
    els.paintedBody.innerHTML = data.painted.length ? data.painted.map(p => `<tr><td>${fmtDate(p.date)}</td><td class="player-name">${esc(p.player)}</td><td>${esc(p.hero)}</td><td>${esc(p.quarter)}</td><td class="num-col"><span class="badge badge-active">+${p.ticketEarned||1}</span></td></tr>`).join('') : `<tr><td colspan="5"><div class="empty-state">No painted heroes logged yet.</div></td></tr>`;
    els.rosterGrid.innerHTML = (rawData.roster || []).map(r => {
      const s = data.standings.find(x => x.player === r.player);
      return `<div class="roster-card"><div class="name">${esc(r.player)}</div><div class="meta">${s && s.played > 0 ? `${s.wins}W–${s.losses}L · ${s.tickets} tix` : 'No games yet'}</div></div>`;
    }).join('');
    renderCharts(data.standings);
  }
  function renderCharts(standings) {
    if (typeof Chart === 'undefined') return;
    const active = standings.filter(s => s.tickets > 0);
    const labels = active.map(s => s.player);
    if ($('ticketsChart')) {
      if (ticketsChart) ticketsChart.destroy();
      ticketsChart = new Chart($('ticketsChart'), {
        type: 'bar',
        data: { labels, datasets: [
          { label: 'Played', data: active.map(s => s.played), backgroundColor: '#22767B' },
          { label: 'Wins', data: active.map(s => s.wins), backgroundColor: '#604CB5' },
          { label: 'Painted', data: active.map(s => s.paintedTickets), backgroundColor: '#36ADB1' }
        ]},
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, ticks: { color: '#FFF' } }, y: { stacked: true, ticks: { color: '#A4A4A5', precision: 0 } } }, plugins: { legend: { labels: { color: '#A4A4A5' } } } }
      });
    }
    if ($('winRateChart')) {
      if (winChart) winChart.destroy();
      winChart = new Chart($('winRateChart'), {
        type: 'bar',
        data: { labels, datasets: [{ label: 'Win %', data: active.map(s => s.winPct !== null ? Math.round(s.winPct*100) : 0), backgroundColor: '#36ADB1' }] },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { max: 100, ticks: { color: '#A4A4A5' } }, y: { ticks: { color: '#FFF' } } }, plugins: { legend: { display: false } } }
      });
    }
  }
  els.quarterSelect.addEventListener('change', e => { selectedQuarter = e.target.value; renderAll(); });
  els.refreshBtn.addEventListener('click', loadData);
  els.playerSearch.addEventListener('input', renderAll);
  els.gameSearch.addEventListener('input', renderAll);
  document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.tab).classList.add('active');
  }));
  if (cfg.AUTO_REFRESH_MINUTES > 0) setInterval(loadData, cfg.AUTO_REFRESH_MINUTES * 60000);
  loadData();
})();
