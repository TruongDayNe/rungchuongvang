const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const ip = require('ip');

const SCREEN_PASSWORD = "123";
const BUZZ_WINDOW_MS = 30000; // 30 giây

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

let gameState = {
  locked: true,
  winner: null,
  buzzes: [],
  buzzWindowEnd: null, // timestamp khi cửa sổ 30s đóng
};

let buzzTimer = null; // Lưu setTimeout để có thể clear

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  socket.emit('state-update', gameState);

  socket.on('player:buzz', (playerName) => {
    // Từ chối nếu đang khóa hoặc đã hết cửa sổ
    if (gameState.locked) return;

    // Chặn buzz trùng ID
    if (gameState.buzzes.find(b => b.id === socket.id)) return;

    const buzzData = {
      id: socket.id,
      name: playerName,
      timestamp: Date.now()
    };

    gameState.buzzes.push(buzzData);

    // Nếu là người BẤM ĐẦU TIÊN → bắt đầu đếm ngược 30s
    if (gameState.buzzes.length === 1) {
      gameState.buzzWindowEnd = Date.now() + BUZZ_WINDOW_MS;

      // Sau 30s tự động khóa
      buzzTimer = setTimeout(() => {
        gameState.locked = true;
        gameState.buzzWindowEnd = null;
        io.emit('state-update', gameState);
        console.log('Cửa sổ 30s đã đóng, game bị khóa');
      }, BUZZ_WINDOW_MS);
    }

    io.emit('state-update', gameState);
  });

  // ✅ MỚI: BTC chọn người thắng từ danh sách buzz
  socket.on('admin:select-winner', (buzzId) => {
    const selected = gameState.buzzes.find(b => b.id === buzzId);
    if (!selected) return;

    // Hủy timer nếu còn
    if (buzzTimer) {
      clearTimeout(buzzTimer);
      buzzTimer = null;
    }

    gameState.winner = selected;
    gameState.locked = true;
    gameState.buzzWindowEnd = null;

    io.emit('state-update', gameState);
  });

  socket.on('latency:ping', (clientTimestamp) => {
    socket.emit('latency:pong', clientTimestamp);
  });

  socket.on('admin:reset', () => {
    if (buzzTimer) {
      clearTimeout(buzzTimer);
      buzzTimer = null;
    }
    gameState = { locked: true, winner: null, buzzes: [], buzzWindowEnd: null };
    io.emit('state-update', gameState);
  });

  socket.on('admin:toggle-lock', () => {
    gameState.locked = !gameState.locked;
    // Mở khóa → xóa winner + buzzes cũ để bắt đầu lượt mới
    if (!gameState.locked) {
      if (buzzTimer) { clearTimeout(buzzTimer); buzzTimer = null; }
      gameState.winner = null;
      gameState.buzzes = [];
      gameState.buzzWindowEnd = null;
    }
    io.emit('state-update', gameState);
  });

  socket.on('admin:set-slide', (url) => {
    io.to('screens').emit('slide-update', url);
  });

  socket.on('screen:auth', (password) => {
    if (password === SCREEN_PASSWORD) {
      socket.join('screens');
      socket.emit('screen:auth-success', true);
      socket.emit('state-update', gameState);
    } else {
      socket.emit('screen:auth-success', false);
    }
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server running at: http://${ip.address()}:${PORT}`);
});