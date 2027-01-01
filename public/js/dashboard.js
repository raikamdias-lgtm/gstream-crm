// =========================================================
// GSTREAM CRM - DASHBOARD
// =========================================================

let dashboardIntervalo = null;
let dashboardCarregando = false;


// =========================================================
// VERIFICAR SESSÃO
// =========================================================

async function verificarSessao() {
    try {
        const resposta = await fetch("/api/sessao", {
            credentials: "same-origin"
        });

        if (!resposta.ok) {
            window.location.href = "login.html";
            return false;
        }

        const dados = await resposta.json();

        if (!dados.autenticado) {
            window.location.href = "login.html";
            return false;
        }

        const usuario = document.getElementById("usuarioLogado");

        if (usuario) {
            usuario.textContent = dados.usuario || "";
        }

        return true;

    } catch (error) {
        console.error("Erro ao verificar sessão:", error);
        window.location.href = "login.html";
        return false;
    }
}


// =========================================================
// DATA ATUAL
// =========================================================

function carregarDataAtual() {
    const elemento = document.getElementById("dataHoje");

    if (elemento) {
        elemento.textContent = new Date().toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }
}


// =========================================================
// SEGURANÇA PARA HTML
// =========================================================

function escaparHTMLDashboard(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}


// =========================================================
// FORMATAR DATA
// =========================================================

function formatarDataDashboard(valor) {
    if (!valor) return "—";

    const partes = String(valor).split("T")[0].split("-");

    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    return valor;
}


// =========================================================
// ATUALIZAR NÚMEROS
// =========================================================

function atualizarNumero(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = Number(valor || 0).toLocaleString("pt-BR");
    }
}


// =========================================================
// GRÁFICO DE CADASTROS
// =========================================================

function renderizarGraficoCadastros(meses) {
    const elemento = document.getElementById("graficoCadastros");

    if (!elemento) return;

    if (!Array.isArray(meses) || meses.length === 0) {
        elemento.innerHTML =
            '<p class="dashboard-vazio">Ainda não há dados para exibir.</p>';
        return;
    }

    const maior = Math.max(
        1,
        ...meses.map(item => Number(item.total) || 0)
    );

    elemento.innerHTML = meses.map(item => {
        const total = Number(item.total) || 0;
        const altura = total === 0 ? 3 : Math.max(7, (total / maior) * 100);

        return `
            <div class="barra-mes"
                title="${escaparHTML(item.label)}: ${total} cadastro(s)">

                <div class="barra-area">
                    <span class="barra-valor">${total || ""}</span>

                    <div
                        class="barra-coluna"
                        style="height:${altura}%">
                    </div>
                </div>

                <span class="barra-label">
                    ${escaparHTML(item.label)}
                </span>

            </div>
        `;
    }).join("");
}


// =========================================================
// DISTRIBUIÇÃO DE CLIENTES
// =========================================================

function renderizarDistribuicao(dados) {
    const elemento = document.getElementById("distribuicaoClientes");

    if (!elemento) return;

    const ativos = Number(dados.ativos) || 0;
    const inativos = Number(dados.inativos) || 0;

    const total = ativos + inativos;

    if (!total) {
        elemento.innerHTML = `
            <div class="distribuicao-vazia">
                <i class="fa-solid fa-chart-pie"></i>
                <span>Nenhum cliente cadastrado ainda.</span>
            </div>
        `;
        return;
    }

    const percentualAtivos = (ativos / total) * 100;
    const percentualInativos = (inativos / total) * 100;

    elemento.innerHTML = `
        <div
            class="anel-distribuicao"
            style="
                --p-ativos:${percentualAtivos}%;
                --p-inativos:${percentualAtivos + percentualInativos}%;
            "
        >
            <div>
                <strong>${total.toLocaleString("pt-BR")}</strong>
                <span>clientes</span>
            </div>
        </div>
    `;
}


// =========================================================
// CADASTROS RECENTES
// =========================================================

function renderizarRecentes(clientes) {
    const elemento = document.getElementById("listaRecentes");

    if (!elemento) return;

    if (!Array.isArray(clientes) || clientes.length === 0) {
        elemento.innerHTML = `
            <div class="dashboard-vazio">
                Nenhum cadastro recente encontrado.
            </div>
        `;
        return;
    }

    elemento.innerHTML = clientes.map(cliente => `
        <div class="linha-recente">

            <div class="recente-avatar">
                ${escaparHTML(
                    (cliente.nome || "C").trim().charAt(0).toUpperCase()
                )}
            </div>

            <div class="recente-info">
                <strong>${escaparHTML(cliente.nome)}</strong>

                <span>
                    ${escaparHTML(
                        [cliente.aplicativo, cliente.plano]
                            .filter(Boolean)
                            .join(" • ") || "Cadastro de cliente"
                    )}
                </span>
            </div>

            <time>
                ${formatarDataDashboard(cliente.dataInicio)}
            </time>

        </div>
    `).join("");
}


// =========================================================
// CARREGAR DASHBOARD
// =========================================================

async function carregarDashboard() {
    if (dashboardCarregando) return;

    if (!document.getElementById("dashboardCards")) return;

    dashboardCarregando = true;

    try {
        const resposta = await fetch("/api/clientes/dashboard", {
            credentials: "same-origin"
        });

        if (resposta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!resposta.ok) {
            throw new Error("Não foi possível buscar os indicadores.");
        }

        const dados = await resposta.json();

        atualizarNumero("total", dados.total);
        atualizarNumero("ativos", dados.ativos);
        atualizarNumero("inativos", dados.inativos);
        atualizarNumero("vencendo", dados.vencendo);
        atualizarNumero("novosHoje", dados.novosHoje);
        atualizarNumero("novosMes", dados.novosMes);

        const mensal = document.getElementById("mensal");

        if (mensal) {
            mensal.textContent = Number(dados.mensal || 0).toLocaleString(
                "pt-BR",
                {
                    style: "currency",
                    currency: "BRL"
                }
            );
        }

        renderizarGraficoCadastros(dados.mensalidades);
        renderizarDistribuicao(dados);
        renderizarRecentes(dados.recentes);

        const erro = document.getElementById("dashboardErro");

        if (erro) {
            erro.hidden = true;
            erro.textContent = "";
        }

    } catch (error) {
        console.error("Erro dashboard:", error);

        const erro = document.getElementById("dashboardErro");

        if (erro) {
            erro.textContent =
                "Não foi possível atualizar o dashboard. Confira sua conexão e tente novamente.";

            erro.hidden = false;
        }

    } finally {
        dashboardCarregando = false;
    }
}


// =========================================================
// INICIAR DASHBOARD
// =========================================================

async function iniciarDashboard() {
    if (!document.getElementById("dashboardCards")) return;

    if (dashboardIntervalo) {
        clearInterval(dashboardIntervalo);
        dashboardIntervalo = null;
    }

    const autenticado = await verificarSessao();

    if (!autenticado) return;

    carregarDataAtual();

    await carregarDashboard();

    dashboardIntervalo = setInterval(() => {
        if (document.getElementById("dashboardCards")) {
            carregarDashboard();
        } else {
            clearInterval(dashboardIntervalo);
            dashboardIntervalo = null;
        }
    }, 60000);
}


// =========================================================
// LOGOUT
// =========================================================

const logout = document.getElementById("logout");

if (logout) {
    logout.addEventListener("click", async () => {
        try {
            await fetch("/api/logout", {
                method: "POST",
                credentials: "same-origin"
            });
        } catch (error) {
            console.error("Erro ao sair:", error);
        }

        window.location.href = "login.html";
    });
}


// =========================================================
// DISPONIBILIZAR FUNÇÕES
// =========================================================

window.iniciarDashboard = iniciarDashboard;
window.carregarDashboard = carregarDashboard;
