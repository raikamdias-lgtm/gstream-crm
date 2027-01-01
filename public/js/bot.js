const Bot = (() => {
    let relogio;

    // Reduz a imagem para no máximo 1280 px
    async function lerImagem(arquivo) {
        if (!arquivo) return null;
        const img = await createImageBitmap(arquivo);
        const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
        const tela = document.createElement("canvas");
        tela.width = img.width * escala;
        tela.height = img.height * escala;
        const ctx = tela.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, tela.width, tela.height);
        ctx.drawImage(img, 0, 0, tela.width, tela.height);
        return tela.toDataURL("image/jpeg", 0.85);
    }

    const bloco = n => `
        <div class="bot-msg">
            <label>Mensagem ${n}</label>
            <textarea class="msg-texto" rows="4" placeholder="Olá, [*nome*]!"></textarea>
            <input type="file" accept="image/png,image/jpeg,image/webp">
        </div>`;

    function montar(area) {
        clearInterval(relogio);
        area.innerHTML = `
            <div class="msg-caixa">
                <h3>Robô de envio</h3>
                <small>WhatsApp Web não é oficial: o número pode ser bloqueado. Use um número separado. Máximo de 30 por dia, um a cada minuto.</small>
                <div class="msg-botoes"><button type="button" data-acao="conectar">Conectar WhatsApp</button><strong class="bot-status"></strong></div>
                <img class="bot-qr" alt="QR code" hidden>
                <div class="bot-lista">${bloco(1)}</div>
                <div class="msg-botoes">
                    <button type="button" data-acao="mais">+ outra mensagem</button>
                    <button type="button" data-acao="iniciar">Enviar com robô aos marcados</button>
                    <button type="button" data-acao="parar">Parar</button>
                </div>
                <pre class="msg-previa bot-progresso"></pre>
            </div>`;
        const q = s => area.querySelector(s);

        function mostrar(e) {
            if (e.erro) return (q(".bot-status").textContent = e.erro);
            q(".bot-status").textContent = e.conexao === "qr" ? "Leia o QR code no celular (Aparelhos conectados)" : e.conexao;
            q(".bot-qr").hidden = !e.qr;
            if (e.qr) q(".bot-qr").src = e.qr;
            q(".bot-progresso").textContent = [
                e.total ? `${e.enviados} de ${e.total} enviados` : "", e.aviso, ...e.falhas
            ].filter(Boolean).join("\n");
        }

        const chamar = async (rota, opcoes) => {
            const r = await fetch("/api/bot/" + rota, opcoes);
            const dados = await r.json();
            if (!r.ok && rota === "iniciar") alert(dados.erro);
            else mostrar(dados);
        };

        async function iniciar() {
            const marcados = [...document.querySelectorAll("#areaMarketing .msg-lista input:checked")].map(i => i.value);
            const blocos = [...area.querySelectorAll(".bot-msg")]
                .map(b => ({ texto: b.querySelector("textarea").value.trim(), arquivo: b.querySelector("input").files[0] }))
                .filter(b => b.texto);
            if (!marcados.length || !blocos.length) return alert("Marque os clientes na lista e escreva a mensagem.");
            if (!confirm(`Enviar para ${marcados.length} cliente(s), alternando ${blocos.length} mensagem(ns)?`)) return;

            const clientes = (await (await fetch("/api/clientes")).json()).filter(c => marcados.includes(String(c.id)));
            const itens = clientes.map((c, i) => ({
                id: c.id, nome: c.name, numero: c.numero,
                mensagem: i % blocos.length,
                texto: Mensagens.preencher(blocos[i % blocos.length].texto, c)
            }));
            const imagens = await Promise.all(blocos.map(b => lerImagem(b.arquivo)));
            await chamar("iniciar", {
                method: "POST",
                headers: { "Content-Type": "application/x-campanha+json" },
                body: JSON.stringify({ itens, imagens })
            });
        }

        area.onclick = e => {
            const acao = e.target.closest("button")?.dataset.acao;
            if (acao === "conectar" || acao === "parar") chamar(acao, { method: "POST" });
            if (acao === "iniciar") iniciar();
            const total = area.querySelectorAll(".bot-msg").length;
            if (acao === "mais" && total < 5) q(".bot-lista").insertAdjacentHTML("beforeend", bloco(total + 1));
        };

        chamar("status");
        relogio = setInterval(() => area.isConnected ? chamar("status") : clearInterval(relogio), 3000);
    }

    return { montar };
})();
