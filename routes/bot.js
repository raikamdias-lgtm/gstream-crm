// Robô de envio pelo WhatsApp Web (não oficial). Só roda com BOT_WHATSAPP=1, no seu computador.
const express = require("express");
const fs = require("fs");
const db = require("../database/db");
const router = express.Router();

const INTERVALO_MS = Number(process.env.BOT_INTERVALO_MS) || 60000;
const LIMITE_DIA = 30;
const estado = { conexao: "desligado", qr: null, enviando: false, total: 0, enviados: 0, falhas: [], aviso: "" };
let cliente, lib, timer;

router.use((req, res, next) => process.env.BOT_WHATSAPP === "1"
    ? next()
    : res.status(403).json({ erro: "Robô desligado. Use no seu computador com BOT_WHATSAPP=1 no .env." }));

router.get("/status", (req, res) => res.json(estado));

router.post("/conectar", async (req, res) => {
    if (cliente) return res.json(estado);
    try {
        lib = require("whatsapp-web.js");
        const QRCode = require("qrcode");
        const chrome = [process.env.CHROME_PATH,
            "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
            "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
        ].find(c => c && fs.existsSync(c));

        cliente = new lib.Client({ authStrategy: new lib.LocalAuth(), puppeteer: { executablePath: chrome } });
        estado.conexao = "iniciando";
        estado.aviso = "";
        cliente.on("qr", async qr => { estado.conexao = "qr"; estado.qr = await QRCode.toDataURL(qr); });
        cliente.on("ready", () => { estado.conexao = "conectado"; estado.qr = null; });
        cliente.on("auth_failure", () => desligar("Falha na autenticação."));
        cliente.on("disconnected", () => desligar("WhatsApp desconectado."));
        cliente.initialize().catch(e => desligar("Não foi possível abrir o WhatsApp: " + e.message));
        res.json(estado);
    } catch (e) {
        desligar(e.message);
        res.status(500).json({ erro: e.message });
    }
});

function parar(aviso) {
    clearTimeout(timer);
    estado.enviando = false;
    estado.aviso = aviso;
}

function desligar(aviso) {
    parar(aviso);
    cliente?.destroy().catch(() => {});
    cliente = null;
    estado.conexao = "desligado";
    estado.qr = null;
}

async function lerEnviados() {
    const r = await db.execute("SELECT valor FROM configuracoes WHERE chave = 'enviados'");
    return JSON.parse(r.rows[0]?.valor || "{}");
}

router.post("/parar", (req, res) => { parar("Envio parado por você."); res.json(estado); });

// Tipo próprio para aceitar imagens sem mudar o limite do resto do site
router.post("/iniciar", express.json({ type: "application/x-campanha+json", limit: "8mb" }), async (req, res) => {
    const { itens, imagens } = req.body || {};
    if (estado.conexao !== "conectado" || estado.enviando) {
        return res.status(409).json({ erro: "Conecte o WhatsApp e aguarde o envio atual terminar." });
    }
    if (!Array.isArray(itens) || !itens.length || !Array.isArray(imagens)) {
        return res.status(400).json({ erro: "Selecione clientes e escreva a mensagem." });
    }
    estado.enviando = true;
    const hoje = new Date().toDateString();
    const feitos = await lerEnviados();
    const usados = Object.entries(feitos).filter(([k, d]) => k.startsWith("bot:") && d === hoje).length;
    const fila = itens.filter(i => feitos[`bot:${i.id}`] !== hoje).slice(0, Math.max(0, LIMITE_DIA - usados));

    Object.assign(estado, { total: fila.length, enviados: 0, falhas: [], aviso: "" });
    if (!fila.length) parar(`Nada a enviar: já receberam hoje ou o limite de ${LIMITE_DIA} por dia foi atingido.`);
    else enviar(fila, imagens, 0, 0);
    res.json(estado);
});

async function enviar(fila, imagens, i, seguidas) {
    const item = fila[i];
    try {
        let numero = String(item.numero).replace(/\D/g, "");
        if (numero.length <= 11) numero = "55" + numero;
        const destino = await cliente.getNumberId(numero);
        if (!estado.enviando) return;
        if (!destino) throw new Error("número sem WhatsApp");

        const imagem = /^data:(image\/jpeg);base64,(.+)$/.exec(imagens[item.mensagem] || "");
        if (imagem) {
            await cliente.sendMessage(destino._serialized, new lib.MessageMedia(imagem[1], imagem[2], "imagem.jpg"), { caption: item.texto });
        } else {
            await cliente.sendMessage(destino._serialized, item.texto);
        }
        estado.enviados++;
        seguidas = 0;

        const feitos = await lerEnviados();
        const hoje = new Date().toDateString();
        feitos[`bot:${item.id}`] = feitos[`marketing:${item.id}`] = hoje;
        await db.execute({
            sql: "INSERT INTO configuracoes (chave, valor) VALUES ('enviados', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor",
            args: [JSON.stringify(feitos)]
        });
    } catch (e) {
        estado.falhas.push(`${item.nome}: ${e.message}`);
        seguidas++;
    }
    if (!estado.enviando) return;
    if (seguidas >= 3) return parar("Parado após 3 falhas seguidas.");
    if (i + 1 >= fila.length) return parar("Envio concluído.");
    timer = setTimeout(enviar, INTERVALO_MS, fila, imagens, i + 1, seguidas);
}

module.exports = router;
