const express = require("express");
const db = require("../database/db");

const router = express.Router();

// Usuários, senhas e sessões ficam de fora
router.get("/", async (req, res) => {
    try {
        const backup = { geradoEm: new Date().toISOString() };
        for (const tabela of ["clientes", "pagamentos", "aplicativos", "configuracoes"]) {
            backup[tabela] = (await db.execute(`SELECT * FROM ${tabela}`)).rows;
        }
        const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Manaus" }).format(new Date());
        res.setHeader("Cache-Control", "no-store");
        res.attachment(`backup-gstream-${dia}.json`);
        res.json(backup);
    } catch (erro) {
        console.error("Erro no backup:", erro);
        res.status(500).json({ erro: "Não foi possível gerar o backup." });
    }
});

module.exports = router;
