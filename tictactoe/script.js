(function () {
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const winLineOverlay = document.getElementById('winLineOverlay');
  const themeToggle = document.getElementById('themeToggle');
  const soundToggle = document.getElementById('soundToggle');
  const restartBtn = document.getElementById('restartBtn');
  const resetBtn = document.getElementById('resetBtn');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const scoreXVal = document.getElementById('scoreXVal');
  const scoreOVal = document.getElementById('scoreOVal');
  const scoreDrawVal = document.getElementById('scoreDrawVal');

  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  const LINE_COORDS = {
    '0,1,2':  [20,50, 280,50],
    '3,4,5':  [20,150,280,150],
    '6,7,8':  [20,250,280,250],
    '0,3,6':  [50,20, 50,280],
    '1,4,7':  [150,20,150,280],
    '2,5,8':  [250,20,250,280],
    '0,4,8':  [25,25, 275,275],
    '2,4,6':  [275,25,25,275]
  };

  let board = Array(9).fill(null);
  let current = 'X';
  let active = true;
  let soundOn = true;
  let scores = { X: 0, O: 0, draw: 0 };
  let audioCtx = null;

  function buildBoard() {
    boardEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('button');
      cell.className = 'cell';
      cell.type = 'button';
      cell.dataset.index = i;
      cell.setAttribute('aria-label', 'Cell ' + (i + 1));
      cell.addEventListener('click', () => handleMove(i));
      boardEl.appendChild(cell);
    }
  }

  function handleMove(index) {
    if (!active || board[index]) return;
    board[index] = current;
    renderMark(index, current);
    playMove(current);

    const result = checkWinner();
    if (result) {
      active = false;
      scores[result.winner]++;
      updateScores();
      drawWinLine(result.line);
      highlightWinCells(result.line);
      statusEl.textContent = 'Player ' + result.winner + ' wins!';
      statusEl.classList.add('win');
      playWin();
      launchConfetti(result.winner);
      return;
    }

    if (board.every(c => c)) {
      active = false;
      scores.draw++;
      updateScores();
      statusEl.textContent = "It's a draw!";
      playDraw();
      return;
    }

    current = current === 'X' ? 'O' : 'X';
    updateTurnUI();
  }

  function renderMark(index, player) {
    const cell = boardEl.children[index];
    cell.disabled = true;
    if (player === 'X') {
      cell.innerHTML =
        '<svg class="mark-x" viewBox="0 0 100 100">' +
        '<path d="M22,22 L78,78" pathLength="1"/>' +
        '<path d="M78,22 L22,78" pathLength="1" style="animation-delay:0.1s"/>' +
        '</svg>';
    } else {
      cell.innerHTML =
        '<svg class="mark-o" viewBox="0 0 100 100">' +
        '<circle cx="50" cy="50" r="30" pathLength="1"/>' +
        '</svg>';
    }
  }

  function checkWinner() {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[b] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return null;
  }

  function drawWinLine(line) {
    const key = line.join(',');
    const coords = LINE_COORDS[key];
    if (!coords) return;
    const [x1, y1, x2, y2] = coords;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M' + x1 + ',' + y1 + ' L' + x2 + ',' + y2);
    path.setAttribute('pathLength', '1');
    path.classList.add('draw');
    winLineOverlay.appendChild(path);
  }

  function highlightWinCells(line) {
    line.forEach(i => boardEl.children[i].classList.add('win-cell'));
  }

  function updateTurnUI() {
    statusEl.classList.remove('win');
    statusEl.textContent = "Player " + current + "'s turn";
    scoreXEl.classList.toggle('active', current === 'X');
    scoreOEl.classList.toggle('active', current === 'O');
  }

  function updateScores() {
    scoreXVal.textContent = scores.X;
    scoreOVal.textContent = scores.O;
    scoreDrawVal.textContent = scores.draw;
  }

  function newRound() {
    board = Array(9).fill(null);
    current = 'X';
    active = true;
    winLineOverlay.innerHTML = '';
    buildBoard();
    updateTurnUI();
  }

  function resetMatch() {
    scores = { X: 0, O: 0, draw: 0 };
    updateScores();
    newRound();
  }

  restartBtn.addEventListener('click', newRound);
  resetBtn.addEventListener('click', resetMatch);

  /* ---------- Theme ---------- */
  themeToggle.addEventListener('click', () => {
    const root = document.documentElement;
    const isDark = root.getAttribute('data-theme') === 'dark';
    root.setAttribute('data-theme', isDark ? 'light' : 'dark');
    const icon = themeToggle.querySelector('.spin');
    icon.style.transform = 'rotate(180deg)';
    setTimeout(() => { icon.textContent = isDark ? '🌙' : '☀️'; icon.style.transform = 'rotate(0deg)'; }, 180);
  });

  /* ---------- Sound ---------- */
  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    soundToggle.querySelector('.spin').textContent = soundOn ? '🔊' : '🔇';
  });

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function beep(freq, duration, delay, type) {
    if (!soundOn) return;
    ensureAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    const t = audioCtx.currentTime + (delay || 0);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playMove(player) {
    beep(player === 'X' ? 520 : 410, 0.09, 0, 'triangle');
  }
  function playWin() {
    beep(523.25, 0.12, 0, 'sine');
    beep(659.25, 0.12, 0.1, 'sine');
    beep(783.99, 0.22, 0.2, 'sine');
  }
  function playDraw() {
    beep(300, 0.15, 0, 'sawtooth');
    beep(240, 0.2, 0.12, 'sawtooth');
  }

  /* ---------- Confetti ---------- */
  function launchConfetti(winner) {
    const colors = winner === 'X'
      ? ['#F5F3E8', '#7FD8BE', '#F2A65A']
      : ['#F2A65A', '#7FD8BE', '#F5F3E8'];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const count = 26;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      const size = 6 + Math.random() * 6;
      piece.style.width = size + 'px';
      piece.style.height = (size * 0.4) + 'px';
      piece.style.left = Math.random() * 100 + 'vw';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.setProperty('--spin', (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360) + 'deg');
      const duration = 2.2 + Math.random() * 1.6;
      piece.style.animationDuration = duration + 's';
      piece.style.animationDelay = (Math.random() * 0.4) + 's';
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), (duration + 0.5) * 1000);
    }
  }

  /* ---------- Init ---------- */
  buildBoard();
  updateScores();
  updateTurnUI();
})();
