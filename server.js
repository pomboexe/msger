const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

io.on("connection", (socket) => {
  console.log("Alguém conectou");

  socket.on("message", (msg) => {
    io.emit("message", msg);
  });
});

server.listen(3000, "0.0.0.0", () => {
  console.log("Rodando na porta 3000");
});
