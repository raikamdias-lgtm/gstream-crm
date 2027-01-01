// Catálogo de aplicativos. O cliente guarda os nomes em "aplicativo", separados por vírgula.
const Apps = (() => {
    let catalogo = [];
    let editando = null;

    const el = id => document.getElementById(id);
    const chave = s => String(s).trim().toLowerCase();
    const separar = s => String(s || "").split(",").map(a => a.trim()).filter(Boolean);
    const buscar = nome => catalogo.find(a => chave(a.nome) === chave(nome));
    const icone = a => a?.imagem ? `<img src="${a.imagem}" alt="">` : `<i class="fa-solid fa-mobile-screen"></i>`;

    async function carregar() {
        const r = await fetch("/api/aplicativos");
        if (r.ok) catalogo = await r.json();
    }

    // Desenha a grade do formulário
    function desenhar() {
        const marcados = separar(el("aplicativo").value);
        const soTexto = marcados.filter(n => !buscar(n)).map(nome => ({ nome }));

        el("gradeApps").innerHTML = [...catalogo, ...soTexto].map(a => `
            <div class="app-item ${marcados.some(n => chave(n) === chave(a.nome)) ? "marcado" : ""}">
                <button type="button" class="app-escolher" data-nome="${escaparHTML(a.nome)}">
                    ${icone(a)}<span>${escaparHTML(a.nome)}</span>
                </button>
                <button type="button" class="app-editar" data-nome="${escaparHTML(a.nome)}" title="Editar imagem e nome">
                    <i class="fa-solid fa-pen"></i>
                </button>
            </div>`).join("") + `
            <div class="app-item"><button type="button" class="app-novo">
                <i class="fa-solid fa-plus"></i><span>Novo</span>
            </button></div>`;
    }

    async function sincronizar() {
        el("cadastroApp").hidden = true;
        await carregar();
        desenhar();
    }

    function abrirCadastro(nome = "") {
        editando = buscar(nome) || null;
        el("appNome").value = nome;
        el("appImagem").value = "";
        el("cadastroApp").hidden = false;
    }

    // Recorte: imagem inteira num quadrado de até 512 px, abaixo do limite do servidor
    async function reduzir(arquivo) {
        const img = await createImageBitmap(arquivo);
        for (const lado of [512, 384, 256, 128]) {
            const tela = document.createElement("canvas");
            tela.width = tela.height = lado;
            const escala = lado / Math.max(img.width, img.height);
            const w = img.width * escala, h = img.height * escala;
            tela.getContext("2d").drawImage(img, (lado - w) / 2, (lado - h) / 2, w, h);
            const dados = tela.toDataURL("image/webp", 0.85);
            if (dados.length < 90000) return dados;
        }
        throw new Error("Imagem grande demais.");
    }

    async function salvar() {
        try {
            const arquivo = el("appImagem").files[0];
            const resposta = await fetch(`/api/aplicativos${editando ? "/" + editando.id : ""}`, {
                method: editando ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nome: el("appNome").value,
                    imagem: arquivo ? await reduzir(arquivo) : null
                })
            });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || "Erro ao salvar aplicativo.");

            // Mantém marcado (e renomeia) no formulário; novo já entra marcado
            const antigo = chave(editando?.nome ?? dados.nome);
            const lista = separar(el("aplicativo").value);
            const i = lista.findIndex(n => chave(n) === antigo);
            if (i >= 0) lista[i] = dados.nome;
            else if (!editando) lista.push(dados.nome);
            el("aplicativo").value = lista.join(", ");

            await sincronizar();
            await carregarClientes();
        } catch (erro) {
            alert(erro.message);
        }
    }

    document.addEventListener("click", e => {
        const botao = e.target.closest(".app-escolher, .app-editar, .app-novo, #salvarApp");
        if (!botao) return;
        if (botao.id === "salvarApp") return salvar();
        if (botao.matches(".app-novo")) return abrirCadastro();
        const nome = botao.dataset.nome;
        if (botao.matches(".app-editar")) return abrirCadastro(nome);
        const lista = separar(el("aplicativo").value);
        const resto = lista.filter(n => chave(n) !== chave(nome));
        el("aplicativo").value = (resto.length === lista.length ? [...lista, nome] : resto).join(", ");
        desenhar();
    });

    // Enter no nome do aplicativo não deve salvar o cliente
    document.addEventListener("keydown", e => {
        if (e.key === "Enter" && e.target.id === "appNome") { e.preventDefault(); salvar(); }
    });

    // Opções do filtro da lista
    function atualizarFiltro(clientes) {
        const filtro = el("filtroAppCliente");
        if (!filtro) return;
        const atual = filtro.value;
        const nomes = new Map();
        [...catalogo.map(a => a.nome), ...clientes.flatMap(c => separar(c.aplicativo))]
            .forEach(n => nomes.has(chave(n)) || nomes.set(chave(n), n));
        filtro.innerHTML = `<option value="">Todos os aplicativos</option>` +
            [...nomes].sort().map(([k, n]) => `<option value="${escaparHTML(k)}">${escaparHTML(n)}</option>`).join("");
        filtro.value = nomes.has(atual) ? atual : "";
    }

    const usa = (cliente, k) => !k || separar(cliente.aplicativo).some(n => chave(n) === k);
    const selos = texto => separar(texto)
        .map(n => `<span class="app-selo">${icone(buscar(n))}${escaparHTML(n)}</span>`).join("") || "-";

    return { carregar, sincronizar, atualizarFiltro, usa, selos };
})();
