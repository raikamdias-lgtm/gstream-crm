// Mensagens com variáveis: Marketing, Vencimentos e Pix
const Mensagens = (() => {
    const PADRAO = {
        pix: "maikdias.n@gmail.com",
        msg_marketing: "Olá, [*nome*]! Tudo bem?",
        msg_cobranca: "*[nome]*\n\n⚠️ Lembrete Importante!\n\n✨ Continue aproveitando acesso a:\n📺 Canais abertos e fechados\n🎬 Filmes e séries\n🍿 Plataformas premium como: Netflix, Prime Vídeo, Disney+, HBO Max e muito mais.\n🌐 Nosso site: https://gstreambox.netlify.app\n\n⚠️ Evite o bloqueio automático mantendo sua assinatura em dia.\n\n🎁 Indique um amigo, após a ativação dele(a), você ganha 1 mês grátis!\n\n✅ Renove agora❗\n\n💠 CHAVE PIX INFINITY PAY\nPix E-mail: [pix]\n\n📱 Suporte: http://wa.me/5592920007538\n🛠️ Contato auxiliar: http://wa.me/5592991989599"
    };
    let config = { ...PADRAO };

    async function carregar() {
        const r = await fetch("/api/configuracoes");
        if (r.ok) config = { ...PADRAO, ...await r.json() };
    }

    async function guardar(chave, valor) {
        const r = await fetch(`/api/configuracoes/${chave}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ valor })
        });
        if (!r.ok) throw new Error("Não foi possível salvar.");
        config[chave] = valor;
    }

    // [nome] insere o texto; [*nome*] insere em negrito no WhatsApp
    function preencher(texto, c) {
        const dados = {
            nome: c.name,
            pix: config.pix,
            vencimento: formatarData(c.dataExpiracao),
            valor: c.valor == null ? "" : "R$ " + formatarValor(c.valor)
        };
        return texto.replace(/\[(\*?)(nome|pix|vencimento|valor)\*?\]/gi,
            (_, negrito, k) => negrito + (dados[k.toLowerCase()] ?? "") + negrito);
    }

    const cobranca = c => preencher(config.msg_cobranca, c);

    const dias = c => {
        const v = criarDataLocal(c.dataExpiracao);
        return v ? Math.round((v - criarDataLocalHoje()) / 86400000) : null;
    };

    const FILTROS = {
        marketing: [
            ["todos", "Todos", () => true],
            ["ativo", "Ativos", c => calcularStatus(c).classe === "status-ativo"],
            ["vencendo", "Vencendo", c => calcularStatus(c).classe === "status-vencendo"],
            ["inativo", "Inativos", c => calcularStatus(c).classe === "status-inativo"]
        ],
        cobranca: [
            ["hoje", "Cobrar hoje (D-2, D-1 e D0)", c => calcularStatus(c).classe !== "status-inativo" && dias(c) <= 2],
            ["vencidos", "Vencidos", c => dias(c) !== null && dias(c) < 0]
        ]
    };

    async function montar(area, tipo) {
        await carregar();
        const resposta = await fetch("/api/clientes");
        if (!resposta.ok) return;
        const clientes = await resposta.json();
        const chave = "msg_" + tipo;
        const hoje = criarDataLocalHoje().toDateString();
        let enviados = JSON.parse(config.enviados || "{}");
        const marcados = new Set();
        const enviado = c => enviados[`${tipo}:${c.id}`] === hoje;

        area.innerHTML = `
            <div class="msg-caixa">
                <label>Mostrar <select class="msg-filtro">
                    ${FILTROS[tipo].map(f => `<option value="${f[0]}">${f[1]}</option>`).join("")}
                </select></label>
                <textarea class="msg-texto" rows="8"></textarea>
                <input type="search" class="msg-busca" placeholder="Pesquisar cliente por nome, WhatsApp ou usuário"
                    style="width:100%;padding:10px;border:1px solid #333b45;border-radius:8px;background:#1c222a;color:#fff">
                <div class="msg-botoes">
                    ${["nome", "pix", "vencimento", "valor"].map(v => `<button type="button" data-var="[${v}]">+ ${v}</button>`).join("")}
                    <button type="button" class="msg-salvar">Salvar mensagem</button>
                </div>
                <small>Use [*nome*] para o nome sair em negrito.</small>
                <pre class="msg-previa"></pre>
                <div class="msg-botoes">
                    <label><input type="checkbox" class="msg-todos"> Selecionar todos</label>
                    <button type="button" class="msg-proximo"></button>
                </div>
                <div class="msg-lista"></div>
            </div>`;

        const q = s => area.querySelector(s);
        const texto = q(".msg-texto");
        texto.value = config[chave];

        const visiveis = () => {
            const filtro = FILTROS[tipo].find(f => f[0] === q(".msg-filtro").value)[2];
            return clientes.filter(filtro);
        };
        // A pesquisa só esconde as linhas: quem já foi marcado continua marcado
        const achou = c => {
            const termo = q(".msg-busca").value.trim().toLowerCase();
            return [c.name, c.numero, c.usuario].some(v => String(v || "").toLowerCase().includes(termo));
        };
        const pendentes = () => visiveis().filter(c => marcados.has(c.id) && !enviado(c));

        function desenhar() {
            const lista = visiveis();
            q(".msg-previa").textContent = lista[0] ? preencher(texto.value, lista[0]) : "";
            q(".msg-proximo").textContent = `Enviar próximo (${pendentes().length})`;
            q(".msg-lista").innerHTML = lista.map(c => `
                <div class="msg-linha" style="${achou(c) ? "" : "display:none"}">
                    <label><input type="checkbox" value="${c.id}" ${marcados.has(c.id) ? "checked" : ""}>
                    ${escaparHTML(c.name)} · ${formatarData(c.dataExpiracao)}</label>
                    <span>${enviado(c) ? "✓ aberto hoje" : ""}</span>
                    <button type="button" data-id="${c.id}">Enviar</button>
                </div>`).join("") || "<p>Nenhum cliente neste filtro.</p>";
            if (lista.length && !lista.some(achou)) q(".msg-lista").insertAdjacentHTML("beforeend", "<p>Nenhum cliente encontrado.</p>");
        }

        async function enviar(c) {
            if (!c) return alert("Selecione clientes que ainda não receberam hoje.");
            if (enviado(c) && !confirm("Já foi aberta hoje para este cliente. Abrir de novo?")) return;
            if (!abrirMensagem(c.numero, preencher(texto.value, c))) return;
            enviados = Object.fromEntries(Object.entries(enviados).filter(([, d]) => d === hoje));
            enviados[`${tipo}:${c.id}`] = hoje;
            desenhar();
            await guardar("enviados", JSON.stringify(enviados));
        }

        area.onclick = async e => {
            const b = e.target.closest("button");
            if (!b) return;
            if (b.dataset.var) {
                texto.setRangeText(b.dataset.var, texto.selectionStart, texto.selectionEnd, "end");
                texto.focus();
                desenhar();
            } else if (b.dataset.id) {
                enviar(clientes.find(c => String(c.id) === b.dataset.id));
            } else if (b.matches(".msg-proximo")) {
                enviar(pendentes()[0]);
            } else if (b.matches(".msg-salvar")) {
                try { await guardar(chave, texto.value); alert("Mensagem salva."); }
                catch (erro) { alert(erro.message); }
            }
        };
        area.onchange = e => {
            if (e.target.matches(".msg-filtro")) { marcados.clear(); q(".msg-todos").checked = false; }
            else if (e.target.matches(".msg-todos")) visiveis().filter(achou).forEach(c => e.target.checked ? marcados.add(c.id) : marcados.delete(c.id));
            else if (e.target.type === "checkbox") {
                const c = clientes.find(x => String(x.id) === e.target.value);
                e.target.checked ? marcados.add(c.id) : marcados.delete(c.id);
            } else return;
            desenhar();
        };
        q(".msg-busca").oninput = () => { q(".msg-todos").checked = false; desenhar(); };
        texto.oninput = () => {
            const c = visiveis()[0];
            q(".msg-previa").textContent = c ? preencher(texto.value, c) : "";
        };
        desenhar();
    }

    async function pix(area) {
        await carregar();
        area.innerHTML = `
            <div class="msg-caixa">
                <label>Chave Pix usada nas mensagens (variável [pix])</label>
                <textarea class="msg-texto" rows="2"></textarea>
                <div class="msg-botoes"><button type="button">Salvar Pix</button></div>
            </div>`;
        const campo = area.querySelector("textarea");
        campo.value = config.pix;
        area.querySelector("button").onclick = async () => {
            try { await guardar("pix", campo.value.trim()); alert("Pix salvo."); }
            catch (erro) { alert(erro.message); }
        };
    }

    carregar();
    return { montar, pix, cobranca, preencher };
})();