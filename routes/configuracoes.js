const express = require("express");
const db = require("../database/db");

const router = express.Router();
const CHAVES = ["pix", "msg_marketing", "msg_cobranca", "enviados"];

router.get("/", async (req, res) => {
    const r = await db.execute("SELECT chave, valor FROM configuracoes");
    res.json(Object.fromEntries(r.rows.map(l => [l.chave, l.valor])));
});

router.put("/:chave", async (req, res) => {
    const { chave } = req.params;
    const valor = req.body?.valor;
    if (!CHAVES.includes(chave) || typeof valor !== "string") {
        return res.status(400).json({ erro: "Configuração inválida." });
    }
    await db.execute({
        sql: `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
              ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`,
        args: [chave, valor]
    });
    res.json({ sucesso: true });
});

module.exports = router;
