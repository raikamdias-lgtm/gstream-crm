const express = require("express");
const db = require("../database/db");

const router = express.Router();

const lerImagem = v =>
    /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : null;

router.get("/", async (req, res) => {
    const r = await db.execute("SELECT id, nome, imagem FROM aplicativos ORDER BY nome COLLATE NOCASE");
    res.json(r.rows);
});

// Cria (sem id) ou edita (com id)
async function salvar(req, res) {
    const { id } = req.params;
    const nome = String(req.body?.nome || "").trim();
    const imagem = lerImagem(req.body?.imagem);

    if (!nome || nome.includes(",") || (!id && !imagem)) {
        return res.status(400).json({ erro: "Informe o nome (sem vírgula) e a imagem." });
    }

    const todos = (await db.execute("SELECT id, nome FROM aplicativos")).rows;
    const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

    if (todos.some(a => igual(a.nome, nome) && String(a.id) !== id)) {
        return res.status(409).json({ erro: "Já existe um aplicativo com esse nome." });
    }

    if (!id) {
        await db.execute({ sql: "INSERT INTO aplicativos (nome, imagem) VALUES (?, ?)", args: [nome, imagem] });
        return res.status(201).json({ nome });
    }

    const atual = todos.find(a => String(a.id) === id);
    if (!atual) return res.status(404).json({ erro: "Aplicativo não encontrado." });

    const comandos = [{
        sql: "UPDATE aplicativos SET nome = ?, imagem = COALESCE(?, imagem) WHERE id = ?",
        args: [nome, imagem, id]
    }];

    // Mudou o nome: atualiza os clientes que usam o aplicativo
    if (atual.nome !== nome) {
        const clientes = (await db.execute("SELECT id, aplicativo FROM clientes")).rows;
        for (const c of clientes) {
            const lista = String(c.aplicativo || "").split(",").map(s => s.trim());
            if (!lista.some(a => igual(a, atual.nome))) continue;
            comandos.push({
                sql: "UPDATE clientes SET aplicativo = ? WHERE id = ?",
                args: [lista.map(a => igual(a, atual.nome) ? nome : a).join(", "), c.id]
            });
        }
    }

    await db.batch(comandos, "write");
    res.json({ nome });
}

router.post("/", salvar);
router.put("/:id", salvar);

module.exports = router;
