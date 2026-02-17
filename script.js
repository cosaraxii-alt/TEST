const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = {
  I: '#22d3ee',
  O: '#facc15',
  T: '#a855f7',
  S: '#4ade80',
  Z: '#ef4444',
  J: '#3b82f6',
  L: '#fb923c'
};

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  O: [
    [1, 1],
    [1, 1]
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ]
};

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const linesEl = document.getElementById('lines');
const restartBtn = document.getElementById('restart');

let board;
let current;
let score;
let lines;
let level;
let dropInterval;
let dropCounter;
let lastTime;
let gameOver;

function createMatrix(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function randomType() {
  const types = Object.keys(SHAPES);
  return types[Math.floor(Math.random() * types.length)];
}

function createPiece(type = randomType()) {
  return {
    type,
    matrix: SHAPES[type].map((row) => [...row]),
    x: Math.floor((COLS - SHAPES[type][0].length) / 2),
    y: 0
  };
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function draw() {
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  board.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell) {
        drawCell(x, y, COLORS[cell]);
      }
    });
  });

  current.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        drawCell(current.x + x, current.y + y, COLORS[current.type]);
      }
    });
  });

  if (gameOver) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(0, canvas.height / 2 - 44, canvas.width, 88);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = '18px Segoe UI';
    ctx.fillText('다시 시작 버튼을 누르세요', canvas.width / 2, canvas.height / 2 + 24);
  }
}

function collide(piece) {
  return piece.matrix.some((row, y) =>
    row.some((value, x) => {
      if (!value) return false;
      const newX = piece.x + x;
      const newY = piece.y + y;
      return newX < 0 || newX >= COLS || newY >= ROWS || (newY >= 0 && board[newY][newX]);
    })
  );
}

function merge(piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value && piece.y + y >= 0) {
        board[piece.y + y][piece.x + x] = piece.type;
      }
    });
  });
}

function rotate(matrix) {
  return matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
}

function playerRotate() {
  const rotated = rotate(current.matrix);
  const originalX = current.x;
  let offset = 1;

  current.matrix = rotated;
  while (collide(current)) {
    current.x += offset;
    offset = -(offset + (offset > 0 ? 1 : -1));
    if (Math.abs(offset) > current.matrix[0].length) {
      current.matrix = rotate(rotate(rotate(current.matrix)));
      current.x = originalX;
      return;
    }
  }
}

function clearLines() {
  let cleared = 0;

  outer: for (let y = ROWS - 1; y >= 0; y -= 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (!board[y][x]) {
        continue outer;
      }
    }
    board.splice(y, 1);
    board.unshift(Array(COLS).fill(0));
    cleared += 1;
    y += 1;
  }

  if (cleared > 0) {
    const points = [0, 100, 300, 500, 800];
    score += points[cleared] * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 900 - (level - 1) * 70);
    updateStats();
  }
}

function spawnPiece() {
  current = createPiece();
  if (collide(current)) {
    gameOver = true;
  }
}

function playerDrop() {
  if (gameOver) return;
  current.y += 1;
  if (collide(current)) {
    current.y -= 1;
    merge(current);
    clearLines();
    spawnPiece();
  }
  dropCounter = 0;
}

function hardDrop() {
  if (gameOver) return;
  while (!collide(current)) {
    current.y += 1;
  }
  current.y -= 1;
  merge(current);
  clearLines();
  spawnPiece();
  dropCounter = 0;
}

function move(dir) {
  if (gameOver) return;
  current.x += dir;
  if (collide(current)) {
    current.x -= dir;
  }
}

function updateStats() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

function resetGame() {
  board = createMatrix(ROWS, COLS);
  score = 0;
  lines = 0;
  level = 1;
  dropInterval = 900;
  dropCounter = 0;
  lastTime = 0;
  gameOver = false;
  spawnPiece();
  updateStats();
  draw();
}

function update(time = 0) {
  const delta = time - lastTime;
  lastTime = time;

  if (!gameOver) {
    dropCounter += delta;
    if (dropCounter > dropInterval) {
      playerDrop();
    }
  }

  draw();
  requestAnimationFrame(update);
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') {
    move(-1);
  } else if (event.key === 'ArrowRight') {
    move(1);
  } else if (event.key === 'ArrowDown') {
    playerDrop();
  } else if (event.key === 'ArrowUp') {
    playerRotate();
  } else if (event.code === 'Space') {
    hardDrop();
  }
});

restartBtn.addEventListener('click', resetGame);

resetGame();
update();
