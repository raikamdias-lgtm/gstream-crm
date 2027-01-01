console.log("CLIENTES JS CARREGADO");

let clientes = [];
let paginaAtualClientes = 1;
const itensPorPaginaClientes = 15;
let clientesFiltradosAtual = [];


// =========================================================
// CARREGAR CLIENTES
// =========================================================

async function carregarClientes() {

    try {

        const resposta = await fetch("/api/clientes", {
            credentials: "same-origin"
        });

        if (resposta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!resposta.ok) {
            throw new Error("Erro ao carregar clientes");
        }

        clientes = await resposta.json();

        await Apps.carregar();
        Apps.atualizarFiltro(clientes);
        atualizarFiltroPlanos();
        aplicarPesquisa();

    } catch (erro) {

        console.error("Erro ao carregar clientes:", erro);

        const lista = document.getElementById("listaClientes");

        if (lista) {

            lista.innerHTML = `
                <div class="mensagem-vazia">

                    <i class="fa-solid fa-triangle-exclamation"></i>

                    <p>
                        Erro ao carregar os clientes.
                    </p>

                </div>
            `;

        }

    }

}


// =========================================================
// RENDERIZAR CLIENTES
// =========================================================

function renderizarClientes(listaClientes) {
    const lista = document.getElementById("listaClientes");
    if (!lista) return;

    lista.innerHTML = "";

    if (!listaClientes || listaClientes.length === 0) {
        lista.innerHTML = `
            <div class="mensagem-vazia">
                <i class="fa-solid fa-users"></i>
                <p>Nenhum cliente encontrado.</p>
            </div>`;
        renderizarPaginacaoClientes(0);
        return;
    }

    const totalPaginas = Math.max(1, Math.ceil(listaClientes.length / itensPorPaginaClientes));
    paginaAtualClientes = Math.min(Math.max(1, paginaAtualClientes), totalPaginas);
    const inicio = (paginaAtualClientes - 1) * itensPorPaginaClientes;
    const clientesPagina = listaClientes.slice(inicio, inicio + itensPorPaginaClientes);

    const tabela = document.createElement("div");
    tabela.className = "cliente-tabela-wrapper";
    tabela.innerHTML = `
        <table class="cliente-tabela">
            <thead><tr>
                <th>Cliente</th><th>WhatsApp</th><th>Plano</th><th>Valor</th><th>Vencimento</th><th>Status</th><th>Ações</th>
            </tr></thead>
            <tbody></tbody>
        </table>`;
    const corpo = tabela.querySelector("tbody");

    clientesPagina.forEach(cliente => {
        const status = calcularStatus(cliente);
        const meses = obterPeriodoMeses(cliente);
        const tr = document.createElement("tr");
        tr.className = "cliente-linha";
        tr.innerHTML = `
            <td>
                <div class="cliente-identificacao">
                    <div><strong>${escaparHTML(cliente.name || "Cliente")}</strong>${meses > 1 ? `<span class="etiqueta-periodo">${meses} MESES</span>` : ""}<small>@${escaparHTML(cliente.usuario || "sem usuário")}</small></div>
                </div>
            </td>
            <td>${escaparHTML(cliente.numero || "-")}</td>
            <td>${escaparHTML(cliente.plano || "-")}</td>
            <td>R$ ${formatarValor(cliente.valor)}</td>
            <td>${formatarData(cliente.dataExpiracao || cliente.data_expiracao)}</td>
            <td><span class="badge ${status.classe}">${status.texto}</span></td>
            <td><div class="cliente-acoes-tabela">
                <button type="button" class="acao-detalhes" title="Ver detalhes"><i class="fa-solid fa-eye"></i></button>
                <button type="button" class="acao-editar" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button type="button" class="acao-renovar" title="Renovar"><i class="fa-solid fa-rotate"></i></button>
                <button type="button" class="acao-whatsapp" title="WhatsApp"><i class="fa-brands fa-whatsapp"></i></button>
                <button type="button" class="acao-excluir" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div></td>`;

        const detalhes = document.createElement("tr");
        detalhes.className = "cliente-linha-detalhes";
        detalhes.hidden = true;
        detalhes.innerHTML = `<td colspan="7"><div class="cliente-painel-detalhes">
            <div><span>Aplicativo</span><strong>${Apps.selos(cliente.aplicativo)}</strong></div>
            <div><span>Usuário</span><strong>${escaparHTML(cliente.usuario || "-")}</strong></div>
            <div><span>Período contratado</span><strong>${meses ? `${meses} ${meses === 1 ? "mês" : "meses"}` : "-"}</strong></div>
            <div><span>Telas</span><strong>${escaparHTML(cliente.telas || 1)}</strong></div>
            <div><span>Cadastro</span><strong>${formatarData(cliente.dataInicio || cliente.data_cadastro)}</strong></div>
            <div><span>Último pagamento</span><strong>${formatarData(cliente.dataPagamento || cliente.data_pagamento)}</strong></div>
            <div><span>Servidor</span><strong>${escaparHTML(cliente.servidor || "-")}</strong></div>
            <div class="detalhe-descricao"><span>Histórico de pagamentos</span><strong class="historico-pagamentos">-</strong></div>
            ${cliente.descricao ? `<div class="detalhe-descricao"><span>Observações</span><strong>${escaparHTML(cliente.descricao)}</strong></div>` : ""}
        </div></td>`;

        corpo.appendChild(tr);
        corpo.appendChild(detalhes);

        tr.querySelector(".acao-detalhes").addEventListener("click", () => {
            detalhes.hidden = !detalhes.hidden;
            tr.classList.toggle("selecionado", !detalhes.hidden);
            if (!detalhes.hidden) mostrarHistorico(cliente.id, detalhes.querySelector(".historico-pagamentos"));
        });
        tr.querySelector(".acao-editar").addEventListener("click", () => editarCliente(cliente.id));
        tr.querySelector(".acao-renovar").addEventListener("click", () => renovarCliente(cliente.id));
        tr.querySelector(".acao-whatsapp").addEventListener("click", () => abrirWhats(cliente.numero));
        tr.querySelector(".acao-excluir").addEventListener("click", () => excluirCliente(cliente.id));
    });

    lista.appendChild(tabela);
    renderizarPaginacaoClientes(listaClientes.length);
}

async function mostrarHistorico(id, area) {
    area.textContent = "Carregando...";
    try {
        const resposta = await fetch("/api/pagamentos", { credentials: "same-origin" });
        if (!resposta.ok) throw new Error();
        const { pagamentos } = await resposta.json();
        const doCliente = pagamentos.filter(p => Number(p.cliente_id) === Number(id));
        const total = doCliente
            .filter(p => (p.status || "pago") === "pago")
            .reduce((soma, p) => soma + Number(p.valor || 0), 0);
        area.innerHTML = doCliente.length
            ? doCliente.map(p =>
                `${formatarData(p.data_pagamento)} · R$ ${formatarValor(p.valor)}` +
                (p.meses ? ` · ${p.meses} ${p.meses > 1 ? "meses" : "mês"}` : "") +
                (p.status && p.status !== "pago" ? ` · ${escaparHTML(p.status)}` : "")
              ).join("<br>") + `<br>Total recebido: R$ ${formatarValor(total)}`
            : "Nenhum pagamento registrado.";
    } catch {
        area.textContent = "Não foi possível carregar o histórico.";
    }
}

function renderizarPaginacaoClientes(total) {
    let area = document.getElementById("paginacaoClientes");
    if (!area) {
        area = document.createElement("div");
        area.id = "paginacaoClientes";
        area.className = "paginacao-clientes";
        const lista = document.getElementById("listaClientes");
        if (lista?.parentElement) lista.parentElement.appendChild(area);
    }
    if (!total) { area.innerHTML = ""; return; }

    const totalPaginas = Math.max(1, Math.ceil(total / itensPorPaginaClientes));
    const inicio = (paginaAtualClientes - 1) * itensPorPaginaClientes + 1;
    const fim = Math.min(paginaAtualClientes * itensPorPaginaClientes, total);
    area.innerHTML = `
        <span>Mostrando ${inicio}–${fim} de ${total} clientes</span>
        <div class="paginacao-controles">
            <button type="button" id="paginaAnteriorClientes" ${paginaAtualClientes <= 1 ? "disabled" : ""}><i class="fa-solid fa-chevron-left"></i></button>
            <strong>Página ${paginaAtualClientes} de ${totalPaginas}</strong>
            <button type="button" id="proximaPaginaClientes" ${paginaAtualClientes >= totalPaginas ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button>
        </div>`;
    document.getElementById("paginaAnteriorClientes")?.addEventListener("click", () => {
        if (paginaAtualClientes > 1) { paginaAtualClientes--; renderizarClientes(clientesFiltradosAtual); }
    });
    document.getElementById("proximaPaginaClientes")?.addEventListener("click", () => {
        if (paginaAtualClientes < totalPaginas) { paginaAtualClientes++; renderizarClientes(clientesFiltradosAtual); }
    });
}

// =========================================================
// ATUALIZAR FILTRO DE PLANOS
// =========================================================

function atualizarFiltroPlanos() {

    const filtro = document.getElementById("filtroPlanoCliente");

    if (!filtro) return;

    const valorSelecionado = filtro.value;
    const planos = [...new Set(
        clientes
            .map(cliente => String(cliente.plano || "").trim())
            .filter(plano => plano.length > 0)
    )].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));

    filtro.innerHTML = '<option value="">Todos os planos</option>';

    planos.forEach(plano => {
        const opcao = document.createElement("option");
        opcao.value = plano;
        opcao.textContent = plano;
        filtro.appendChild(opcao);
    });

    if (planos.includes(valorSelecionado)) {
        filtro.value = valorSelecionado;
    }
}


// =========================================================
// PESQUISA
// =========================================================

function aplicarPesquisa() {

    const campo = document.getElementById("pesquisaCliente");
    const filtroStatus = document.getElementById("filtroStatusCliente");
    const filtroPlano = document.getElementById("filtroPlanoCliente");
    const ordenar = document.getElementById("ordenarClientes");

    const termo = String(campo?.value || "").toLowerCase().trim();
    const statusSelecionado = filtroStatus?.value || "todos";
    const planoSelecionado = filtroPlano?.value || "";

    const resultado = clientes.filter(cliente => {
        const campos = [
            cliente.name,
            cliente.numero,
            cliente.usuario
        ].map(valor => String(valor || "").toLowerCase());

        const correspondePesquisa = !termo || campos.some(valor => valor.includes(termo));
        const status = calcularStatus(cliente).classe.replace("status-", "");
        const correspondeStatus = statusSelecionado === "todos" ||
            (statusSelecionado === "multimeses"
                ? obterPeriodoMeses(cliente) > 1
                : status === statusSelecionado);
        const correspondePlano = !planoSelecionado || String(cliente.plano || "").trim() === planoSelecionado;

        const correspondeApp =
            Apps.usa(cliente, document.getElementById("filtroAppCliente")?.value);

        return correspondePesquisa && correspondeStatus && correspondePlano && correspondeApp;
    });

    const ordem = ordenar?.value || "nome";
    const dataISO = valor => {
        if (!valor) return "";
        const texto = String(valor).split("T")[0];
        if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
        const match = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
    };

    resultado.sort((a, b) => {
        if (ordem === "cadastro_desc") return dataISO(b.dataInicio).localeCompare(dataISO(a.dataInicio));
        if (ordem === "cadastro_asc") return dataISO(a.dataInicio).localeCompare(dataISO(b.dataInicio));
        if (ordem === "vencimento_asc") return dataISO(a.dataExpiracao).localeCompare(dataISO(b.dataExpiracao));
        if (ordem === "vencimento_desc") return dataISO(b.dataExpiracao).localeCompare(dataISO(a.dataExpiracao));
        return String(a.name || "").localeCompare(String(b.name || ""), "pt-BR", { sensitivity: "base" });
    });

    const resumo = document.getElementById("resumoListaClientes");
    if (resumo) {
        resumo.textContent = `${resultado.length} de ${clientes.length} cliente(s)`;
    }

    clientesFiltradosAtual = resultado;
    paginaAtualClientes = 1;
    renderizarClientes(clientesFiltradosAtual);
}

function limparFiltrosClientes() {
    ["pesquisaCliente", "filtroPlanoCliente", "filtroAppCliente"].forEach(id => {
        const campo = document.getElementById(id);
        if (campo) campo.value = "";
    });
    const status = document.getElementById("filtroStatusCliente");
    const ordenar = document.getElementById("ordenarClientes");
    if (status) status.value = "todos";
    if (ordenar) ordenar.value = "nome";
    aplicarPesquisa();
}

// =========================================================
// ABRIR MODAL NOVO CLIENTE
// =========================================================

function abrirModalNovoCliente() {

    const modal =
        document.getElementById("modalCliente");

    const formulario =
        document.getElementById("formCliente");

    const clienteId =
        document.getElementById("clienteId");

    const titulo =
        document.getElementById("tituloModal");


    if (!modal || !formulario) {

        console.error(
            "Modal ou formulário não encontrado."
        );

        return;
    }


    formulario.reset();

    document.getElementById("aplicativo").value = "";
    document.getElementById("periodo_meses").value = "";
    Apps.sincronizar();


    if (clienteId) {
        clienteId.value = "";
    }


    if (titulo) {
        titulo.textContent = "Novo Cliente";
    }


    const telas =
        document.getElementById("telas");

    if (telas) {
        telas.value = "1";
    }


    const hoje =
        new Date();

    const dataHoje =
        `${String(hoje.getDate()).padStart(2, "0")}/` +
        `${String(hoje.getMonth() + 1).padStart(2, "0")}/` +
        `${hoje.getFullYear()}`;


    const dataInicio =
        document.getElementById("dataInicio");

    if (dataInicio) {
        dataInicio.value = dataHoje;
    }


    modal.classList.add("ativo");

}


// =========================================================
// FECHAR MODAL
// =========================================================

function fecharModalCliente() {

    const modal =
        document.getElementById("modalCliente");

    if (!modal) {
        return;
    }

    modal.classList.remove("ativo");

}


// =========================================================
// EDITAR CLIENTE
// =========================================================

async function editarCliente(id) {

    try {

        console.log("Editando cliente:", id);


        const resposta =
            await fetch(
                `/api/clientes/${id}`,
                {
                    credentials: "same-origin"
                }
            );


        if (resposta.status === 401) {

            window.location.href =
                "login.html";

            return;
        }


        if (!resposta.ok) {

            throw new Error(
                "Não foi possível buscar o cliente."
            );

        }


        const cliente =
            await resposta.json();


        console.log(
            "Cliente recebido:",
            cliente
        );


        document.getElementById("clienteId").value =
            cliente.id || "";


        document.getElementById("nome").value =
            cliente.name || "";


        document.getElementById("whatsapp").value =
            cliente.numero || "";


        document.getElementById("usuario").value =
            cliente.usuario || "";


        document.getElementById("aplicativo").value =
            cliente.aplicativo || "";

        Apps.sincronizar();


        document.getElementById("plano").value =
            cliente.plano || "";


        document.getElementById("valor").value =
            cliente.valor ?? "";


        document.getElementById("telas").value =
            cliente.telas || 1;


        document.getElementById("descricao").value =
            cliente.descricao || "";


        document.getElementById("periodo_meses").value =
            cliente.periodo_meses || "";

        preencherDataTexto(
            "dataInicio",
            cliente.dataInicio
        );


        preencherDataTexto(
            "data_pagamento",
            cliente.dataPagamento ||
            cliente.data_pagamento
        );


        preencherDataTexto(
            "data_expiracao",
            cliente.dataExpiracao ||
            cliente.data_expiracao
        );


        const titulo =
            document.getElementById("tituloModal");

        if (titulo) {
            titulo.textContent = "Editar Cliente";
        }


        const modal =
            document.getElementById("modalCliente");

        if (modal) {
            modal.classList.add("ativo");
        }


    } catch (erro) {

        console.error(
            "Erro ao editar cliente:",
            erro
        );

        alert(
            "Não foi possível carregar os dados do cliente."
        );

    }

}


// =========================================================
// SALVAR / ATUALIZAR CLIENTE
// =========================================================

async function salvarCliente(event) {

    event.preventDefault();


    const clienteId =
        document.getElementById("clienteId").value.trim();


    const nome =
        document.getElementById("nome").value.trim();

    const whatsapp =
        document.getElementById("whatsapp").value.trim();

    const usuario =
        document.getElementById("usuario").value.trim();

    const aplicativo =
        document.getElementById("aplicativo").value.trim();

    const plano =
        document.getElementById("plano").value.trim();

    const valor =
        document.getElementById("valor").value;

    const telas =
        document.getElementById("telas").value;

    const dataInicio =
        converterDataParaBanco(
            document.getElementById("dataInicio").value
        );

    const dataPagamento =
        converterDataParaBanco(
            document.getElementById("data_pagamento").value
        );

    const dataExpiracao =
        converterDataParaBanco(
            document.getElementById("data_expiracao").value
        );

    const descricao =
        document.getElementById("descricao").value.trim();


    if (
        !nome ||
        !whatsapp ||
        !usuario ||
        !aplicativo ||
        !dataPagamento ||
        !dataExpiracao
    ) {

        alert(
            "Preencha todos os campos obrigatórios."
        );

        return;
    }


    const dados = {

        name: nome,

        numero: whatsapp,

        usuario: usuario,

        aplicativo: aplicativo,

        plano: plano,

        valor:
            Number(valor || 0),

        telas:
            Number(telas || 1),

        dataInicio:
            dataInicio,

        dataPagamento:
            dataPagamento,

        dataExpiracao:
            dataExpiracao,

        descricao:
            descricao,

        periodo_meses:
            document.getElementById("periodo_meses").value

    };


    const botao =
        document.getElementById("btnSalvarCliente");


    const textoOriginal =
        botao.innerHTML;


    try {

        botao.disabled = true;

        botao.innerHTML =
            `<i class="fa-solid fa-spinner fa-spin"></i> Salvando...`;


        const url =
            clienteId
            ?
            `/api/clientes/${clienteId}`
            :
            "/api/clientes";


        const metodo =
            clienteId
            ?
            "PUT"
            :
            "POST";


        console.log(
            metodo,
            url,
            dados
        );


        const resposta =
            await fetch(
                url,
                {
                    method: metodo,

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    credentials:
                        "same-origin",

                    body:
                        JSON.stringify(dados)
                }
            );


        const resultado =
            await resposta.json();


        if (resposta.status === 401) {

            window.location.href =
                "login.html";

            return;
        }


        if (!resposta.ok) {

            throw new Error(
                resultado.erro ||
                resultado.detalhe ||
                "Erro ao salvar cliente."
            );

        }


        alert(
            clienteId
            ?
            "Cliente atualizado com sucesso!"
            :
            "Cliente cadastrado com sucesso!"
        );


        fecharModalCliente();


        await carregarClientes();


    } catch (erro) {

        console.error(
            "Erro ao salvar cliente:",
            erro
        );


        alert(
            erro.message ||
            "Erro ao salvar cliente."
        );


    } finally {

        botao.disabled = false;

        botao.innerHTML =
            textoOriginal;

    }

}


// =========================================================
// RENOVAR
// =========================================================

async function renovarCliente(id) {

    const cliente =
        clientes.find(item => Number(item.id) === Number(id));

    if (!cliente) return;

    const respostaMeses = prompt(
        `Renovar ${cliente.name}\nQuantos meses? (1 a 12)`,
        obterPeriodoMeses(cliente) || 1
    );

    if (respostaMeses === null) return;

    const meses = Number(respostaMeses);

    if (!Number.isInteger(meses) || meses < 1 || meses > 12) {
        alert("Informe um número de meses de 1 a 12.");
        return;
    }

    const respostaValor = prompt(
        `Valor total recebido por ${meses} ${meses === 1 ? "mês" : "meses"} (R$):`,
        formatarValor(cliente.valor)
    );

    if (respostaValor === null) return;

    // Aceita "80", "80,50", "80.50" e "1.200,00"
    const texto = respostaValor.trim();
    const valor = Number(
        texto.includes(",")
            ? texto.replace(/\./g, "").replace(",", ".")
            : texto
    );

    if (!texto || !Number.isFinite(valor) || valor < 0) {
        alert("Valor inválido.");
        return;
    }

    try {

        const resposta = await fetch(`/api/clientes/renovar/${id}`, {
            method: "PUT",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ meses, valor })
        });

        const dados = await resposta.json();

        if (resposta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!resposta.ok) {
            throw new Error(dados.erro || "Erro ao renovar cliente.");
        }

        alert(dados.mensagem || "Cliente renovado com sucesso!");

        await carregarClientes();

    } catch (erro) {

        console.error(erro);

        alert(erro.message || "Erro ao renovar cliente.");

    }

}

// =========================================================
// EXCLUIR
// =========================================================

async function excluirCliente(id) {

    const confirmar =
        confirm(
            "Tem certeza que deseja excluir este cliente?"
        );


    if (!confirmar) {
        return;
    }


    try {

        const resposta =
            await fetch(
                `/api/clientes/${id}`,
                {
                    method: "DELETE",

                    credentials:
                        "same-origin"
                }
            );


        const dados =
            await resposta.json();


        if (resposta.status === 401) {

            window.location.href =
                "login.html";

            return;
        }


        if (!resposta.ok) {

            throw new Error(
                dados.erro ||
                "Erro ao excluir cliente."
            );

        }


        alert(
            dados.mensagem ||
            "Cliente excluído com sucesso!"
        );


        await carregarClientes();


    } catch (erro) {

        console.error(erro);

        alert(
            erro.message ||
            "Erro ao excluir cliente."
        );

    }

}


// =========================================================
// WHATSAPP
// =========================================================

function abrirWhats(numero) {

    if (!numero) {

        alert(
            "Este cliente não possui WhatsApp."
        );

        return;
    }


    let telefone =
        String(numero)
            .replace(/\D/g, "");


    if (
        telefone.length === 10 ||
        telefone.length === 11
    ) {

        telefone =
            "55" + telefone;

    }


    if (telefone.length < 12) {

        alert(
            "Número de WhatsApp inválido."
        );

        return;
    }


    const mensagem =
        encodeURIComponent(
            "Olá! Tudo bem?"
        );


    const url =
        `https://wa.me/${telefone}?text=${mensagem}`;


    window.open(
        url,
        "_blank"
    );

}


// =========================================================
// PERÍODO CONTRATADO
// =========================================================

// Usa o período gravado. Sem ele, calcula pelas datas,
// aceitando até 4 dias de diferença (ex.: plano de 180 dias).
function obterPeriodoMeses(cliente) {

    if (Number(cliente.periodo_meses) > 0) {
        return Number(cliente.periodo_meses);
    }

    const pagamento = criarDataLocal(cliente.dataPagamento);
    const vencimento = criarDataLocal(cliente.dataExpiracao);

    if (!pagamento || !vencimento) return null;

    for (let meses = 1; meses <= 12; meses++) {

        const ano = pagamento.getFullYear();
        const mes = pagamento.getMonth() + meses;
        const ultimoDia = new Date(ano, mes + 1, 0).getDate();
        const esperado = new Date(ano, mes, Math.min(pagamento.getDate(), ultimoDia));

        if (Math.abs(vencimento - esperado) / 86400000 <= 4.1) {
            return meses;
        }

    }

    return null;

}

// =========================================================
// STATUS
// =========================================================

function calcularStatus(cliente) {

    if (!cliente.dataExpiracao) {

        return {
            texto: "Inativo",
            classe: "status-inativo"
        };

    }


    const hoje =
        criarDataLocalHoje();


    const vencimento =
        criarDataLocal(
            cliente.dataExpiracao
        );


    if (!vencimento) {

        return {
            texto: "Inativo",
            classe: "status-inativo"
        };

    }


    hoje.setHours(0, 0, 0, 0);

    vencimento.setHours(0, 0, 0, 0);


    const diferenca =
        Math.ceil(
            (
                vencimento -
                hoje
            ) /
            (1000 * 60 * 60 * 24)
        );


    if (
        String(cliente.status || "")
            .toLowerCase() === "inativo"
    ) {

        return {
            texto: "Inativo",
            classe: "status-inativo"
        };

    }


    if (diferenca < 0) {

        return {
            texto: "Inativo",
            classe: "status-inativo"
        };

    }


    if (diferenca <= 3) {

        return {
            texto: "Vencendo",
            classe: "status-vencendo"
        };

    }


    return {
        texto: "Ativo",
        classe: "status-ativo"
    };

}


// =========================================================
// DATAS
// =========================================================

function converterDataParaBanco(valor) {

    if (!valor) {
        return "";
    }


    const texto =
        valor.trim();


    if (
        /^\d{4}-\d{2}-\d{2}$/.test(texto)
    ) {

        return texto;

    }


    if (
        /^\d{2}\/\d{2}\/\d{4}$/.test(texto)
    ) {

        const [dia, mes, ano] =
            texto.split("/");


        return `${ano}-${mes}-${dia}`;

    }


    return "";

}


function preencherDataTexto(id, valor) {

    const elemento =
        document.getElementById(id);


    if (!elemento) {
        return;
    }


    if (!valor) {

        elemento.value = "";

        return;
    }


    const texto =
        String(valor)
            .split("T")[0];


    if (
        /^\d{4}-\d{2}-\d{2}$/.test(texto)
    ) {

        const [ano, mes, dia] =
            texto.split("-");


        elemento.value =
            `${dia}/${mes}/${ano}`;

        return;
    }


    elemento.value =
        valor;

}


function formatarData(data) {

    if (!data) {
        return "-";
    }


    const texto =
        String(data)
            .split("T")[0];


    if (
        /^\d{4}-\d{2}-\d{2}$/.test(texto)
    ) {

        const [ano, mes, dia] =
            texto.split("-");


        return `${dia}/${mes}/${ano}`;

    }


    return String(data);

}


function criarDataLocal(valor) {

    if (!valor) {
        return null;
    }


    const texto =
        String(valor)
            .split("T")[0];


    if (
        /^\d{4}-\d{2}-\d{2}$/.test(texto)
    ) {

        const [ano, mes, dia] =
            texto.split("-");


        return new Date(
            Number(ano),
            Number(mes) - 1,
            Number(dia)
        );

    }


    const data =
        new Date(valor);


    return isNaN(data.getTime())
        ? null
        : data;

}


function criarDataLocalHoje() {

    const hoje =
        new Date();


    return new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate()
    );

}


// =========================================================
// VALOR
// =========================================================

function formatarValor(valor) {

    return Number(
        valor || 0
    ).toLocaleString(
        "pt-BR",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );

}


// =========================================================
// ESCAPAR HTML
// =========================================================

function escaparHTML(valor) {

    if (
        valor === null ||
        valor === undefined
    ) {

        return "";

    }


    return String(valor)

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


// =========================================================
// EVENTOS
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const formulario =
            document.getElementById("formCliente");


        if (formulario) {

            formulario.addEventListener(
                "submit",
                salvarCliente
            );

        }


        const fechar =
            document.getElementById("fecharModal");

        if (fechar) {

            fechar.addEventListener(
                "click",
                fecharModalCliente
            );

        }


        const fecharX =
            document.getElementById("fecharModalX");

        if (fecharX) {

            fecharX.addEventListener(
                "click",
                fecharModalCliente
            );

        }


        const modal =
            document.getElementById("modalCliente");


        if (modal) {

            modal.addEventListener(
                "click",
                event => {

                    if (
                        event.target === modal
                    ) {

                        fecharModalCliente();

                    }

                }
            );

        }


        document.addEventListener(
            "input",
            event => {

                if (
                    event.target &&
                    event.target.id ===
                    "pesquisaCliente"
                ) {

                    aplicarPesquisa();

                }

            }
        );

        document.addEventListener("change", event => {
            if (event.target && [
                "filtroStatusCliente",
                "filtroPlanoCliente",
                "filtroAppCliente",
                "ordenarClientes"
            ].includes(event.target.id)) {
                aplicarPesquisa();
            }
        });

        document.addEventListener("click", event => {
            if (event.target.closest("#limparFiltrosClientes")) {
                limparFiltrosClientes();
            }
        });


        // Mudou uma data: volta a calcular o período pelas datas
        ["data_pagamento", "data_expiracao", "calendarioPagamento", "calendarioExpiracao"]
            .forEach(id => {
                const campo = document.getElementById(id);
                const zerar = () => {
                    document.getElementById("periodo_meses").value = "";
                };
                campo?.addEventListener("input", zerar);
                campo?.addEventListener("change", zerar);
            });

        // Calendário de cadastro

        configurarCalendario(
            "calendarioInicio",
            "dataInicio"
        );


        configurarCalendario(
            "calendarioPagamento",
            "data_pagamento"
        );


        configurarCalendario(
            "calendarioExpiracao",
            "data_expiracao"
        );

    }
);


// =========================================================
// CALENDÁRIOS
// =========================================================

function configurarCalendario(
    calendarioId,
    campoId
) {

    const calendario =
        document.getElementById(calendarioId);


    const campo =
        document.getElementById(campoId);


    if (!calendario || !campo) {
        return;
    }


    calendario.addEventListener(
        "change",
        () => {

            if (!calendario.value) {
                return;
            }


            const [ano, mes, dia] =
                calendario.value.split("-");


            campo.value =
                `${dia}/${mes}/${ano}`;

        }
    );

}


// =========================================================
// EXPORTAR
// =========================================================

window.carregarClientes =
    carregarClientes;

window.renderizarClientes =
    renderizarClientes;

window.abrirModalNovoCliente =
    abrirModalNovoCliente;

window.fecharModalCliente =
    fecharModalCliente;

window.editarCliente =
    editarCliente;

window.salvarCliente =
    salvarCliente;

window.renovarCliente =
    renovarCliente;

window.excluirCliente =
    excluirCliente;

window.abrirWhats =
    abrirWhats;

window.aplicarPesquisa =
    aplicarPesquisa;






