console.log("NAVEGAÇÃO JS CARREGADO");


// =========================================================
// NAVEGAÇÃO
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const menu =
            document.querySelectorAll(".menu li");

        const pagina =
            document.getElementById("pagina");

        const titulo =
            document.getElementById("tituloPagina");


        if (!pagina) {

            console.error(
                "Elemento #pagina não encontrado."
            );

            return;

        }


        menu.forEach(item => {

            item.addEventListener(
                "click",
                async () => {

                    const paginaNome =
                        item.dataset.page;


                    if (!paginaNome) {
                        return;
                    }


                    // Remover ativo dos outros menus

                    menu.forEach(outro => {

                        outro.classList.remove(
                            "active"
                        );

                    });


                    // Ativar item atual

                    item.classList.add(
                        "active"
                    );


                    await carregarPagina(
                        paginaNome,
                        pagina,
                        titulo
                    );

                }
            );

        });


        // =====================================================
        // ABRIR DASHBOARD AO ENTRAR
        // =====================================================

        const itemDashboard =
            document.querySelector(
                '.menu li[data-page="dashboard"]'
            );


        if (itemDashboard) {

            itemDashboard.classList.add(
                "active"
            );

        }


        carregarPagina(
            "dashboard",
            pagina,
            titulo
        );

    }
);


// =========================================================
// CARREGAR PÁGINA
// =========================================================

async function carregarPagina(
    nome,
    pagina,
    titulo
) {

    if (!pagina) {
        return;
    }


    // =====================================================
    // LIMPAR PÁGINA ANTERIOR
    // =====================================================

    pagina.innerHTML = "";


// =========================================================
// DASHBOARD
// =========================================================

if (nome === "dashboard") {

    if (titulo) {
        titulo.textContent = "Dashboard";
    }

    pagina.innerHTML = `

        <section class="dashboard-container">

            <div class="dashboard-boas-vindas">
                <div>
                    <span class="dashboard-eyebrow">VISÃO GERAL</span>
                    <h2>Seu negócio em um só lugar</h2>
                    <p>Acompanhe clientes, vencimentos e novos cadastros.</p>
                </div>

                <div class="dashboard-atualizacao">
                    <i class="fa-regular fa-clock"></i>
                    Atualizado automaticamente
                </div>
            </div>

            <section class="dashboard-kpis" id="dashboardCards">

                

                <article class="dashboard-kpi kpi-total">
                    <div class="kpi-topo">
                        <span>Total de clientes</span>
                        <i class="fa-solid fa-users"></i>
                    </div>
                    <strong id="total">—</strong>
                    <small>Base cadastrada</small>
                 </article>



                <article class="dashboard-kpi kpi-ativos">
                    <div class="kpi-topo">
                        <span>Clientes ativos</span>
                        <i class="fa-solid fa-circle-check"></i>
                    </div>
                    <strong id="ativos">—</strong>
                    <small>Dentro do período</small>
                </article>

                <article class="dashboard-kpi kpi-vencendo">
                    <div class="kpi-topo">
                        <span>Vencem em até 3 dias</span>
                        <i class="fa-solid fa-hourglass-half"></i>
                    </div>
                    <strong id="vencendo">—</strong>
                    <small>Precisam de atenção</small>
                </article>

                <article class="dashboard-kpi kpi-inativos">
                    <div class="kpi-topo">
                        <span>Inativos</span>
                        <i class="fa-solid fa-user-slash"></i>
                    </div>
                    <strong id="inativos">—</strong>
                    <small>Marcados como inativos</small>
                </article>

            </section>

            <section class="dashboard-destaques">

                <article class="dashboard-mini-card">
                    <div class="mini-icone">
                        <i class="fa-solid fa-user-plus"></i>
                    </div>
                    <div>
                        <span>Novos hoje</span>
                        <strong id="novosHoje">—</strong>
                    </div>
                </article>

                <article class="dashboard-mini-card">
                    <div class="mini-icone">
                        <i class="fa-solid fa-calendar-plus"></i>
                    </div>
                    <div>
                        <span>Novos neste mês</span>
                        <strong id="novosMes">—</strong>
                    </div>
                </article>

                <article class="dashboard-mini-card">
                    <div class="mini-icone">
                        <i class="fa-solid fa-wallet"></i>
                    </div>
                    <div>
                        <span>Valor mensal dos ativos</span>
                        <strong id="mensal">R$ —</strong>
                    </div>
                </article>

            </section>

            <section class="dashboard-grid">

                <article class="dashboard-panel">

                    <div class="painel-cabecalho">
                        <div>
                            <span class="painel-legenda">CRESCIMENTO</span>
                            <h3>Novos cadastros</h3>
                            <p>Últimos 12 meses</p>
                        </div>

                        <span class="painel-icone">
                            <i class="fa-solid fa-chart-column"></i>
                        </span>
                    </div>

                    <div id="graficoCadastros" class="grafico-cadastros"></div>

                </article>

                <article class="dashboard-panel">

                    <div class="painel-cabecalho">
                        <div>
                            <span class="painel-legenda">CARTEIRA</span>
                            <h3>Distribuição de clientes</h3>
                            <p>Por situação atual</p>
                        </div>

                        <span class="painel-icone">
                            <i class="fa-solid fa-chart-pie"></i>
                        </span>
                    </div>

                    <div id="distribuicaoClientes" class="distribuicao-clientes"></div>

                    <div class="distribuicao-legenda">
                        <span><i class="legenda-ativo"></i> Ativos</span>
                        <span><i class="legenda-inativo"></i> Inativos</span>
                    </div>

                </article>

            </section>

            <section class="dashboard-panel painel-recentes">

                <div class="painel-cabecalho">
                    <div>
                        <span class="painel-legenda">ATIVIDADE</span>
                        <h3>Cadastros recentes</h3>
                        <p>Os últimos clientes adicionados</p>
                    </div>

                    <span class="painel-icone">
                        <i class="fa-solid fa-clock-rotate-left"></i>
                    </span>
                </div>

                <div id="listaRecentes" class="lista-recentes">
                    <div class="dashboard-carregando">
                        Carregando informações...
                    </div>
                </div>

            </section>

            <p id="dashboardErro" class="dashboard-erro" hidden></p>

        </section>

    `;

    if (typeof iniciarDashboard === "function") {
        await iniciarDashboard();
    } else {
        console.error("iniciarDashboard não encontrada.");
    }

    return;
}


    // =====================================================
    // CLIENTES
    // =====================================================

    if (nome === "clientes") {

        if (titulo) {
            titulo.textContent =
                "Clientes";
        }


        pagina.innerHTML = `

            <section class="clientes-container">

                <div class="topo-clientes">

                    <h2>
                        Clientes
                    </h2>

                    <button
                        type="button"
                        id="novoCliente"
                    >

                        <i class="fa-solid fa-plus"></i>

                        Novo Cliente

                    </button>

                </div>


                <div class="pesquisa-clientes">

                    <input
                        type="text"
                        id="pesquisaCliente"
                        placeholder="Pesquisar por nome, WhatsApp ou usuário..."
                        autocomplete="off"
                    >

                </div>

                <div class="filtros-clientes">
                    <label>
                        <span>Status</span>
                        <select id="filtroStatusCliente">
                            <option value="todos">Todos os status</option>
                            <option value="ativo">Ativos</option>
                            <option value="vencendo">Vencendo</option>
                            <option value="inativo">Inativos</option>
                            <option value="multimeses">Pagam mais de 1 mês</option>
                        </select>
                    </label>

                    <label>
                        <span>Aplicativo</span>
                        <select id="filtroAppCliente">
                            <option value="">Todos os aplicativos</option>
                        </select>
                    </label>

                    <label>
                        <span>Plano</span>
                        <select id="filtroPlanoCliente">
                            <option value="">Todos os planos</option>
                        </select>
                    </label>

                    <label>
                        <span>Ordenar por</span>
                        <select id="ordenarClientes">
                            <option value="nome">Nome (A–Z)</option>
                            <option value="cadastro_desc">Cadastro (mais recente)</option>
                            <option value="cadastro_asc">Cadastro (mais antigo)</option>
                            <option value="vencimento_asc">Vencimento (mais próximo)</option>
                            <option value="vencimento_desc">Vencimento (mais distante)</option>
                        </select>
                    </label>

                    <button type="button" id="limparFiltrosClientes">
                        <i class="fa-solid fa-rotate-left"></i> Limpar filtros
                    </button>
                </div>

                <div class="resumo-lista-clientes" id="resumoListaClientes"></div>

                <div
                    id="listaClientes"
                    class="lista-clientes"
                ></div>

            </section>

        `;


        // =================================================
        // NOVO CLIENTE
        // =================================================

        const novoCliente =
            document.getElementById(
                "novoCliente"
            );


        if (novoCliente) {

            novoCliente.addEventListener(
                "click",
                () => {

                    if (
                        typeof abrirModalNovoCliente ===
                        "function"
                    ) {

                        abrirModalNovoCliente();

                    } else {

                        console.error(
                            "abrirModalNovoCliente não encontrada."
                        );

                    }

                }
            );

        }


        // =================================================
        // CARREGAR CLIENTES
        // =================================================

        if (
            typeof carregarClientes ===
            "function"
        ) {

            await carregarClientes();

        } else {

            console.error(
                "carregarClientes não encontrada."
            );

        }

        return;
    }


    // =====================================================
    // VENCIMENTOS
    // =====================================================

    if (nome === "vencimentos") {

        if (titulo) {
            titulo.textContent =
                "Vencimentos";
        }


        pagina.innerHTML = `

            <section class="vencimentos-container">

                <div class="topo-vencimentos">

                    <div>

                        <h2>
                            Vencimentos
                        </h2>

                        <p>
                            Cobranças: 2 dias antes, 1 dia antes e no dia do vencimento.
                        </p>

                    </div>

                </div>


                <div id="areaCobranca"></div>

                <div
                    id="listaVencimentos"
                    class="lista-vencimentos"
                ></div>

            </section>

        `;


        if (
            typeof carregarVencimentos ===
            "function"
        ) {

            await carregarVencimentos();
            await Mensagens.montar(document.getElementById("areaCobranca"), "cobranca");

        } else {

            console.error(
                "carregarVencimentos não encontrada."
            );

        }

        return;
    }


    // =====================================================
    // FINANCEIRO
    // =====================================================

    if (nome === "financeiro") {

        if (titulo) {
            titulo.textContent =
                "Financeiro";
        }


        pagina.innerHTML = `

            <section class="financeiro-container">

                <!-- ==========================================
                     TOPO
                     ========================================== -->

                <div class="topo-financeiro">

                    <div>

                        <h2>
                            Financeiro
                        </h2>

                        <p>
                            Controle de pagamentos e receitas.
                        </p>

                    </div>


                </div>


                <!-- ==========================================
                     RESUMO FINANCEIRO
                     ========================================== -->

                <section class="financeiro-cards">

                    <div class="financeiro-card">

                        <div class="financeiro-card-icone">

                            <i class="fa-solid fa-money-bill-wave"></i>

                        </div>

                        <div>

                            <span>
                                Receita do mês
                            </span>

                            <strong id="receitaMensal">
                                R$ 0,00
                            </strong>

                        </div>

                    </div>


                    <div class="financeiro-card">

                        <div class="financeiro-card-icone">

                            <i class="fa-solid fa-users"></i>

                        </div>

                        <div>

                            <span>
                                Clientes pagantes
                            </span>

                            <strong id="clientesPagantes">
                                0
                            </strong>

                        </div>

                    </div>


                    <div class="financeiro-card">

                        <div class="financeiro-card-icone">

                            <i class="fa-solid fa-tv"></i>

                        </div>

                        <div>

                            <span>
                                Telas ativas
                            </span>

                            <strong id="totalTelas">
                                0
                            </strong>

                        </div>

                    </div>


                    <div class="financeiro-card">

                        <div class="financeiro-card-icone">

                            <i class="fa-solid fa-hand-holding-dollar"></i>

                        </div>

                        <div>

                            <span>
                                A receber
                            </span>

                            <strong id="aReceber">
                                R$ 0,00
                            </strong>

                        </div>

                    </div>

                </section>


                <!-- ==========================================
                     HISTÓRICO
                     ========================================== -->

                <section id="listaVencidos" class="financeiro-historico"></section>

                <section
                    id="listaFinanceiro"
                    class="financeiro-historico"
                ></section>


                <!-- ==========================================
                     MODAL DE PAGAMENTO
                     ========================================== -->

                <div
                    id="modalPagamento"
                    class="modal-pagamento"
                >

                    <div class="modal-pagamento-conteudo">

                        <div class="modal-pagamento-topo">

                            <div>

                                <h2>
                                    Registrar pagamento
                                </h2>

                                <p>
                                    Registre um novo pagamento recebido.
                                </p>

                            </div>


                            <button
                                type="button"
                                class="btn-fechar-pagamento"
                                onclick="fecharModalPagamento()"
                            >

                                <i class="fa-solid fa-xmark"></i>

                            </button>

                        </div>


                        <!-- CLIENTE -->

                        <div class="campo-pagamento">

                            <label for="clientePagamento">
                                Cliente
                            </label>

                            <select
                                id="clientePagamento"
                            >

                                <option value="">
                                    Selecione um cliente
                                </option>

                            </select>

                        </div>


                        <!-- VALOR -->

                        <div class="campo-pagamento">

                            <label for="valorPagamento">
                                Valor
                            </label>

                            <input
                                type="number"
                                id="valorPagamento"
                                placeholder="0,00"
                                min="0"
                                step="0.01"
                            >

                        </div>


                        <!-- DATA -->

                        <div class="campo-pagamento">

                            <label for="dataPagamento">
                                Data do pagamento
                            </label>

                            <input
                                type="date"
                                id="dataPagamento"
                            >

                        </div>


                        <!-- DESCRIÇÃO -->

                        <div class="campo-pagamento">

                            <label for="descricaoPagamento">
                                Descrição
                            </label>

                            <textarea
                                id="descricaoPagamento"
                                rows="3"
                                placeholder="Observação sobre o pagamento..."
                            ></textarea>

                        </div>


                        <!-- AÇÕES -->

                        <div class="acoes-modal-pagamento">

                            <button
                                type="button"
                                class="btn-cancelar-pagamento"
                                onclick="fecharModalPagamento()"
                            >

                                Cancelar

                            </button>


                            <button
                                type="button"
                                id="btnRegistrarPagamento"
                                class="btn-confirmar-pagamento"
                                onclick="registrarPagamento()"
                            >

                                <i class="fa-solid fa-check"></i>

                                Registrar pagamento

                            </button>

                        </div>

                    </div>

                </div>

            </section>

        `;


        // =================================================
        // ABRIR MODAL
        // =================================================

        const btnAbrirPagamento =
            document.getElementById(
                "btnAbrirPagamento"
            );


        if (btnAbrirPagamento) {

            btnAbrirPagamento.addEventListener(
                "click",
                () => {

                    if (
                        typeof abrirModalPagamento ===
                        "function"
                    ) {

                        abrirModalPagamento();

                    } else {

                        console.error(
                            "abrirModalPagamento não encontrada."
                        );

                    }

                }
            );

        }


        // =================================================
        // CARREGAR FINANCEIRO
        // =================================================

        if (
            typeof carregarFinanceiro ===
            "function"
        ) {

            await carregarFinanceiro();

        } else {

            console.error(
                "carregarFinanceiro não encontrada."
            );

        }

        return;
    }


    // =====================================================
    // CONFIGURAÇÕES
    // =====================================================

    if (nome === "marketing") {
        if (titulo) titulo.textContent = "Marketing";
        pagina.innerHTML = `<section class="config-container"><h2>Marketing</h2><div id="areaMarketing"></div><div id="areaBot"></div></section>`;
        await Mensagens.montar(document.getElementById("areaMarketing"), "marketing");
        Bot.montar(document.getElementById("areaBot"));
        return;
    }

    if (nome === "config") {

        if (titulo) {
            titulo.textContent =
                "Configurações";
        }


        pagina.innerHTML = `

            <section class="config-container">

                <h2>
                    Configurações
                </h2>

                <p>
                    Dados usados nas mensagens.
                </p>

                <div id="configPix"></div>

                <div class="msg-caixa">
                    <label>Backup dos clientes, pagamentos, aplicativos e mensagens</label>
                    <div class="msg-botoes">
                        <a class="botao-backup" href="/api/backup" download>Baixar backup</a>
                    </div>
                </div>

            </section>

        `;

        await Mensagens.pix(document.getElementById("configPix"));

        return;
    }


    // =====================================================
    // PÁGINA NÃO ENCONTRADA
    // =====================================================

    pagina.innerHTML = `

        <section class="pagina-vazia">

            <h2>
                Página não encontrada
            </h2>

        </section>

    `;

}


// =========================================================
// EXPORTAR
// =========================================================

window.carregarPagina =
    carregarPagina;







