// [FLUXO] Dados iniciais (Seed) para demonstração imediata na bancada
const categoriasIniciais = [
  { id: 1, nome: "PERIFÉRICOS", registradoEm: new Date().toISOString() },
  { id: 2, nome: "HARDWARES", registradoEm: new Date().toISOString() },
  { id: 3, nome: "CONSOLES", registradoEm: new Date().toISOString() },
  { id: 4, nome: "MOBILIARIO", registradoEm: new Date().toISOString() },
  { id: 5, nome: "COMPUTADORES", registradoEm: new Date().toISOString() },
  { id: 6, nome: "AUDIO", registradoEm: new Date().toISOString() },
  { id: 7, nome: "CONECTIVIDADE", registradoEm: new Date().toISOString() },
  { id: 8, nome: "ENERGIA", registradoEm: new Date().toISOString() }
];

const movimentacoesIniciais = [
  { produtoId: 1, produto: "CONTROLE XBOX SERIES", tipo: "ENTRADA", quantidade: 30, data: new Date().toISOString() },
  { produtoId: 2, produto: "HEADSET COM MICROFONE", tipo: "ENTRADA", quantidade: 50, data: new Date().toISOString() },
  { produtoId: 3, produto: "PLACA DE VIDEO NVIDIA RTX5060", tipo: "ENTRADA", quantidade: 5, data: new Date().toISOString() }
];

const produtosIniciais = [
  {
    id: 1,
    produto: "CONTROLE XBOX SERIES",
    categoriaId: 1,
    categoriaNome: "PERIFÉRICOS",
    quantidade: 30,
    estoqueMinimo: 10,
    precoUnitario: 450.00,
    registradoEm: new Date().toISOString()
  },
  {
    id: 2,
    produto: "HEADSET COM MICROFONE",
    categoriaId: 1,
    categoriaNome: "PERIFÉRICOS",
    quantidade: 50,
    estoqueMinimo: 10,
    precoUnitario: 200.00,
    registradoEm: new Date().toISOString()
  },
  {
    id: 3,
    produto: "PLACA DE VIDEO NVIDIA RTX5060",
    categoriaId: 2,
    categoriaNome: "HARDWARES",
    quantidade: 5,
    estoqueMinimo: 3,
    precoUnitario: 3300.00,
    registradoEm: new Date().toISOString()
  }
];

let categorias = structuredClone(categoriasIniciais);                                   // [FLUXO] Armazenamento em memória
let produtos = structuredClone(produtosIniciais);
let historicoMovimentacoes = structuredClone(movimentacoesIniciais);                                       // [FLUXO] Armazenamento em memória

// [TRANSF] Regra para obter o menor ID disponível no cadastro
function obterMenorIdDisponivel(lista) {
  let id = 1;                                                                           // [TRANSF] Inicialização do contador
  while (lista.some(item => item.id === id)) {                                          // [TRANSF] Verifica disponibilidade
    id++;                                                                               // [TRANSF] Incrementa para testar próximo ID
  }
  return id;                                                                            // [FLUXO] Retorno do ID calculado
}

// [TRANSF] Enriquecimento dinâmico do status de saúde do estoque
function formatarProdutoComStatus(item) {
  const valorEmEstoque = Number((item.quantidade * item.precoUnitario).toFixed(2));
  const statusEstoque = item.quantidade === 0
    ? "ESGOTADO"
    : item.quantidade <= item.estoqueMinimo
      ? "ESTOQUE_BAIXO"
      : "ESTOQUE_OK";

  return {
    ...item,
    valorEmEstoque,
    statusEstoque
  };
}

const authcontroller = {
  // ==========================================
  // SUPORTE À DEMONSTRAÇÃO & DASHBOARD
  // ==========================================
  resetarDemo: (req, res) => {                                                          // [TRANSF] Restaura estado inicial em memória
    categorias = structuredClone(categoriasIniciais);
    produtos = structuredClone(produtosIniciais);
    res.status(200).json({
      mensagem: "Base em memória restaurada com sucesso para o cenário inicial!",
      totalCategorias: categorias.length,
      totalProdutos: produtos.length
    });
  },

  dashboard: (req, res, next) => {                                                      // [TRANSF] Consolida KPIs financeiros e alertas
    try {
      const produtosEnriquecidos = produtos.map(formatarProdutoComStatus);
      const valorTotalImobilizado = produtosEnriquecidos.reduce((acc, p) => acc + p.valorEmEstoque, 0);
      const itensCriticos = produtosEnriquecidos.filter(p => p.statusEstoque !== "ESTOQUE_OK");

      res.status(200).json({
        indicadores: {
          totalCategorias: categorias.length,
          totalProdutos: produtos.length,
          valorTotalImobilizado: Number(valorTotalImobilizado.toFixed(2)),
          qtdItensCriticos: itensCriticos.length
        },
        alertasReposicao: itensCriticos
      });
    } catch (erro) {                                                                   // [ERRO] Captura de exceção
      next(erro);
    }
  },

  analyticsMovimentacoes: (req, res, next) => {
    try {
      const movimentacaoGeral = produtos.map(p => {
        const entradas = historicoMovimentacoes.filter(m => m.produtoId === p.id && m.tipo === "ENTRADA").reduce((acc, m) => acc + m.quantidade, 0);
        const saidas = historicoMovimentacoes.filter(m => m.produtoId === p.id && m.tipo === "SAIDA").reduce((acc, m) => acc + m.quantidade, 0);
        return { id: p.id, produto: p.produto, entradas, saidas, saldoAtual: p.quantidade };
      });
      const rankingVendas = [...movimentacaoGeral].sort((a, b) => b.saidas - a.saidas);
      res.status(200).json({ movimentacaoGeral, maisVendido: rankingVendas[0] || null, menosVendido: rankingVendas[rankingVendas.length - 1] || null, rankingVendas });
    } catch (erro) { next(erro); }
  },

  // ==========================================
  // ENTIDADE 1: CATEGORIAS
  // ==========================================
  cadastrarCategoria: (req, res, next) => {
    try {
      const { nome } = req.body;                                                        // [FLUXO] Entrada de dados
      const duplicada = categorias.some(c => c.nome === nome);
      if (duplicada) {                                                                  // [ERRO] Bloqueio de categoria duplicada
        return res.status(409).json({
          status: "CONFLITO",
          mensagem: `A categoria '${nome}' já está cadastrada.`
        });
      }

      const novaCategoria = {                                                           // [TRANSF] Construção do objeto
        id: obterMenorIdDisponivel(categorias),
        nome,
        registradoEm: new Date().toISOString()
      };
      categorias.push(novaCategoria);                                                   // [FLUXO] Escrita na memória
      res.status(201).json({                                                            // [FLUXO] Retorno HTTP 201
        mensagem: "Categoria cadastrada com sucesso!",
        categoria: novaCategoria
      });
    } catch (erro) {
      next(erro);
    }
  },

  listarCategorias: (req, res, next) => {
    try {
      res.status(200).json({                                                            // [FLUXO] Leitura da fonte de dados
        total: categorias.length,
        categorias
      });
    } catch (erro) {
      next(erro);
    }
  },

  buscarCategoriaPorId: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);                                               // [FLUXO] Entrada de parâmetro
      const categoria = categorias.find(c => c.id === id);                              // [FLUXO] Busca na memória
      if (!categoria) {                                                                 // [ERRO] Validação de existência
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Categoria não encontrada."
        });
      }
      res.status(200).json(categoria);                                                  // [FLUXO] Saída HTTP 200
    } catch (erro) {
      next(erro);
    }
  },

  atualizarCategoria: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const { nome } = req.body;
      const item = categorias.find(c => c.id === id);
      if (!item) {                                                                      // [ERRO] Validação de existência
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Categoria não encontrada."
        });
      }
      if (nome !== undefined) {
        item.nome = nome;                                                               // [TRANSF] Atualização parcial
        item.atualizadoEm = new Date().toISOString();
        // [TRANSF] Propaga atualização do nome desnormalizado nos produtos vinculados
        produtos.forEach(p => {
          if (p.categoriaId === id) p.categoriaNome = nome;
        });
      }
      res.status(200).json({
        mensagem: "Categoria atualizada com sucesso!",
        categoria: item
      });
    } catch (erro) {
      next(erro);
    }
  },

  substituirCategoria: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const { nome } = req.body;
      const index = categorias.findIndex(c => c.id === id);
      if (index === -1) {                                                               // [ERRO] Validação de existência
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Categoria não encontrada."
        });
      }
      categorias[index] = {                                                             // [TRANSF] Substituição completa
        id,
        nome,
        registradoEm: categorias[index].registradoEm,
        atualizadoEm: new Date().toISOString()
      };
      produtos.forEach(p => {
        if (p.categoriaId === id) p.categoriaNome = nome;
      });
      res.status(200).json({
        mensagem: "Categoria substituída com sucesso!",
        categoria: categorias[index]
      });
    } catch (erro) {
      next(erro);
    }
  },

  deletarCategoria: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const index = categorias.findIndex(c => c.id === id);
      if (index === -1) {                                                               // [ERRO] Validação de existência
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Categoria não encontrada."
        });
      }

      // [ERRO] Integridade referencial: bloqueia exclusão se houver produtos vinculados
      const possuiProdutos = produtos.some(p => p.categoriaId === id);
      if (possuiProdutos) {
        return res.status(409).json({
          status: "CONFLITO_INTEGRIDADE",
          mensagem: "Não é possível remover esta categoria pois existem produtos vinculados a ela."
        });
      }

      const [removida] = categorias.splice(index, 1);                                   // [FLUXO] Remoção na memória
      res.status(200).json({
        mensagem: "Categoria removida com sucesso!",
        categoria: removida
      });
    } catch (erro) {
      next(erro);
    }
  },

  // ==========================================
  // ENTIDADE 2: PRODUTOS & MOVIMENTAÇÃO
  // ==========================================
  cadastrar: (req, res, next) => {
    try {
      const { produto, categoriaId, quantidade = 0, estoqueMinimo = 5, precoUnitario = 0 } = req.body;

      if (produto === "ERRO_SIMULADO_500") {                                            // [ERRO] Simulação controlada de erro 500
        throw new Error("Falha crítica no processamento interno do servidor!");
      }

      const categoriaExiste = categorias.find(c => c.id === Number(categoriaId));       // [FLUXO] Validação de chave estrangeira
      if (!categoriaExiste) {                                                           // [ERRO] Categoria inexistente
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: `Categoria com ID ${categoriaId} não encontrada.`
        });
      }

      const novoProduto = {                                                             // [TRANSF] Construção do produto
        id: obterMenorIdDisponivel(produtos),
        produto,
        categoriaId: categoriaExiste.id,
        categoriaNome: categoriaExiste.nome,
        quantidade,
        estoqueMinimo,
        precoUnitario,
        registradoEm: new Date().toISOString()
      };

      produtos.push(novoProduto);                                                       // [FLUXO] Escrita na memória

      res.status(201).json({
        mensagem: "Produto cadastrado com sucesso e dados validados!",
        produto: formatarProdutoComStatus(novoProduto)
      });
    } catch (erro) {
      next(erro);
    }
  },

  listar: (req, res, next) => {
    try {
      const { categoriaId, produto, criticos } = req.query;                             // [FLUXO] Parâmetros de consulta
      let resultado = produtos.map(formatarProdutoComStatus);                           // [TRANSF] Enriquecimento de status

      if (categoriaId) {                                                                // [TRANSF] Filtro por categoria
        resultado = resultado.filter(p => p.categoriaId === Number(categoriaId));
      }

      if (produto) {                                                                    // [TRANSF] Filtro textual
        resultado = resultado.filter(p =>
          p.produto.toLowerCase().includes(produto.toLowerCase())
        );
      }

      if (criticos === 'true') {                                                        // [TRANSF] Filtro de itens abaixo do mínimo
        resultado = resultado.filter(p => p.statusEstoque !== "ESTOQUE_OK");
      }

      res.status(200).json({
        total: resultado.length,
        produtos: resultado
      });
    } catch (erro) {
      next(erro);
    }
  },

  buscarPorId: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const item = produtos.find(p => p.id === id);

      if (!item) {                                                                      // [ERRO] Produto não encontrado
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Produto não encontrado."
        });
      }

      res.status(200).json(formatarProdutoComStatus(item));                             // [FLUXO] Retorno HTTP 200
    } catch (erro) {
      next(erro);
    }
  },

  movimentarEstoque: (req, res, next) => {                                              // [TRANSF] Entrada e saída de estoque
    try {
      const id = parseInt(req.params.id);
      const { tipo, quantidade } = req.body;
      const item = produtos.find(p => p.id === id);

      if (!item) {                                                                      // [ERRO] Produto inexistente
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Produto não encontrado."
        });
      }

      if (tipo === "SAIDA" && quantidade > item.quantidade) {                           // [ERRO] Bloqueio de saldo negativo
        return res.status(400).json({
          status: "SALDO_INSUFICIENTE",
          mensagem: `Saída de ${quantidade} un. negada. Saldo atual em estoque: ${item.quantidade} un.`
        });
      }

      item.quantidade = tipo === "ENTRADA"                                              // [TRANSF] Cálculo do novo saldo
        ? item.quantidade + quantidade
        : item.quantidade - quantidade;
      item.atualizadoEm = new Date().toISOString();

      historicoMovimentacoes.push({ produtoId: item.id, produto: item.produto, tipo, quantidade, data: item.atualizadoEm });
      const produtoFormatado = formatarProdutoComStatus(item);

      res.status(200).json({
        mensagem: `Movimentação (${tipo}) de ${quantidade} un. registrada com sucesso!`,
        produto: produtoFormatado
      });
    } catch (erro) {
      next(erro);
    }
  },

  atualizar: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const { produto, categoriaId, quantidade, estoqueMinimo, precoUnitario } = req.body;
      const item = produtos.find(p => p.id === id);

      if (!item) {
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Produto não encontrado."
        });
      }

      if (categoriaId !== undefined) {
        const categoriaExiste = categorias.find(c => c.id === Number(categoriaId));
        if (!categoriaExiste) {
          return res.status(404).json({
            status: "NAO_ENCONTRADO",
            mensagem: `Categoria com ID ${categoriaId} não encontrada.`
          });
        }
        item.categoriaId = categoriaExiste.id;
        item.categoriaNome = categoriaExiste.nome;
      }

      if (produto !== undefined) item.produto = produto;
      if (quantidade !== undefined) item.quantidade = quantidade;
      if (estoqueMinimo !== undefined) item.estoqueMinimo = estoqueMinimo;
      if (precoUnitario !== undefined) item.precoUnitario = precoUnitario;
      item.atualizadoEm = new Date().toISOString();

      res.status(200).json({
        mensagem: "Produto atualizado com sucesso!",
        produto: formatarProdutoComStatus(item)
      });
    } catch (erro) {
      next(erro);
    }
  },

  substituir: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const { produto, categoriaId, quantidade = 0, estoqueMinimo = 5, precoUnitario = 0 } = req.body;
      const index = produtos.findIndex(p => p.id === id);

      if (index === -1) {
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Produto não encontrado."
        });
      }

      const categoriaExiste = categorias.find(c => c.id === Number(categoriaId));
      if (!categoriaExiste) {
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: `Categoria com ID ${categoriaId} não encontrada.`
        });
      }

      produtos[index] = {
        id,
        produto,
        categoriaId: categoriaExiste.id,
        categoriaNome: categoriaExiste.nome,
        quantidade,
        estoqueMinimo,
        precoUnitario,
        registradoEm: produtos[index].registradoEm,
        atualizadoEm: new Date().toISOString()
      };

      res.status(200).json({
        mensagem: "Produto substituído com sucesso!",
        produto: formatarProdutoComStatus(produtos[index])
      });
    } catch (erro) {
      next(erro);
    }
  },

  deletar: (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const index = produtos.findIndex(p => p.id === id);

      if (index === -1) {
        return res.status(404).json({
          status: "NAO_ENCONTRADO",
          mensagem: "Produto não encontrado."
        });
      }

      const [produtoRemovido] = produtos.splice(index, 1);

      res.status(200).json({
        mensagem: "Produto removido com sucesso!",
        produto: produtoRemovido
      });
    } catch (erro) {
      next(erro);
    }
  }
};

module.exports = authcontroller;                                                          // [FLUXO] Exportação do controller
