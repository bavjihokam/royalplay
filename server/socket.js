const { Server } = require("socket.io");

function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin: process.env.APP_URL || true,
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.on("connection", (socket) => {
    socket.join("live-feed");

    socket.on("subscribe:match", (matchId) => {
      if (typeof matchId === "string" && /^[a-f0-9]{24}$/i.test(matchId)) {
        socket.join(`match:${matchId}`);
      }
    });

    socket.on("unsubscribe:match", (matchId) => {
      if (typeof matchId === "string" && /^[a-f0-9]{24}$/i.test(matchId)) {
        socket.leave(`match:${matchId}`);
      }
    });

    socket.on("subscribe:user", (userId) => {
      if (typeof userId === "string" && /^[a-f0-9]{24}$/i.test(userId)) {
        socket.join(`user:${userId}`);
      }
    });
  });

  global.__royalPlayIO = io;
  return io;
}

module.exports = { attachSocketServer };
