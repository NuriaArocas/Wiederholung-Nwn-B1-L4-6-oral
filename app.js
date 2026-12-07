(function () {
  var app = document.getElementById('app');
  var S = { sec: 120, phase: 'start', teams: null, turn: 0, run: false, fb: null };
  var timer = null;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function mk(name, words) {
    return {
      name: name,
      words: words,
      status: words.map(function () { return 'offen'; }),
      idx: 0,
      time: S.sec
    };
  }

  function nextOpen(status, from) {
    for (var k = 0; k < status.length; k++) {
      var i = (from + k) % status.length;
      if (status[i] === 'offen') return i;
    }
    return -1;
  }

  function done(team) {
    return team.time <= 0 || nextOpen(team.status, 0) === -1;
  }

  function score(team) {
    return team.status.filter(function (s) { return s === 'richtig'; }).length;
  }

  function wrong(team) {
    return team.status.filter(function (s) { return s === 'falsch'; }).length;
  }

  function setRun(value) {
    S.run = value;
    clearInterval(timer);
    timer = null;
    if (value) timer = setInterval(tick, 1000);
  }

  function tick() {
    var team = S.teams[S.turn];
    if (team.time > 0) team.time--;
    if (team.time <= 0) switchTurn('Zeit abgelaufen für Team ' + team.name + '!');
    render();
  }

  function switchTurn(message) {
    var other = 1 - S.turn;
    var teams = S.teams;
    if (done(teams[0]) && done(teams[1])) {
      S.phase = 'ende';
      setRun(false);
      return;
    }
    if (!done(teams[other])) {
      S.turn = other;
      setRun(false);
      S.fb = message + ' Jetzt ist Team ' + teams[other].name + ' dran.';
    } else {
      S.fb = message;
    }
  }

  function act(kind) {
    var team = S.teams[S.turn];
    var entry = team.words[team.idx];
    if (!entry || !S.run) return;

    var message = 'Weiter!';
    var keepTurn = false;
    if (kind === 'richtig') {
      team.status[team.idx] = 'richtig';
      keepTurn = true;
      message = 'Richtig! Team ' + team.name + ' spielt weiter.';
    } else if (kind === 'falsch') {
      team.status[team.idx] = 'falsch';
      message = 'Falsch! Richtig wäre: ' + entry.answer + '.';
    }

    team.idx = Math.max(0, nextOpen(team.status, team.idx + 1));
    if (keepTurn && !done(team)) S.fb = message;
    else switchTurn(message);
    render();
  }

  function rosco(team, tid) {
    var html = '<div class="rosco' + (S.turn === tid ? '' : ' off') + '" aria-label="Rosco de ' + team.name + '">';
    team.words.forEach(function (word, i) {
      var angle = i / 26 * 2 * Math.PI - Math.PI / 2;
      var status = team.status[i];
      html += '<div class="l ' + (tid ? 'r' : 'b') + ' ' + status +
        (S.turn === tid && i === team.idx ? ' cur' : '') +
        '" style="left:' + (50 + 42 * Math.cos(angle)) + '%;top:' + (50 + 42 * Math.sin(angle)) + '%">' +
        word.letter + '</div>';
    });
    return html + '<div class="mid"><span class="d ' + (tid ? 'rot' : 'blau') + '" style="font-size:24px;font-weight:700">' +
      team.name + '</span><span class="n num">' + score(team) + '</span><span class="small muted num">⏱ ' + team.time + ' s</span></div></div>';
  }

  function renderStart() {
    app.innerHTML = '<div class="center"><div class="card start">' +
      '<p class="kicker">Netzwerk neu B1 · Lektionen 4–6</p>' +
      '<h1>Wort<span class="hl">rad</span></h1>' +
      '<p class="muted">Team <b class="blau">Blau</b> gegen Team <b class="rot">Rot</b>. Antwortet laut auf Deutsch – die Lehrkraft entscheidet!</p>' +
      '<label for="zeit">Zeit pro Team: <span class="num" id="sv">' + S.sec + ' Sekunden</span></label>' +
      '<input id="zeit" type="range" min="30" max="300" step="10" value="' + S.sec + '">' +
      '<ul class="rules small muted">' +
      '<li>• Die Teams antworten mündlich, ohne Mikrofon oder Eingabefeld.</li>' +
      '<li>• Die Lehrkraft klickt auf „Richtig“, „Falsch“ oder „Weiter“.</li>' +
      '<li>• Richtige Antwort: Das Team spielt weiter.</li>' +
      '<li>• Falsche Antwort oder „Weiter“: Das andere Team ist dran.</li>' +
      '<li>• Die Uhr läuft nur für das Team, das gerade spielt.</li>' +
      '</ul><button class="btn hl full" id="go">Spiel starten</button></div></div>';

    document.getElementById('zeit').oninput = function (event) {
      S.sec = Number(event.target.value);
      document.getElementById('sv').textContent = S.sec + ' Sekunden';
    };
    document.getElementById('go').onclick = function () {
      S.teams = [mk('Blau', BLAU), mk('Rot', ROT)];
      S.turn = 0;
      S.phase = 'spiel';
      S.fb = null;
      setRun(false);
      render();
    };
  }

  function renderEnd() {
    setRun(false);
    var a = S.teams[0];
    var b = S.teams[1];
    var winner = score(a) !== score(b)
      ? (score(a) > score(b) ? a : b)
      : wrong(a) !== wrong(b)
        ? (wrong(a) < wrong(b) ? a : b)
        : null;

    app.innerHTML = '<div class="center"><h1 style="font-size:48px;margin:0">' +
      (winner ? 'Team ' + winner.name + ' gewinnt!' : 'Unentschieden!') + '</h1>' +
      '<div class="res">' + S.teams.map(function (team, i) {
        return '<div class="card"><p class="d ' + (i ? 'rot' : 'blau') + '" style="font-size:20px;font-weight:700;margin:0">' +
          team.name + '</p><p class="d" style="font-size:36px;font-weight:700;margin:0">' + score(team) +
          '</p><p class="small muted" style="margin:0">' + wrong(team) + ' falsch</p></div>';
      }).join('') + '</div>' +
      '<details class="card"><summary style="cursor:pointer;font-weight:700">Lösungen anzeigen</summary><div class="sol">' +
      S.teams.map(function (team) {
        return '<ul>' + team.words.map(function (word, i) {
          return '<li class="' + (team.status[i] === 'richtig' ? 'tok' : team.status[i] === 'falsch' ? 'tbad' : '') +
            '"><b>' + word.letter + '</b> – ' + esc(word.answer) + '</li>';
        }).join('') + '</ul>';
      }).join('') + '</div></details><button class="btn hl" id="neu">Neues Spiel</button></div>';

    document.getElementById('neu').onclick = function () {
      S.phase = 'start';
      S.fb = null;
      render();
    };
  }

  function renderGame() {
    var teams = S.teams;
    var current = teams[S.turn];
    var entry = current.words[current.idx];
    var teamClass = S.turn ? 'rot' : 'blau';

    app.innerHTML = '<div class="game"><header><h1>Wort<span class="hl">rad</span></h1>' +
      '<div class="score num"><span class="blau">Blau ' + score(teams[0]) + '</span> : <span class="rot">' + score(teams[1]) + ' Rot</span></div>' +
      '<button class="ghost" id="end">Spiel beenden</button></header>' +
      '<div class="grid"><div>' + rosco(teams[0], 0) + '</div><section class="card question-card">' +
      '<p class="d ' + teamClass + '" style="font-size:18px;font-weight:700;margin:0">Team ' + current.name + ' ist dran</p>' +
      (entry
        ? '<p class="small muted mode">' + (entry.mode === 'beginnt' ? 'Beginnt mit' : 'Enthält') + '</p>' +
          '<p class="letter">' + entry.letter + '</p><p class="def' + (S.run ? '' : ' blur') + '">' + esc(entry.definition) + '</p>'
        : '') +
      (!S.run
        ? '<button class="btn hl full" id="los">Los geht\'s, Team ' + current.name + '!</button>'
        : '<div class="oral-panel"><p class="d">Jetzt laut antworten!</p>' +
          '<p class="small muted">Die Lehrkraft hört zu und wertet die Antwort.</p></div>' +
          '<div class="two"><button class="btn ok" id="richtig">Richtig</button>' +
          '<button class="btn bad" id="falsch">Falsch</button></div>' +
          '<button class="btn hl full weiter" id="weiter">Weiter</button>' +
          '<button class="link small" id="pause">Pause</button>') +
      (S.fb ? '<p class="fb">' + esc(S.fb) + '</p>' : '') +
      '</section><div>' + rosco(teams[1], 1) + '</div></div></div>';

    document.getElementById('end').onclick = function () {
      S.phase = 'ende';
      render();
    };

    if (!S.run) {
      document.getElementById('los').onclick = function () {
        setRun(true);
        render();
      };
    } else {
      document.getElementById('richtig').onclick = function () { act('richtig'); };
      document.getElementById('falsch').onclick = function () { act('falsch'); };
      document.getElementById('weiter').onclick = function () { act('weiter'); };
      document.getElementById('pause').onclick = function () {
        setRun(false);
        render();
      };
    }
  }

  function render() {
    if (S.phase === 'start') renderStart();
    else if (S.phase === 'ende') renderEnd();
    else renderGame();
  }

  render();
})();
