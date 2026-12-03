/**
 * Kolberg Volleyballklubb — Servemottak · Courtside
 * Live registrering og analyse av servemottak for trenere.
 */

(function () {
  'use strict';

  // --- STORAGE KEYS ---
  const STORAGE_KEYS = {
    TEAMS_INIT: 'kolberg_rc_teams_initialized_v1',
    TEAMS: 'kolberg_rc_teams_v1',
    MATCHES: 'kolberg_rc_matches_v1',
    APP_STATE: 'kolberg_rc_app_state_v1'
  };

  // --- DEFAULT TEAMS AND ROSTERS (Kolberg) ---
  const DEFAULT_TEAMS = [
    {
      id: 'team_gu19_kolberg',
      name: 'GU19 - Kolberg',
      players: [
        { id: 'p_gu_10', number: 10, name: 'Joachim Moum Arnesen' },
        { id: 'p_gu_20', number: 20, name: 'Dimian Smirnof Hansen' },
        { id: 'p_gu_11', number: 11, name: 'Marius Larsen' },
        { id: 'p_gu_1', number: 1, name: 'Jesper Smistad Bergfald' },
        { id: 'p_gu_8', number: 8, name: 'Hermann Kristiansen' },
        { id: 'p_gu_7', number: 7, name: 'Alfred Eklund' },
        { id: 'p_gu_4', number: 4, name: 'Telje Peat Araldsen' },
        { id: 'p_gu_19', number: 19, name: 'Sander Eriksrud' },
        { id: 'p_gu_3', number: 3, name: 'Vidje Peat Araldsen' }
      ]
    },
    {
      id: 'team_senior_kolberg',
      name: 'Senior Herrer - Kolberg',
      players: [
        { id: 'p_sh_1', number: 1, name: 'Pål Oliver Kristiansen' },
        { id: 'p_sh_2', number: 2, name: 'Christian Emmerich' },
        { id: 'p_sh_3', number: 3, name: 'Gunnar Norås' },
        { id: 'p_sh_4', number: 4, name: 'Gjermund Antonsen' },
        { id: 'p_sh_5', number: 5, name: 'Nils Petter Krog' },
        { id: 'p_sh_6', number: 6, name: 'Rune Langnes' }
      ]
    },
    {
      id: 'team_ju19_kolberg',
      name: 'J19 - Kolberg',
      players: [
        { id: 'p_ju_1', number: 1, name: 'Spiller 1' },
        { id: 'p_ju_2', number: 2, name: 'Spiller 2' },
        { id: 'p_ju_3', number: 3, name: 'Spiller 3' },
        { id: 'p_ju_4', number: 4, name: 'Spiller 4' },
        { id: 'p_ju_5', number: 5, name: 'Spiller 5' },
        { id: 'p_ju_6', number: 6, name: 'Spiller 6' }
      ]
    },
    {
      id: 'team_ju15_kolberg',
      name: 'J15 - Kolberg',
      players: [
        { id: 'p_j15_1', number: 1, name: 'Spiller 1' },
        { id: 'p_j15_2', number: 2, name: 'Spiller 2' },
        { id: 'p_j15_3', number: 3, name: 'Spiller 3' },
        { id: 'p_j15_4', number: 4, name: 'Spiller 4' },
        { id: 'p_j15_5', number: 5, name: 'Spiller 5' },
        { id: 'p_j15_6', number: 6, name: 'Spiller 6' }
      ]
    }
  ];

  // --- APPLICATION STATE ---
  let appState = {
    view: 'home', // 'home' | 'teams' | 'match' | 'summary'
    activeMatchId: null,
    activeTeamIdForConfig: null,
    liveDraft: {
      step: 1, // 1: Location, 2: Receiver, 3: Grade
      selectedLocation: null,
      selectedPlayerId: null,
      isEditing: false,
      editReceptionId: null
    },
    statsScopeLive: 'all',
    statsScopeSummary: 'all'
  };

  let teams = [];
  let matches = [];
  let storageFailed = false;

  let courtKeyboardReticle = { x: 0.5, y: 0.5 };

  // --- LOCAL STORAGE HELPERS ---
  function safeGetStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      handleStorageFailure();
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      localStorage.setItem(key, val);
      return true;
    } catch (e) {
      handleStorageFailure();
      return false;
    }
  }

  function handleStorageFailure() {
    if (!storageFailed) {
      storageFailed = true;
      const alertEl = document.getElementById('storageAlert');
      if (alertEl) alertEl.classList.add('visible');
    }
  }

  // --- INITIALIZATION ---
  function initData() {
    const initialized = safeGetStorage(STORAGE_KEYS.TEAMS_INIT);
    if (!initialized) {
      teams = JSON.parse(JSON.stringify(DEFAULT_TEAMS));
      safeSetStorage(STORAGE_KEYS.TEAMS, JSON.stringify(teams));
      safeSetStorage(STORAGE_KEYS.TEAMS_INIT, 'true');
    } else {
      const storedTeams = safeGetStorage(STORAGE_KEYS.TEAMS);
      teams = storedTeams ? JSON.parse(storedTeams) : JSON.parse(JSON.stringify(DEFAULT_TEAMS));
    }

    const storedMatches = safeGetStorage(STORAGE_KEYS.MATCHES);
    matches = storedMatches ? JSON.parse(storedMatches) : [];

    const storedAppState = safeGetStorage(STORAGE_KEYS.APP_STATE);
    if (storedAppState) {
      try {
        const parsed = JSON.parse(storedAppState);
        appState = Object.assign(appState, parsed);
      } catch (e) {}
    }

    if (appState.view === 'match' && (!appState.activeMatchId || !getActiveMatch())) {
      appState.view = 'home';
      appState.activeMatchId = null;
    }
  }

  function saveTeams() {
    safeSetStorage(STORAGE_KEYS.TEAMS, JSON.stringify(teams));
  }

  function saveMatches() {
    safeSetStorage(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
  }

  function saveAppState() {
    safeSetStorage(STORAGE_KEYS.APP_STATE, JSON.stringify(appState));
  }

  function getActiveMatch() {
    if (!appState.activeMatchId) return null;
    return matches.find(m => m.id === appState.activeMatchId) || null;
  }

  // --- VIEW ROUTING ---
  function navigateTo(viewName) {
    appState.view = viewName;
    saveAppState();
    renderCurrentView();
  }

  function renderCurrentView() {
    document.getElementById('viewHome').style.display = 'none';
    document.getElementById('viewTeams').style.display = 'none';
    document.getElementById('viewMatch').style.display = 'none';
    document.getElementById('viewSummary').style.display = 'none';

    const globalHeader = document.getElementById('globalHeader');
    const headerNavContainer = document.getElementById('headerNavContainer');
    headerNavContainer.innerHTML = '';

    if (appState.view === 'match') {
      globalHeader.classList.add('hidden');
    } else {
      globalHeader.classList.remove('hidden');
    }

    if (appState.view === 'home') {
      document.getElementById('viewHome').style.display = 'flex';
      renderHomeView();
    } else if (appState.view === 'teams') {
      document.getElementById('viewTeams').style.display = 'flex';
      renderTeamsView();
    } else if (appState.view === 'match') {
      document.getElementById('viewMatch').style.display = 'flex';
      renderLiveMatchView();
    } else if (appState.view === 'summary') {
      document.getElementById('viewSummary').style.display = 'flex';
      renderSummaryView();
    }
  }

  // ==========================================
  // 1. HOME VIEW
  // ==========================================
  function renderHomeView() {
    const teamSelect = document.getElementById('selectTeam');
    teamSelect.innerHTML = '';
    teams.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `${t.name} (${t.players.length} spillere)`;
      teamSelect.appendChild(opt);
    });

    renderMatchesList();
  }

  function renderMatchesList() {
    const container = document.getElementById('matchesList');
    container.innerHTML = '';
    const badge = document.getElementById('matchesCountBadge');
    badge.textContent = `${matches.length} ${matches.length === 1 ? 'kamp' : 'kamper'}`;

    if (matches.length === 0) {
      container.innerHTML = '<div style="color:#94a3b8; font-size:0.85rem; padding:8px 0; text-align:center;">Ingen kamper registrert ennå.</div>';
      return;
    }

    const sortedMatches = [...matches].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    sortedMatches.forEach(match => {
      const isComplete = match.status === 'completed';
      const d = new Date(match.createdAt);
      const dateStr = d.toLocaleDateString('no-NO', { month: 'short', day: 'numeric', year: 'numeric' });
      const totalRecs = match.receptions ? match.receptions.length : 0;
      const setsCount = match.sets ? match.sets.length : match.currentSet;

      const item = document.createElement('div');
      item.className = 'match-item';
      item.innerHTML = `
        <div style="flex:1;">
          <div class="match-item-title">${escapeHtml(match.teamName)} vs ${escapeHtml(match.opponent)}</div>
          <div class="match-item-sub">${dateStr} · ${setsCount} sett · ${totalRecs} mottak ${isComplete ? '· <span style="color:#86efac; font-weight:700;">Fullført</span>' : '· <span style="color:#fde047; font-weight:700;">Pågår (Sett ' + match.currentSet + ')</span>'}</div>
        </div>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" class="btn btn-secondary btn-sm btn-open-match">${isComplete ? 'Oppsummering' : 'Fortsett'}</button>
          <button type="button" class="btn btn-outline btn-sm btn-export-match" title="Eksporter CSV">CSV</button>
        </div>
      `;

      item.querySelector('.btn-open-match').addEventListener('click', (e) => {
        e.stopPropagation();
        appState.activeMatchId = match.id;
        if (isComplete) {
          navigateTo('summary');
        } else {
          navigateTo('match');
        }
      });

      item.querySelector('.btn-export-match').addEventListener('click', (e) => {
        e.stopPropagation();
        exportMatchCsv(match);
      });

      container.appendChild(item);
    });
  }

  function handleStartMatch() {
    const teamSelect = document.getElementById('selectTeam');
    const opponentInput = document.getElementById('inputOpponent');
    const valMsg = document.getElementById('setupValidationMsg');

    const selectedTeamId = teamSelect.value;
    const opponentName = opponentInput.value.trim();

    valMsg.style.display = 'none';

    if (!opponentName) {
      valMsg.textContent = 'Vennligst oppgi navn på motstanderen.';
      valMsg.style.display = 'block';
      opponentInput.focus();
      return;
    }

    const team = teams.find(t => t.id === selectedTeamId);
    if (!team || !team.players || team.players.length === 0) {
      valMsg.textContent = 'Det valgte laget må ha minst én registrert spiller.';
      valMsg.style.display = 'block';
      return;
    }

    const newMatch = {
      id: `match_${Date.now()}`,
      teamId: team.id,
      teamName: team.name,
      opponent: opponentName,
      status: 'in_progress',
      currentSet: 1,
      sets: [
        { setNumber: 1, status: 'in_progress' }
      ],
      roster: JSON.parse(JSON.stringify(team.players)),
      receptions: [],
      createdAt: new Date().toISOString()
    };

    matches.push(newMatch);
    appState.activeMatchId = newMatch.id;
    appState.liveDraft = {
      step: 1,
      selectedLocation: null,
      selectedPlayerId: null,
      isEditing: false,
      editReceptionId: null
    };
    appState.statsScopeLive = 'all';

    saveMatches();
    saveAppState();
    opponentInput.value = '';
    navigateTo('match');
  }

  // ==========================================
  // 2. TEAMS & PLAYERS CONFIG VIEW
  // ==========================================
  function renderTeamsView() {
    const tabsContainer = document.getElementById('teamTabsContainer');
    tabsContainer.innerHTML = '';

    if (!appState.activeTeamIdForConfig && teams.length > 0) {
      appState.activeTeamIdForConfig = teams[0].id;
    }

    teams.forEach(team => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `team-tab ${team.id === appState.activeTeamIdForConfig ? 'active' : ''}`;
      tab.textContent = team.name;
      tab.addEventListener('click', () => {
        appState.activeTeamIdForConfig = team.id;
        renderTeamsView();
      });
      tabsContainer.appendChild(tab);
    });

    const activeTeam = teams.find(t => t.id === appState.activeTeamIdForConfig);
    const editorCard = document.getElementById('teamEditorCard');

    if (!activeTeam) {
      editorCard.style.display = 'none';
      return;
    }
    editorCard.style.display = 'block';

    document.getElementById('currentTeamTitle').textContent = `Rediger ${activeTeam.name}`;
    document.getElementById('inputEditTeamName').value = activeTeam.name;
    document.getElementById('rosterCountNum').textContent = activeTeam.players.length;

    const rosterList = document.getElementById('rosterListContainer');
    rosterList.innerHTML = '';

    const sortedPlayers = [...activeTeam.players].sort((a, b) => a.number - b.number);
    sortedPlayers.forEach(player => {
      const item = document.createElement('div');
      item.className = 'roster-item';
      item.innerHTML = `
        <div style="display:flex; align-items:center;">
          <span class="roster-item-num">#${player.number}</span>
          <span>${escapeHtml(player.name)}</span>
        </div>
        <button type="button" class="btn btn-outline btn-sm btn-del-player" style="color:#f87171; border-color:#7f1d1d; padding:2px 8px; min-height:26px;">Slett</button>
      `;

      item.querySelector('.btn-del-player').addEventListener('click', () => {
        handleDeletePlayer(activeTeam.id, player.id);
      });

      rosterList.appendChild(item);
    });
  }

  function handleSaveTeamName() {
    const activeTeam = teams.find(t => t.id === appState.activeTeamIdForConfig);
    if (!activeTeam) return;

    const input = document.getElementById('inputEditTeamName');
    const newName = input.value.trim();
    if (!newName) return;

    activeTeam.name = newName;
    saveTeams();
    renderTeamsView();
    showToast('Lagnavn oppdatert');
  }

  function handleAddPlayer() {
    const activeTeam = teams.find(t => t.id === appState.activeTeamIdForConfig);
    if (!activeTeam) return;

    const numInput = document.getElementById('inputNewPlayerNum');
    const nameInput = document.getElementById('inputNewPlayerName');
    const msg = document.getElementById('playerValidationMsg');
    msg.style.display = 'none';

    const numVal = parseInt(numInput.value, 10);
    const nameVal = nameInput.value.trim();

    if (isNaN(numVal) || numVal < 1 || numVal > 999) {
      msg.textContent = 'Draktnummer må være et tall mellom 1 og 999.';
      msg.style.display = 'block';
      numInput.focus();
      return;
    }

    if (!nameVal) {
      msg.textContent = 'Vennligst oppgi spillernavn.';
      msg.style.display = 'block';
      nameInput.focus();
      return;
    }

    const numberExists = activeTeam.players.some(p => p.number === numVal);
    if (numberExists) {
      msg.textContent = `Draktnummer #${numVal} er allerede i bruk på dette laget.`;
      msg.style.display = 'block';
      numInput.focus();
      return;
    }

    activeTeam.players.push({
      id: `p_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      number: numVal,
      name: nameVal
    });

    saveTeams();
    numInput.value = '';
    nameInput.value = '';
    renderTeamsView();
    showToast(`Lagt til #${numVal} ${nameVal}`);
  }

  function handleDeletePlayer(teamId, playerId) {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    team.players = team.players.filter(p => p.id !== playerId);
    saveTeams();
    renderTeamsView();
    showToast('Spiller slettet');
  }

  function handleCreateNewTeam() {
    const input = document.getElementById('inputCreateTeamName');
    const name = input.value.trim();
    if (!name) return;

    const newTeam = {
      id: `team_${Date.now()}`,
      name: name,
      players: []
    };

    teams.push(newTeam);
    appState.activeTeamIdForConfig = newTeam.id;
    saveTeams();
    input.value = '';
    renderTeamsView();
    showToast(`Opprettet ${name}`);
  }

  function handleDeleteCurrentTeam() {
    const activeTeam = teams.find(t => t.id === appState.activeTeamIdForConfig);
    if (!activeTeam) return;

    showConfirmModal(
      `Slette ${activeTeam.name}?`,
      'Er du sikker på at du vil slette dette laget og spillerstallen permanent?',
      'Slett lag',
      () => {
        teams = teams.filter(t => t.id !== activeTeam.id);
        appState.activeTeamIdForConfig = teams.length > 0 ? teams[0].id : null;
        saveTeams();
        renderTeamsView();
        showToast('Laget ble slettet');
      },
      true
    );
  }

  // ==========================================
  // 3. LIVE RECORDING VIEW
  // ==========================================
  function renderLiveMatchView() {
    const match = getActiveMatch();
    if (!match) {
      navigateTo('home');
      return;
    }

    document.getElementById('liveSetDisplay').textContent = `Sett ${match.currentSet}`;
    const recsInCurrentSet = match.receptions ? match.receptions.filter(r => r.set === match.currentSet).length : 0;
    document.getElementById('liveRecDisplay').textContent = `Mottak #${recsInCurrentSet + 1}`;

    const editBanner = document.getElementById('editModeBanner');
    if (appState.liveDraft.isEditing) {
      editBanner.style.display = 'flex';
      const targetRec = match.receptions.find(r => r.id === appState.liveDraft.editReceptionId);
      if (targetRec) {
        document.getElementById('editModeBannerText').textContent = `Redigerer mottak #${targetRec.receptionNumber} i sett ${targetRec.set}`;
      }
    } else {
      editBanner.style.display = 'none';
    }

    renderProgressBar(appState.liveDraft.step);

    document.getElementById('step1Container').classList.toggle('active', appState.liveDraft.step === 1);
    document.getElementById('step2Container').classList.toggle('active', appState.liveDraft.step === 2);
    document.getElementById('step3Container').classList.toggle('active', appState.liveDraft.step === 3);

    if (appState.liveDraft.step === 1) renderCourtStep(match);
    if (appState.liveDraft.step === 2) renderReceiverStep(match);
    if (appState.liveDraft.step === 3) renderGradeStep(match);

    renderEditLastReceptionControl(match);
    renderLiveStatsAndLeaderboard(match);
  }

  function renderProgressBar(currentStep) {
    const step1 = document.getElementById('progStep1');
    const step2 = document.getElementById('progStep2');
    const step3 = document.getElementById('progStep3');

    step1.classList.toggle('active', currentStep >= 1);
    step2.classList.toggle('active', currentStep >= 2);
    step3.classList.toggle('active', currentStep >= 3);
  }

  // --- STEP 1: COURT INPUT ---
  function renderCourtStep(match) {
    const canvas = document.getElementById('courtCanvas');
    const filteredRecs = getFilteredReceptions(match, appState.statsScopeLive);
    renderCourtHeatmap(canvas, filteredRecs);

    const reticle = document.getElementById('courtReticle');
    if (appState.liveDraft.selectedLocation) {
      const loc = appState.liveDraft.selectedLocation;
      reticle.style.left = `${loc.x * 100}%`;
      reticle.style.top = `${loc.y * 100}%`;
      reticle.classList.add('visible');
    } else {
      reticle.classList.remove('visible');
    }
  }

  function handleCourtTouchOrClick(e) {
    const box = document.getElementById('courtInteractive');
    const rect = box.getBoundingClientRect();

    let clientX = e.clientX;
    let clientY = e.clientY;

    if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    }

    let x = (clientX - rect.left) / rect.width;
    let y = (clientY - rect.top) / rect.height;

    x = Math.max(0.01, Math.min(0.99, x));
    y = Math.max(0.01, Math.min(0.99, y));

    appState.liveDraft.selectedLocation = { x, y };
    appState.liveDraft.step = 2;

    saveAppState();
    renderLiveMatchView();
  }

  function handleCourtKeyDown(e) {
    const step = 0.04;
    let handled = false;

    if (e.key === 'ArrowUp') {
      courtKeyboardReticle.y = Math.max(0.02, courtKeyboardReticle.y - step);
      handled = true;
    } else if (e.key === 'ArrowDown') {
      courtKeyboardReticle.y = Math.min(0.98, courtKeyboardReticle.y + step);
      handled = true;
    } else if (e.key === 'ArrowLeft') {
      courtKeyboardReticle.x = Math.max(0.02, courtKeyboardReticle.x - step);
      handled = true;
    } else if (e.key === 'ArrowRight') {
      courtKeyboardReticle.x = Math.min(0.98, courtKeyboardReticle.x + step);
      handled = true;
    } else if (e.key === 'Enter' || e.key === ' ') {
      appState.liveDraft.selectedLocation = { x: courtKeyboardReticle.x, y: courtKeyboardReticle.y };
      appState.liveDraft.step = 2;
      saveAppState();
      renderLiveMatchView();
      e.preventDefault();
      return;
    }

    if (handled) {
      const reticle = document.getElementById('courtReticle');
      reticle.style.left = `${courtKeyboardReticle.x * 100}%`;
      reticle.style.top = `${courtKeyboardReticle.y * 100}%`;
      reticle.classList.add('visible');
      e.preventDefault();
    }
  }

  // --- HEATMAP ENGINE ---
  function renderCourtHeatmap(canvas, receptions) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    if (!receptions || receptions.length === 0) return;

    const gridSize = 9;
    const cellW = width / gridSize;
    const cellH = height / gridSize;
    const grid = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));

    let maxCount = 0;
    receptions.forEach(r => {
      const gx = Math.min(gridSize - 1, Math.max(0, Math.floor(r.x * gridSize)));
      const gy = Math.min(gridSize - 1, Math.max(0, Math.floor(r.y * gridSize)));
      grid[gy][gx]++;
      if (grid[gy][gx] > maxCount) maxCount = grid[gy][gx];
    });

    for (let gy = 0; gy < gridSize; gy++) {
      for (let gx = 0; gx < gridSize; gx++) {
        const count = grid[gy][gx];
        if (count === 0) continue;

        const effectiveMax = Math.max(4, maxCount);
        const intensity = effectiveMax > 1 ? (count - 1) / (effectiveMax - 1) : 0.5;

        ctx.fillStyle = getMutedHeatColor(intensity);
        ctx.fillRect(gx * cellW, gy * cellH, cellW, cellH);
      }
    }
  }

  function getMutedHeatColor(intensity) {
    const t = Math.max(0, Math.min(1, intensity));
    const stops = [
      { pos: 0.0, r: 64,  g: 103, b: 151, a: 0.28 },
      { pos: 0.33, r: 72, g: 127, b: 130, a: 0.45 },
      { pos: 0.66, r: 176, g: 150, b: 89, a: 0.62 },
      { pos: 1.0, r: 181, g: 86,  b: 77,  a: 0.80 }
    ];

    let lower = stops[0];
    let upper = stops[stops.length - 1];

    for (let i = 0; i < stops.length - 1; i++) {
      if (t >= stops[i].pos && t <= stops[i + 1].pos) {
        lower = stops[i];
        upper = stops[i + 1];
        break;
      }
    }

    const range = upper.pos - lower.pos;
    const localT = range === 0 ? 0 : (t - lower.pos) / range;

    const r = Math.round(lower.r + (upper.r - lower.r) * localT);
    const g = Math.round(lower.g + (upper.g - lower.g) * localT);
    const b = Math.round(lower.b + (upper.b - lower.b) * localT);
    const a = (lower.a + (upper.a - lower.a) * localT).toFixed(2);

    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  // --- STEP 2: RECEIVER INPUT ---
  function renderReceiverStep(match) {
    const grid = document.getElementById('receiversGrid');
    grid.innerHTML = '';

    const sortedRoster = [...match.roster].sort((a, b) => a.number - b.number);

    sortedRoster.forEach(player => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'receiver-btn';
      btn.innerHTML = `
        <span class="receiver-jersey">#${player.number}</span>
        <span class="receiver-name">${escapeHtml(player.name)}</span>
      `;

      btn.addEventListener('click', () => {
        appState.liveDraft.selectedPlayerId = player.id;
        appState.liveDraft.step = 3;
        saveAppState();
        renderLiveMatchView();
      });

      grid.appendChild(btn);
    });
  }

  // --- STEP 3: GRADE INPUT ---
  function renderGradeStep(match) {
    const player = match.roster.find(p => p.id === appState.liveDraft.selectedPlayerId);
    if (!player) return;

    document.getElementById('selectedPlayerJersey').textContent = `#${player.number}`;
    document.getElementById('selectedPlayerName').textContent = player.name;

    const locPreview = document.getElementById('selectedLocationPreview');
    if (appState.liveDraft.selectedLocation) {
      const loc = appState.liveDraft.selectedLocation;
      const zone = getZoneName(loc.x, loc.y);
      locPreview.textContent = `Posisjon: ${zone} (x: ${loc.x.toFixed(2)}, y: ${loc.y.toFixed(2)})`;
    } else {
      locPreview.textContent = 'Posisjon registrert';
    }
  }

  function getZoneName(x, y) {
    const isFront = y <= 0.3333;
    const isLeft = x <= 0.3333;
    const isCenter = x > 0.3333 && x <= 0.6666;

    if (isFront) {
      if (isLeft) return 'Sone 4 (Venstre foran)';
      if (isCenter) return 'Sone 3 (Midt foran)';
      return 'Sone 2 (Høyre foran)';
    } else {
      if (isLeft) return 'Sone 5 (Venstre bak)';
      if (isCenter) return 'Sone 6 (Midt bak)';
      return 'Sone 1 (Høyre bak)';
    }
  }

  function handleGradeClick(grade) {
    const match = getActiveMatch();
    if (!match) return;

    const loc = appState.liveDraft.selectedLocation || { x: 0.5, y: 0.5 };
    const player = match.roster.find(p => p.id === appState.liveDraft.selectedPlayerId) || match.roster[0];
    if (!player) return;

    if (appState.liveDraft.isEditing && appState.liveDraft.editReceptionId) {
      const rec = match.receptions.find(r => r.id === appState.liveDraft.editReceptionId);
      if (rec) {
        rec.x = loc.x;
        rec.y = loc.y;
        rec.playerId = player.id;
        rec.playerNumber = player.number;
        rec.playerName = player.name;
        rec.grade = grade;
        rec.timestamp = new Date().toISOString();
        showToast(`Oppdatert: #${player.number} ${player.name} · Karakter ${grade}`);
      }
    } else {
      const currentSet = match.currentSet;
      const recsInCurrentSet = match.receptions.filter(r => r.set === currentSet).length;
      const recNumber = recsInCurrentSet + 1;

      const newReception = {
        id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        set: currentSet,
        receptionNumber: recNumber,
        playerId: player.id,
        playerNumber: player.number,
        playerName: player.name,
        x: loc.x,
        y: loc.y,
        grade: grade,
        timestamp: new Date().toISOString()
      };

      match.receptions.push(newReception);
      showToast(`Lagret: #${player.number} ${player.name} · Karakter ${grade}`);
    }

    appState.liveDraft = {
      step: 1,
      selectedLocation: null,
      selectedPlayerId: null,
      isEditing: false,
      editReceptionId: null
    };

    saveMatches();
    saveAppState();
    renderLiveMatchView();
  }

  // --- EDIT LAST RECEPTION ---
  function renderEditLastReceptionControl(match) {
    const btn = document.getElementById('btnEditLastReception');
    const details = document.getElementById('lastReceptionDetails');

    if (!match.receptions || match.receptions.length === 0) {
      btn.disabled = true;
      details.textContent = 'Ingen mottak ennå';
      return;
    }

    btn.disabled = false;
    const lastRec = match.receptions[match.receptions.length - 1];
    details.textContent = `Sett ${lastRec.set} · #${lastRec.playerNumber} ${lastRec.playerName} — Karakter ${lastRec.grade}`;
  }

  function handleStartEditLastReception() {
    const match = getActiveMatch();
    if (!match || !match.receptions || match.receptions.length === 0) return;

    const lastRec = match.receptions[match.receptions.length - 1];
    appState.liveDraft = {
      step: 3,
      selectedLocation: { x: lastRec.x, y: lastRec.y },
      selectedPlayerId: lastRec.playerId,
      isEditing: true,
      editReceptionId: lastRec.id
    };

    saveAppState();
    renderLiveMatchView();
  }

  function handleCancelEdit() {
    appState.liveDraft = {
      step: 1,
      selectedLocation: null,
      selectedPlayerId: null,
      isEditing: false,
      editReceptionId: null
    };
    saveAppState();
    renderLiveMatchView();
  }

  // --- LIVE STATISTICS & LEADERBOARD ---
  function renderLiveStatsAndLeaderboard(match) {
    const scopeSelect = document.getElementById('selectScopeLive');
    updateScopeSelectOptions(scopeSelect, match, appState.statsScopeLive);

    const filteredRecs = getFilteredReceptions(match, appState.statsScopeLive);

    const recCountDisplay = document.getElementById('teamRecCountDisplay');
    recCountDisplay.textContent = `${filteredRecs.length} ${filteredRecs.length === 1 ? 'mottak' : 'mottak'}`;

    const avgEl = document.getElementById('teamAvgDisplay');
    const badgeEl = document.getElementById('teamLevelBadge');

    if (filteredRecs.length === 0) {
      avgEl.textContent = '—';
      badgeEl.className = 'level-badge level-none';
      badgeEl.textContent = 'Ingen data';
    } else {
      const sum = filteredRecs.reduce((acc, r) => acc + r.grade, 0);
      const avg = sum / filteredRecs.length;
      avgEl.textContent = avg.toFixed(2);
      const level = getLevelInfo(avg);
      badgeEl.className = `level-badge ${level.className}`;
      badgeEl.textContent = `${level.icon} ${level.label}`;
    }

    renderLeaderboardList(document.getElementById('leaderboardListLive'), match, filteredRecs);
    renderSetBreakdownTable(document.getElementById('setBreakdownTbodyLive'), match);
  }

  function updateScopeSelectOptions(selectEl, match, currentVal) {
    selectEl.innerHTML = '<option value="all">Hele kampen (Alle sett)</option>';
    const maxSet = match.sets && match.sets.length > 0 
      ? Math.max(...match.sets.map(s => s.setNumber), match.currentSet)
      : match.currentSet;

    for (let s = 1; s <= maxSet; s++) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `Sett ${s}`;
      if (String(s) === String(currentVal)) opt.selected = true;
      selectEl.appendChild(opt);
    }

    if (currentVal === 'all') selectEl.value = 'all';
  }

  function getFilteredReceptions(match, scopeVal) {
    if (!match.receptions) return [];
    if (scopeVal === 'all') return match.receptions;
    const setNum = parseInt(scopeVal, 10);
    return match.receptions.filter(r => r.set === setNum);
  }

  function getLevelInfo(avg) {
    if (avg >= 2.40) return { label: 'Elite', icon: '✦', className: 'level-elite' };
    if (avg >= 2.20) return { label: 'Utmerket', icon: '★', className: 'level-excellent' };
    if (avg >= 2.00) return { label: 'Bra', icon: '◆', className: 'level-good' };
    if (avg >= 1.80) return { label: 'Middels', icon: '●', className: 'level-average' };
    return { label: 'Under snitt', icon: '▽', className: 'level-below' };
  }

  function renderLeaderboardList(containerEl, match, filteredRecs) {
    containerEl.innerHTML = '';

    if (!filteredRecs || filteredRecs.length === 0) {
      containerEl.innerHTML = '<div style="color:#94a3b8; font-size:0.82rem; padding:6px 0; text-align:center;">Ingen mottak i dette utvalget.</div>';
      return;
    }

    const playerStatsMap = new Map();
    match.roster.forEach(p => {
      playerStatsMap.set(p.id, {
        id: p.id,
        number: p.number,
        name: p.name,
        count: 0,
        sumGrades: 0
      });
    });

    filteredRecs.forEach(r => {
      let stat = playerStatsMap.get(r.playerId);
      if (!stat) {
        stat = { id: r.playerId, number: r.playerNumber, name: r.playerName, count: 0, sumGrades: 0 };
        playerStatsMap.set(r.playerId, stat);
      }
      stat.count++;
      stat.sumGrades += r.grade;
    });

    const leaderboard = Array.from(playerStatsMap.values())
      .filter(p => p.count > 0)
      .map(p => {
        const avg = p.count > 0 ? p.sumGrades / p.count : 0;
        return Object.assign({}, p, { avg });
      });

    leaderboard.sort((a, b) => b.avg - a.avg || b.count - a.count);

    leaderboard.forEach(p => {
      const level = getLevelInfo(p.avg);
      const row = document.createElement('div');
      row.className = 'lb-row';
      row.innerHTML = `
        <div class="lb-player">
          <span class="lb-num">#${p.number}</span>
          <span class="lb-name">${escapeHtml(p.name)}</span>
        </div>
        <div class="lb-stats">
          <span class="lb-count">${p.count} mottak</span>
          <span class="lb-avg" style="color:var(--k-accent);">${p.avg.toFixed(2)}</span>
          <span class="level-badge ${level.className}">${level.icon}</span>
        </div>
      `;
      containerEl.appendChild(row);
    });
  }

  function renderSetBreakdownTable(tbodyEl, match) {
    tbodyEl.innerHTML = '';

    const maxSet = match.sets && match.sets.length > 0 
      ? Math.max(...match.sets.map(s => s.setNumber), match.currentSet)
      : match.currentSet;

    for (let s = 1; s <= maxSet; s++) {
      const setRecs = match.receptions ? match.receptions.filter(r => r.set === s) : [];
      const setObj = match.sets ? match.sets.find(item => item.setNumber === s) : null;
      const isCompleted = setObj ? setObj.status === 'completed' : (s < match.currentSet);

      let avgDisplay = '—';
      if (setRecs.length > 0) {
        const sum = setRecs.reduce((acc, r) => acc + r.grade, 0);
        const avg = sum / setRecs.length;
        const level = getLevelInfo(avg);
        avgDisplay = `${avg.toFixed(2)} <span class="level-badge ${level.className}" style="font-size:0.65rem; padding:1px 4px;">${level.icon}</span>`;
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight:700;">Sett ${s}</td>
        <td>${setRecs.length}</td>
        <td>${avgDisplay}</td>
        <td><span style="font-size:0.75rem; color:${isCompleted ? '#86efac' : '#fde047'}; font-weight:700;">${isCompleted ? 'Fullført' : 'Pågår'}</span></td>
      `;
      tbodyEl.appendChild(tr);
    }
  }

  // --- SET DONE & FINISH MATCH ---
  function handleSetDone() {
    const match = getActiveMatch();
    if (!match) return;

    showConfirmModal(
      `Fullføre Sett ${match.currentSet}?`,
      `Dette markerer Sett ${match.currentSet} som fullført og går videre til Sett ${match.currentSet + 1}.`,
      'Fullfør sett',
      () => {
        let currentSetObj = match.sets.find(s => s.setNumber === match.currentSet);
        if (currentSetObj) {
          currentSetObj.status = 'completed';
        } else {
          match.sets.push({ setNumber: match.currentSet, status: 'completed' });
        }

        match.currentSet = match.currentSet + 1;
        match.sets.push({ setNumber: match.currentSet, status: 'in_progress' });

        appState.liveDraft = {
          step: 1,
          selectedLocation: null,
          selectedPlayerId: null,
          isEditing: false,
          editReceptionId: null
        };
        appState.statsScopeLive = 'all';

        saveMatches();
        saveAppState();
        renderLiveMatchView();
        showToast(`Sett ${match.currentSet} startet`);
      }
    );
  }

  function handleFinishMatch() {
    const match = getActiveMatch();
    if (!match) return;

    showConfirmModal(
      'Avslutte kampen?',
      'Er du sikker på at du vil avslutte kampen og se full oppsummering?',
      'Avslutt kamp',
      () => {
        const recsInCurrentSet = match.receptions.filter(r => r.set === match.currentSet);
        if (recsInCurrentSet.length === 0 && match.currentSet > 1) {
          match.sets = match.sets.filter(s => s.setNumber !== match.currentSet);
          match.currentSet = match.currentSet - 1;
        }

        const finalSet = match.sets.find(s => s.setNumber === match.currentSet);
        if (finalSet) {
          finalSet.status = 'completed';
        }

        match.status = 'completed';
        match.completedAt = new Date().toISOString();

        appState.liveDraft = {
          step: 1,
          selectedLocation: null,
          selectedPlayerId: null,
          isEditing: false,
          editReceptionId: null
        };

        saveMatches();
        navigateTo('summary');
        showToast('Kamp fullført!');
      },
      true
    );
  }

  // ==========================================
  // 4. SUMMARY VIEW
  // ==========================================
  function renderSummaryView() {
    const match = getActiveMatch();
    if (!match) return;

    document.getElementById('summaryMatchupTitle').textContent = `${match.teamName} vs ${match.opponent}`;
    const d = new Date(match.createdAt);
    const dateFormatted = d.toLocaleDateString('no-NO', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    const completedSetsCount = match.sets ? match.sets.filter(s => s.status === 'completed').length : 1;
    document.getElementById('summaryMetaLine').textContent = `${dateFormatted} · ${completedSetsCount} ${completedSetsCount === 1 ? 'sett' : 'sett'} spilt`;

    const totalRecs = match.receptions ? match.receptions.length : 0;
    document.getElementById('summaryTotalRecs').textContent = totalRecs;

    const matchAvgEl = document.getElementById('summaryMatchAvg');
    const matchLevelEl = document.getElementById('summaryMatchLevel');
    if (totalRecs === 0) {
      matchAvgEl.textContent = '—';
      matchLevelEl.textContent = 'Ingen mottak';
    } else {
      const sum = match.receptions.reduce((acc, r) => acc + r.grade, 0);
      const avg = sum / totalRecs;
      matchAvgEl.textContent = avg.toFixed(2);
      const level = getLevelInfo(avg);
      matchLevelEl.textContent = `${level.icon} ${level.label}`;
    }

    const summaryEditLastBtn = document.getElementById('btnSummaryEditLast');
    const summaryLastRecDetails = document.getElementById('summaryLastRecDetails');
    if (!match.receptions || match.receptions.length === 0) {
      summaryEditLastBtn.disabled = true;
      summaryLastRecDetails.textContent = 'Ingen';
    } else {
      summaryEditLastBtn.disabled = false;
      const lastRec = match.receptions[match.receptions.length - 1];
      summaryLastRecDetails.textContent = `Sett ${lastRec.set} · #${lastRec.playerNumber} ${lastRec.playerName} — Karakter ${lastRec.grade}`;
    }

    const scopeSelect = document.getElementById('selectScopeSummary');
    updateScopeSelectOptions(scopeSelect, match, appState.statsScopeSummary);

    const filteredRecs = getFilteredReceptions(match, appState.statsScopeSummary);

    const canvas = document.getElementById('summaryCourtCanvas');
    renderCourtHeatmap(canvas, filteredRecs);

    renderLeaderboardList(document.getElementById('leaderboardListSummary'), match, filteredRecs);
    renderSetBreakdownTable(document.getElementById('setBreakdownTbodySummary'), match);
  }

  // --- POST-MATCH EDIT MODAL ---
  let modalEditTargetReception = null;
  let modalSelectedGrade = 3;

  function openSummaryEditLastModal() {
    const match = getActiveMatch();
    if (!match || !match.receptions || match.receptions.length === 0) return;

    modalEditTargetReception = match.receptions[match.receptions.length - 1];
    modalSelectedGrade = modalEditTargetReception.grade;

    const receiverSelect = document.getElementById('editModalReceiverSelect');
    receiverSelect.innerHTML = '';
    match.roster.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `#${p.number} ${p.name}`;
      if (p.id === modalEditTargetReception.playerId) opt.selected = true;
      receiverSelect.appendChild(opt);
    });

    updateModalGradeButtons();
    const modal = document.getElementById('editRecModal');
    modal.style.display = 'flex';
  }

  function updateModalGradeButtons() {
    document.querySelectorAll('.modal-grade-btn').forEach(btn => {
      const g = parseInt(btn.getAttribute('data-modal-grade'), 10);
      if (g === modalSelectedGrade) {
        btn.classList.add('btn-primary');
        btn.classList.remove('btn-secondary');
      } else {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-secondary');
      }
    });
    const labelEl = document.getElementById('modalSelectedGradeLabel');
    if (labelEl) labelEl.textContent = `Karakter: ${modalSelectedGrade}`;
  }

  function handleSaveSummaryEditModal() {
    const match = getActiveMatch();
    if (!match || !modalEditTargetReception) return;

    const receiverSelect = document.getElementById('editModalReceiverSelect');
    const selectedPlayerId = receiverSelect.value;
    const player = match.roster.find(p => p.id === selectedPlayerId);

    if (player) {
      modalEditTargetReception.playerId = player.id;
      modalEditTargetReception.playerNumber = player.number;
      modalEditTargetReception.playerName = player.name;
    }
    modalEditTargetReception.grade = modalSelectedGrade;
    modalEditTargetReception.timestamp = new Date().toISOString();

    saveMatches();
    const modal = document.getElementById('editRecModal');
    modal.style.display = 'none';
    renderSummaryView();
    showToast('Forrige mottak oppdatert');
  }

  // --- CSV EXPORT ---
  function exportMatchCsv(match) {
    if (!match) return;

    const headers = [
      'Lag',
      'Motstander',
      'Sett',
      'MottakNr',
      'DraktNr',
      'Spillernavn',
      'Karakter',
      'Bane_X',
      'Bane_Y',
      'Tidspunkt'
    ];

    function escapeCsvCell(val) {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }

    const rows = [headers.map(escapeCsvCell).join(',')];

    const receptions = match.receptions || [];
    receptions.forEach(r => {
      const row = [
        match.teamName,
        match.opponent,
        r.set,
        r.receptionNumber,
        r.playerNumber,
        r.playerName,
        r.grade,
        r.x.toFixed(4),
        r.y.toFixed(4),
        r.timestamp
      ];
      rows.push(row.map(escapeCsvCell).join(','));
    });

    const csvContent = '\uFEFF' + rows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const safeTeam = match.teamName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeOpponent = match.opponent.replace(/[^a-zA-Z0-9_-]/g, '_');
    const dateStr = new Date(match.createdAt).toISOString().slice(0, 10);
    const filename = `servemottak_${safeTeam}_vs_${safeOpponent}_${dateStr}.csv`;

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('CSV eksportert');
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- CONFIRM MODAL ---
  let modalConfirmCallback = null;
  function showConfirmModal(title, body, confirmBtnText, onConfirm, isDanger = false) {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalBody').textContent = body;
    const confirmBtn = document.getElementById('btnModalConfirm');
    confirmBtn.textContent = confirmBtnText;
    confirmBtn.className = `btn btn-sm ${isDanger ? 'btn-danger' : 'btn-primary'}`;
    modalConfirmCallback = onConfirm;
    document.getElementById('confirmModal').style.display = 'flex';
  }

  function hideConfirmModal() {
    modalConfirmCallback = null;
    document.getElementById('confirmModal').style.display = 'none';
  }

  // --- TOAST ---
  let toastTimer = null;
  function showToast(text) {
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toastText');
    toastText.textContent = text;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 1800);
  }

  // --- EVENT LISTENERS ---
  function bindEvents() {
    document.getElementById('btnStartMatch').addEventListener('click', handleStartMatch);
    document.getElementById('btnGoToTeams').addEventListener('click', () => navigateTo('teams'));

    document.getElementById('btnTeamsBackToHome').addEventListener('click', () => navigateTo('home'));
    document.getElementById('btnSaveTeamName').addEventListener('click', handleSaveTeamName);
    document.getElementById('btnAddPlayer').addEventListener('click', handleAddPlayer);
    document.getElementById('btnDeleteTeam').addEventListener('click', handleDeleteCurrentTeam);
    document.getElementById('btnCreateNewTeam').addEventListener('click', handleCreateNewTeam);

    document.getElementById('btnPauseMatch').addEventListener('click', () => navigateTo('home'));

    const courtInteractive = document.getElementById('courtInteractive');
    courtInteractive.addEventListener('click', handleCourtTouchOrClick);
    courtInteractive.addEventListener('keydown', handleCourtKeyDown);

    document.getElementById('btnBackToLocation').addEventListener('click', () => {
      appState.liveDraft.step = 1;
      saveAppState();
      renderLiveMatchView();
    });

    document.getElementById('btnBackToReceiver').addEventListener('click', () => {
      appState.liveDraft.step = 2;
      saveAppState();
      renderLiveMatchView();
    });

    document.querySelectorAll('.grade-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const grade = parseInt(btn.getAttribute('data-grade'), 10);
        handleGradeClick(grade);
      });
    });

    document.getElementById('btnToggleGuide').addEventListener('click', () => {
      const guideContent = document.getElementById('guideContent');
      const icon = document.getElementById('guideToggleIcon');
      const isOpen = guideContent.classList.contains('open');
      if (isOpen) {
        guideContent.classList.remove('open');
        icon.textContent = '+';
      } else {
        guideContent.classList.add('open');
        icon.textContent = '−';
      }
    });

    document.getElementById('btnEditLastReception').addEventListener('click', handleStartEditLastReception);
    document.getElementById('btnCancelEdit').addEventListener('click', handleCancelEdit);

    document.getElementById('selectScopeLive').addEventListener('change', (e) => {
      appState.statsScopeLive = e.target.value;
      saveAppState();
      renderLiveStatsAndLeaderboard(getActiveMatch());
      renderCourtStep(getActiveMatch());
    });

    document.getElementById('btnSetDone').addEventListener('click', handleSetDone);
    document.getElementById('btnFinishMatch').addEventListener('click', handleFinishMatch);

    document.getElementById('btnExportCsvLive').addEventListener('click', () => {
      exportMatchCsv(getActiveMatch());
    });

    document.getElementById('btnSummaryBackToHome').addEventListener('click', () => navigateTo('home'));
    document.getElementById('btnSummaryEditLast').addEventListener('click', openSummaryEditLastModal);

    document.getElementById('selectScopeSummary').addEventListener('change', (e) => {
      appState.statsScopeSummary = e.target.value;
      saveAppState();
      renderSummaryView();
    });

    document.getElementById('btnExportCsvSummary').addEventListener('click', () => {
      exportMatchCsv(getActiveMatch());
    });

    document.querySelectorAll('.modal-grade-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modalSelectedGrade = parseInt(btn.getAttribute('data-modal-grade'), 10);
        updateModalGradeButtons();
      });
    });
    document.getElementById('btnModalEditCancel').addEventListener('click', () => {
      document.getElementById('editRecModal').style.display = 'none';
    });
    document.getElementById('btnModalEditSave').addEventListener('click', handleSaveSummaryEditModal);

    document.getElementById('btnModalCancel').addEventListener('click', hideConfirmModal);
    document.getElementById('btnModalConfirm').addEventListener('click', () => {
      if (modalConfirmCallback) modalConfirmCallback();
      hideConfirmModal();
    });
  }

  // --- BOOTSTRAP ---
  document.addEventListener('DOMContentLoaded', () => {
    initData();
    bindEvents();
    renderCurrentView();
  });
})();
