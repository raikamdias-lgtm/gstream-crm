const db = require("../database/db");


// =========================================================
// FORMATAR DATA
// =========================================================

function formatarDataSemFuso(data) {

    const ano =
        data.getFullYear();

    const mes =
        String(
            data.getMonth() + 1
        ).padStart(2, "0");

    const dia =
        String(
            data.getDate()
        ).padStart(2, "0");


    return `${ano}-${mes}-${dia}`;

}


// =========================================================
// DATAS DA RENOVAÇÃO
// =========================================================

function hojeEmManaus() {

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Manaus",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

}

// 31/01 + 1 mês = último dia de fevereiro (e não março)
function somarMeses(dataISO, meses) {

    const [ano, mes, dia] = dataISO.split("-").map(Number);

    const ultimoDia = new Date(ano, mes - 1 + meses + 1, 0).getDate();

    return formatarDataSemFuso(
        new Date(ano, mes - 1 + meses, Math.min(dia, ultimoDia))
    );

}

function lerPeriodo(valor) {

    const meses = Number(valor);

    return Number.isInteger(meses) && meses >= 1 && meses <= 12
        ? meses
        : null;

}

// Valor por mês: quem paga 3 meses de uma vez conta um terço
function valorMensal(cliente) {

    let meses = Number(cliente.periodo_meses);

    if (!meses) {
        const dias =
            (Date.parse(cliente.dataExpiracao) - Date.parse(cliente.dataPagamento))
            / 86400000;
        meses = Math.round(dias / 30.44) || 1;
    }

    return (Number(cliente.valor) || 0) / Math.min(Math.max(meses, 1), 12);

}

// =========================================================
// CONTROLLER
// =========================================================

const clienteController = {


    // =====================================================
    // DASHBOARD
    // =====================================================

    async dashboard(req, res) {
        try {
            const resultado = await db.execute(`
                SELECT
                    id,
                    name,
                    aplicativo,
                    plano,
                    valor,
                    status,
                    periodo_meses,
                    dataPagamento,
                    dataInicio,
                    dataExpiracao
                FROM clientes
            `);

            const clientes = resultado.rows || [];

            const partesHoje = new Intl.DateTimeFormat("en-CA", {
                timeZone: "America/Manaus",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).formatToParts(new Date());

            const ano = partesHoje.find(p => p.type === "year").value;
            const mes = partesHoje.find(p => p.type === "month").value;
            const dia = partesHoje.find(p => p.type === "day").value;

            const hojeISO = `${ano}-${mes}-${dia}`;
            const hoje = new Date(`${hojeISO}T00:00:00`);
            const inicioMes = `${ano}-${mes}-01`;

            function dataISO(valor) {
                if (!valor) return null;

                const texto = String(valor).trim().split("T")[0];

                if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
                    return texto;
                }

                const brasileira = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

                if (brasileira) {
                    return `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}`;
                }

                return null;
            }

            let ativos = 0;
            let inativos = 0;
            let vencendo = 0;
            let novosHoje = 0;
            let novosMes = 0;
            let mensal = 0;

            const meses = [];


            for (let i = 11; i >= 0; i--) {
                const data = new Date(
                    hoje.getFullYear(),
                    hoje.getMonth() - i,
                    1
                );

                const chave =
                    `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;

                meses.push({
                    mes: chave,
                    label: data.toLocaleDateString("pt-BR", {
                        month: "short"
                    }).replace(".", ""),
                    total: 0
                });
            }

            const mapaMeses = new Map(
                meses.map(item => [item.mes, item])
            );



clientes.forEach(cliente => {
    const status = String(cliente.status || "ativo")
        .trim()
        .toLowerCase();

    const vencimento = dataISO(cliente.dataExpiracao);
    const cadastro = dataISO(cliente.dataInicio);

    let diferenca = null;

    if (vencimento) {
        diferenca = Math.round(
            (
                new Date(`${vencimento}T00:00:00`) - hoje
            ) / 86400000
        );
    }

    // 1. INATIVOS: marcados como inativos ou vencidos
    if (
        status === "inativo" ||
        !vencimento ||
        diferenca < 0
    ) {
        inativos++;

    // 2. VENCENDO: vencimento entre hoje e os próximos 3 dias
    } else if (diferenca <= 3) {
        vencendo++;
        mensal += valorMensal(cliente);

    // 3. ATIVOS: vencimento superior a 3 dias
    } else {
        ativos++;
        mensal += valorMensal(cliente);
    }

    // CONTAGEM DE CADASTROS
    if (cadastro) {
        if (cadastro === hojeISO) {
            novosHoje++;
        }

        if (cadastro >= inicioMes && cadastro <= hojeISO) {
            novosMes++;
        }

        const chaveMes = cadastro.slice(0, 7);

        if (mapaMeses.has(chaveMes)) {
            mapaMeses.get(chaveMes).total++;
        }
    }
});


            const recentes = clientes
                .filter(cliente => dataISO(cliente.dataInicio))
                .sort((a, b) => {
                    return (
                        dataISO(b.dataInicio).localeCompare(
                            dataISO(a.dataInicio)
                        ) || Number(b.id) - Number(a.id)
                    );
                })
                .slice(0, 6)
                .map(cliente => ({
                    id: cliente.id,
                    nome: cliente.name || "Cliente",
                    aplicativo: cliente.aplicativo || "",
                    plano: cliente.plano || "",
                    dataInicio: dataISO(cliente.dataInicio)
                }));

            res.json({
                total: clientes.length,
                ativos,
                inativos,
                vencendo,
                novosHoje,
                novosMes,
                mensal,
                mensalidades: meses,
                recentes
            });

        } catch (error) {
            console.error("Erro no dashboard:", error);

            res.status(500).json({
                erro: "Erro ao carregar dashboard.",
                detalhe: error.message
            });
        }
    },

    async listar(req, res) {

        try {

            const { busca } =
                req.query;


            let sql =
                `SELECT * FROM clientes`;

            let args = [];


            if (busca) {

                sql += `
                    WHERE
                        name LIKE ?
                        OR numero LIKE ?
                        OR usuario LIKE ?
                        OR aplicativo LIKE ?
                        OR plano LIKE ?
                `;


                const termo =
                    `%${busca}%`;


                args = [
                    termo,
                    termo,
                    termo,
                    termo,
                    termo
                ];

            }


            sql +=
                ` ORDER BY id DESC`;


            const resultado =
                await db.execute({
                    sql,
                    args
                });


            res.json(
                resultado.rows
            );


        } catch (error) {

            console.error(
                "Erro ao listar:",
                error
            );


            res.status(500).json({

                erro:
                    "Erro ao listar clientes.",

                detalhe:
                    error.message

            });

        }

    },


    // =====================================================
    // BUSCAR
    // =====================================================

    async buscar(req, res) {

        try {

            const { id } =
                req.params;


            const resultado =
                await db.execute({

                    sql: `
                        SELECT *
                        FROM clientes
                        WHERE id = ?
                    `,

                    args: [id]

                });


            if (
                resultado.rows.length === 0
            ) {

                return res.status(404).json({

                    erro:
                        "Cliente não encontrado."

                });

            }


            res.json(
                resultado.rows[0]
            );


        } catch (error) {

            console.error(
                "Erro ao buscar cliente:",
                error
            );


            res.status(500).json({

                erro:
                    "Erro ao buscar cliente.",

                detalhe:
                    error.message

            });

        }

    },


    // =====================================================
    // CADASTRAR
    // =====================================================

    async cadastrar(req, res) {

        try {

            const {

                name,
                numero,
                usuario,
                aplicativo,
                plano,
                valor,
                telas,
                dataInicio,
                dataPagamento,
                dataExpiracao,
                descricao,
                periodo_meses

            } = req.body;


            if (
                !name ||
                !numero ||
                !usuario ||
                !aplicativo ||
                !dataPagamento ||
                !dataExpiracao
            ) {

                return res.status(400).json({

                    erro:
                        "Preencha todos os campos obrigatórios."

                });

            }


            const comandos = [{

                sql: `
                    INSERT INTO clientes
                    (
                        name,
                        numero,
                        usuario,
                        aplicativo,
                        plano,
                        valor,
                        telas,
                        dataInicio,
                        dataPagamento,
                        dataExpiracao,
                        descricao,
                        periodo_meses,
                        status
                    )
                    VALUES
                    (
                        ?, ?, ?, ?, ?, ?,
                        ?, ?, ?, ?, ?, ?, 'ativo'
                    )
                `,

                args: [

                    name,

                    numero,

                    usuario,

                    aplicativo,

                    plano || "",

                    Number(valor || 0),

                    Number(telas || 1),

                    dataInicio || dataPagamento,

                    dataPagamento,

                    dataExpiracao,

                    descricao || "",

                    lerPeriodo(periodo_meses)

                ]

            }];

            // Primeiro pagamento entra no histórico junto com o cliente
            if (Number(valor) > 0) {

                const dias =
                    (Date.parse(dataExpiracao) - Date.parse(dataPagamento))
                    / 86400000;

                comandos.push({
                    sql: `
                        INSERT INTO pagamentos
                        (cliente_id, valor, data_pagamento,
                         competencia, status, descricao, meses)
                        VALUES (last_insert_rowid(), ?, ?, ?, 'pago', ?, ?)
                    `,
                    args: [
                        Number(valor),
                        dataPagamento,
                        dataPagamento.substring(0, 7),
                        "Cadastro do cliente",
                        lerPeriodo(periodo_meses) || lerPeriodo(Math.round(dias / 30.44))
                    ]
                });

            }

            await db.batch(comandos, "write");


            res.status(201).json({

                sucesso:
                    true,

                mensagem:
                    "Cliente cadastrado com sucesso."

            });


        } catch (error) {

            console.error(
                "Erro ao cadastrar cliente:",
                error
            );


            res.status(500).json({

                erro:
                    "Erro ao cadastrar cliente.",

                detalhe:
                    error.message

            });

        }

    },


    // =====================================================
    // ATUALIZAR
    // =====================================================

    async atualizar(req, res) {

        try {

            const { id } =
                req.params;


            const {

                name,
                numero,
                usuario,
                aplicativo,
                plano,
                valor,
                telas,
                dataInicio,
                dataPagamento,
                dataExpiracao,
                descricao,
                periodo_meses

            } = req.body;


            const cliente =
                await db.execute({

                    sql: `
                        SELECT id
                        FROM clientes
                        WHERE id = ?
                    `,

                    args: [id]

                });


            if (
                cliente.rows.length === 0
            ) {

                return res.status(404).json({

                    erro:
                        "Cliente não encontrado."

                });

            }


            await db.execute({

                sql: `
                    UPDATE clientes

                    SET
                        name = ?,
                        numero = ?,
                        usuario = ?,
                        aplicativo = ?,
                        plano = ?,
                        valor = ?,
                        telas = ?,
                        dataInicio = ?,
                        dataPagamento = ?,
                        dataExpiracao = ?,
                        descricao = ?,
                        periodo_meses = ?

                    WHERE id = ?
                `,

                args: [

                    name,

                    numero,

                    usuario,

                    aplicativo,

                    plano || "",

                    Number(valor || 0),

                    Number(telas || 1),

                    dataInicio || dataPagamento,

                    dataPagamento,

                    dataExpiracao,

                    descricao || "",

                    lerPeriodo(periodo_meses),

                    id

                ]

            });


            res.json({

                sucesso:
                    true,

                mensagem:
                    "Cliente atualizado com sucesso."

            });


        } catch (error) {

            console.error(
                "ERRO AO ATUALIZAR CLIENTE:",
                error
            );


            res.status(500).json({

                erro:
                    "Erro ao atualizar cliente.",

                detalhe:
                    error.message

            });

        }

    },


    // =====================================================
    // RENOVAR
    // =====================================================

    async renovar(req, res) {

        try {

            const { id } = req.params;
            const corpo = req.body || {};

            const resultado = await db.execute({
                sql: "SELECT * FROM clientes WHERE id = ?",
                args: [id]
            });

            if (resultado.rows.length === 0) {
                return res.status(404).json({
                    erro: "Cliente não encontrado."
                });
            }

            const cliente = resultado.rows[0];

            const meses = lerPeriodo(corpo.meses ?? 1);
            const valor = Number(corpo.valor ?? cliente.valor ?? 0);

            if (!meses || !Number.isFinite(valor) || valor < 0) {
                return res.status(400).json({
                    erro: "Informe de 1 a 12 meses e um valor válido."
                });
            }

            const dataPagamento = hojeEmManaus();

            const vencimentoAtual =
                String(cliente.dataExpiracao || "").split("T")[0];

            // Pagou adiantado: soma a partir do vencimento atual
            const dataBase =
                /^\d{4}-\d{2}-\d{2}$/.test(vencimentoAtual) &&
                vencimentoAtual > dataPagamento
                    ? vencimentoAtual
                    : dataPagamento;

            const novaExpiracao = somarMeses(dataBase, meses);

            // As duas gravações acontecem juntas, ou nenhuma
            await db.batch([
                {
                    sql: `
                        UPDATE clientes
                        SET dataPagamento = ?,
                            dataExpiracao = ?,
                            valor = ?,
                            periodo_meses = ?,
                            status = 'ativo'
                        WHERE id = ?
                    `,
                    args: [dataPagamento, novaExpiracao, valor, meses, id]
                },
                {
                    sql: `
                        INSERT INTO pagamentos
                        (cliente_id, valor, data_pagamento,
                         competencia, status, descricao, meses)
                        VALUES (?, ?, ?, ?, 'pago', ?, ?)
                    `,
                    args: [
                        id,
                        valor,
                        dataPagamento,
                        dataPagamento.substring(0, 7),
                        "Renovação de plano",
                        meses
                    ]
                }
            ], "write");

            res.json({
                sucesso: true,
                novaData: novaExpiracao,
                mensagem: "Cliente renovado com sucesso."
            });

        } catch (error) {

            console.error("Erro ao renovar:", error);

            res.status(500).json({
                erro: "Erro ao renovar cliente.",
                detalhe: error.message
            });

        }

    },

    // =====================================================
    // EXCLUIR
    // =====================================================

    async excluir(req, res) {

        try {

            const { id } =
                req.params;


            await db.execute({

                sql: `
                    DELETE FROM clientes
                    WHERE id = ?
                `,

                args: [id]

            });


            res.json({

                sucesso:
                    true,

                mensagem:
                    "Cliente excluído com sucesso."

            });


        } catch (error) {

            console.error(
                "Erro ao excluir:",
                error
            );


            res.status(500).json({

                erro:
                    "Erro ao excluir cliente.",

                detalhe:
                    error.message

            });

        }

    },

};


module.exports =
    clienteController;

