const http = require('http');

function req(metodo, path, body = null) {
  return new Promise((resolve) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 2020,
      path: `/api/v1${path}`,
      method: metodo,
      headers: { 'Content-Type': 'application/json' }
    };
    if (payload) options.headers['Content-Length'] = Buffer.byteLength(payload);

    const r = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    r.on('error', err => resolve({ status: 500, body: err.message }));
    if (payload) r.write(payload);
    r.end();
  });
}

async function simularOperacao() {
  console.log('\n======================================================');
  console.log('   INICIANDO SIMULAÇÃO DE OPERAÇÃO - LOJA GAMER');
  console.log('======================================================\n');

  // 1. Limpa produtos anteriores se houver endpoint de reset, ou verifica existentes
  const existentes = await req('GET', '/produtos');
  if (existentes.body && existentes.body.produtos) {
    for (const p of existentes.body.produtos) {
      await req('DELETE', `/produtos/${p.id}`);
    }
  }

  // 2. Catálogo Gamer cobrindo todas as 8 categorias da print
  const catalogo = [
    // 1: PERIFÉRICOS
    { produto: 'MOUSE LOGITECH G PRO', categoriaId: 1, quantidade: 25, estoqueMinimo: 8, precoUnitario: 650.00 },
    { produto: 'TECLADO MECANICO RGB', categoriaId: 1, quantidade: 18, estoqueMinimo: 6, precoUnitario: 420.00 },
    // 2: HARDWARES
    { produto: 'PLACA VIDEO RTX 4070', categoriaId: 2, quantidade: 8, estoqueMinimo: 3, precoUnitario: 4100.00 },
    { produto: 'SSD NVME 1TB GEN4', categoriaId: 2, quantidade: 30, estoqueMinimo: 10, precoUnitario: 580.00 },
    // 3: CONSOLES
    { produto: 'PLAYSTATION 5 SLIM', categoriaId: 3, quantidade: 10, estoqueMinimo: 4, precoUnitario: 3799.00 },
    { produto: 'NINTENDO SWITCH OLED', categoriaId: 3, quantidade: 12, estoqueMinimo: 4, precoUnitario: 2250.00 },
    // 4: MOBILIARIO
    { produto: 'CADEIRA GAMER ERGONOM', categoriaId: 4, quantidade: 9, estoqueMinimo: 3, precoUnitario: 1350.00 },
    { produto: 'MESA GAMER CARBONO', categoriaId: 4, quantidade: 6, estoqueMinimo: 2, precoUnitario: 890.00 },
    // 5: COMPUTADORES
    { produto: 'PC GAMER RYZEN 7', categoriaId: 5, quantidade: 5, estoqueMinimo: 2, precoUnitario: 6800.00 },
    { produto: 'NOTEBOOK ALIENWARE', categoriaId: 5, quantidade: 4, estoqueMinimo: 2, precoUnitario: 9500.00 },
    // 6: AUDIO
    { produto: 'HEADSET HYPERX CLOUD', categoriaId: 6, quantidade: 22, estoqueMinimo: 7, precoUnitario: 490.00 },
    { produto: 'MICROFONE QUADCAST', categoriaId: 6, quantidade: 14, estoqueMinimo: 5, precoUnitario: 780.00 },
    // 7: CONECTIVIDADE
    { produto: 'ROTEADOR WIFI 6 AX', categoriaId: 7, quantidade: 15, estoqueMinimo: 5, precoUnitario: 620.00 },
    { produto: 'CABO REDE CAT6 10M', categoriaId: 7, quantidade: 40, estoqueMinimo: 15, precoUnitario: 55.00 },
    // 8: ENERGIA
    { produto: 'FONTE 850W 80+ GOLD', categoriaId: 8, quantidade: 12, estoqueMinimo: 4, precoUnitario: 790.00 },
    { produto: 'NOBREAK GAMER 1500VA', categoriaId: 8, quantidade: 7, estoqueMinimo: 3, precoUnitario: 980.00 }
  ];

  console.log('[FLUXO] Cadastrando 16 produtos nas 8 categorias...');
  const mapaIds = {};
  for (const item of catalogo) {
    const res = await req('POST', '/produtos', item);
    if (res.status === 201 && res.body.produto) {
      mapaIds[item.produto] = res.body.produto.id;
    }
  }

  // 3. Simulação de Reposição de Estoque (ENTRADAS)
  console.log('[TRANSF] Simulando chegadas de fornecedores (ENTRADAS)...');
  const entradas = [
    { nome: 'MOUSE LOGITECH G PRO', qtd: 10 },
    { nome: 'SSD NVME 1TB GEN4', qtd: 15 },
    { nome: 'CABO REDE CAT6 10M', qtd: 20 },
    { nome: 'PLAYSTATION 5 SLIM', qtd: 4 }
  ];
  for (const e of entradas) {
    if (mapaIds[e.nome]) {
      await req('POST', `/produtos/${mapaIds[e.nome]}/movimentar`, { tipo: 'ENTRADA', quantidade: e.qtd });
    }
  }

  // 4. Simulação de Vendas (SAÍDAS) - Inclui giro alto, giro médio e ruptura de estoque
  console.log('[TRANSF] Simulando vendas no PDV (SAÍDAS)...');
  const vendas = [
    { nome: 'MOUSE LOGITECH G PRO', qtd: 28 },   // Deixa com 7 (ESTOQUE_BAIXO)
    { nome: 'TECLADO MECANICO RGB', qtd: 12 },   // Deixa com 6 (ESTOQUE_OK)
    { nome: 'PLACA VIDEO RTX 4070', qtd: 6 },    // Deixa com 2 (ESTOQUE_BAIXO)
    { nome: 'SSD NVME 1TB GEN4', qtd: 32 },      // Deixa com 13 (ESTOQUE_OK)
    { nome: 'PLAYSTATION 5 SLIM', qtd: 11 },     // Deixa com 3 (ESTOQUE_BAIXO)
    { nome: 'NINTENDO SWITCH OLED', qtd: 7 },    // Deixa com 5 (ESTOQUE_OK)
    { nome: 'CADEIRA GAMER ERGONOM', qtd: 5 },   // Deixa com 4 (ESTOQUE_OK)
    { nome: 'MESA GAMER CARBONO', qtd: 6 },      // Deixa com 0 (ESGOTADO!)
    { nome: 'PC GAMER RYZEN 7', qtd: 3 },        // Deixa com 2 (ESTOQUE_OK)
    { nome: 'NOTEBOOK ALIENWARE', qtd: 3 },      // Deixa com 1 (ESTOQUE_BAIXO)
    { nome: 'HEADSET HYPERX CLOUD', qtd: 16 },   // Deixa com 6 (ESTOQUE_BAIXO)
    { nome: 'MICROFONE QUADCAST', qtd: 8 },      // Deixa com 6 (ESTOQUE_OK)
    { nome: 'ROTEADOR WIFI 6 AX', qtd: 9 },      // Deixa com 6 (ESTOQUE_OK)
    { nome: 'CABO REDE CAT6 10M', qtd: 45 },     // Deixa com 15 (ESTOQUE_OK)
    { nome: 'FONTE 850W 80+ GOLD', qtd: 8 },     // Deixa com 4 (ESTOQUE_OK)
    { nome: 'NOBREAK GAMER 1500VA', qtd: 5 }     // Deixa com 2 (ESTOQUE_BAIXO)
  ];

  for (const v of vendas) {
    if (mapaIds[v.nome]) {
      await req('POST', `/produtos/${mapaIds[v.nome]}/movimentar`, { tipo: 'SAIDA', quantidade: v.qtd });
    }
  }

  // 5. Simula requisições de validação/erro para enriquecer telemetria de logs
  console.log('[ERRO] Simulando tentativas inválidas para auditoria de segurança...');
  await req('GET', '/produtos/9999'); // 404
  await req('POST', `/produtos/${mapaIds['MESA GAMER CARBONO']}/movimentar`, { tipo: 'SAIDA', quantidade: 5 }); // 400/422 Estoque insuficiente
  await req('POST', '/produtos', { produto: '', categoriaId: 99 }); // 400 Validação

  console.log('\n[SUCESSO] Simulação concluída! Base pronta para o Dashboard.\n');
}

simularOperacao();
