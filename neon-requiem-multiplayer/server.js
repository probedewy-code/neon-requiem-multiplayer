const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, maxHttpBufferSize: 1e5 });
const rooms = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true }));

function validRoom(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{3,32}$/.test(value);
}

io.on('connection', (socket) => {
  socket.on('join-room', ({ room } = {}) => {
    if (!validRoom(room)) {
      socket.emit('room-error', { message: 'Invalid room code. Reload the invite link.' });
      return;
    }
    let state = rooms.get(room);
    if (!state) {
      state = { players: new Map(), hp: { 1: 100, 2: 100 }, lastHit: new Map() };
      rooms.set(room, state);
    }
    if (state.players.size >= 2) {
      socket.emit('room-error', { message: 'This duel room is full. Ask the host to create a new room link.' });
      return;
    }
    const slot = state.players.has(1) ? 2 : 1;
    state.players.set(slot, socket.id);
    socket.data.room = room;
    socket.data.slot = slot;
    socket.join(room);
    socket.emit('room-joined', { slot, players: state.players.size });
    socket.to(room).emit('peer-joined', { slot });
  });

  socket.on('player-pos', (data = {}) => {
    const room = socket.data.room;
    const slot = socket.data.slot;
    if (!room || !slot || ![data.x, data.z, data.yaw].every(Number.isFinite)) return;
    socket.to(room).emit('peer-pos', { x: data.x, z: data.z, yaw: data.yaw });
  });

  socket.on('player-shot', (data = {}) => {
    const room = socket.data.room;
    if (!room || !socket.data.slot || !data.start || !data.end) return;
    const coords = [...['x','y','z'].map(k => data.start[k]), ...['x','y','z'].map(k => data.end[k])];
    if (!coords.every(Number.isFinite)) return;
    socket.to(room).emit('peer-shot', {
      start: { x: data.start.x, y: data.start.y, z: data.start.z },
      end: { x: data.end.x, y: data.end.y, z: data.end.z },
      color: Number.isFinite(data.color) ? data.color : 0xf43f5e
    });
  });

  socket.on('player-hit', ({ damage } = {}) => {
    const room = socket.data.room;
    const slot = socket.data.slot;
    const state = rooms.get(room);
    if (!state || !slot || state.players.size !== 2) return;
    const now = Date.now();
    const last = state.lastHit.get(slot) || 0;
    if (now - last < 60) return;
    state.lastHit.set(slot, now);
    const safeDamage = Math.max(1, Math.min(100, Number(damage) || 1));
    const targetSlot = slot === 1 ? 2 : 1;
    state.hp[targetSlot] = Math.max(0, state.hp[targetSlot] - safeDamage);
    socket.emit('hit-confirm', { shooterSlot: slot, targetSlot, hp: state.hp[targetSlot] });
    io.to(room).emit('player-damaged', { targetSlot, damage: safeDamage, hp: state.hp[targetSlot] });
    if (state.hp[targetSlot] <= 0) {
      io.to(room).emit('round-over', { winnerSlot: slot, loserSlot: targetSlot });
      state.hp[1] = 100;
      state.hp[2] = 100;
    }
  });

  socket.on('disconnect', () => {
    const room = socket.data.room;
    const slot = socket.data.slot;
    const state = rooms.get(room);
    if (!state || !slot) return;
    state.players.delete(slot);
    socket.to(room).emit('peer-left', { slot });
    if (state.players.size === 0) rooms.delete(room);
    else {
      state.hp[1] = 100;
      state.hp[2] = 100;
    }
  });
});

const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => console.log(`Neon Requiem multiplayer server listening on ${port}`));
