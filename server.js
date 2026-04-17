const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const os = require("os");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // Aumenta o limite padrão para suportar imagens pequenas no chat.
  maxHttpBufferSize: 10 * 1024 * 1024
});


function getLocalIP() {
  const interfaces = os.networkInterfaces();

  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }

  return "localhost";
}

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",
  "image/bmp",
]);

function validarMensagem(payload) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const nome =
    typeof payload.nome === "string" ? payload.nome.trim().slice(0, 40) : "";
  const textoOriginal =
    typeof payload.texto === "string" ? payload.texto.slice(0, 2000) : "";
  const temTexto = textoOriginal.trim().length > 0;
  let imagem = "";

  if (typeof payload.imagem === "string" && payload.imagem.trim() !== "") {
    const match = payload.imagem.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/,
    );
    if (!match) {
      return null;
    }

    const mime = match[1].toLowerCase();
    const base64Conteudo = match[2];
    const tamanhoBytes = Buffer.byteLength(base64Conteudo, "base64");

    if (
      !ALLOWED_IMAGE_MIME.has(mime) ||
      tamanhoBytes === 0 ||
      tamanhoBytes > MAX_IMAGE_BYTES
    ) {
      return null;
    }

    imagem = `data:${mime};base64,${base64Conteudo}`;
  }

  if (!nome || (!temTexto && !imagem)) {
    return null;
  }

  return {
    nome,
    texto: textoOriginal,
    imagem,
  };
}

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

io.on("connection", (socket) => {
  console.log("Alguém conectou");

  socket.on("message", (msg) => {
    const mensagemValida = validarMensagem(msg);
    if (!mensagemValida) {
      return;
    }

    io.emit("message", mensagemValida);
  });
});

const ip = getLocalIP();

server.listen(3000, "0.0.0.0", () => {
  console.log(`Rodando em  http://${ip}:3000`);
});
