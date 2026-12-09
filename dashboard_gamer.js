const http = require('http');
const fs = require('fs');

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  ciano: '\x1b[36m',
  verde: '\x1b[32m',
  amarelo: '\x1b[33m',
  vermelho: '\x1b[31m',
  magenta: '\x1b[35m',
  azul: '\x1b[34m'
};

const PALETA_ROSCA = [C.ciano, C.verde, C.amarelo, C.magenta, C.azul, C.vermelho, '\x1b[96m', '\x1b[92m'];

function buscarJson(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:2020/api/v1${path}`, (res) => {
      let dados = '';
      res.on('data', chunk => dados += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(dados)); }
        catch (e) { reject(new Error(`JSON inválido em ${path}`)); }
      });
    }).on('error', reject);
  });
}

function formatarMoeda(valor) {
  return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function barraProporcional(valor, maximo, largura = 26, cor = C.ciano) {
  const pct = maximo > 0 ? Math.min(1, valor / maximo) : 0;
  const cheios = Math.round(pct * largura);
  return `${cor}${'█'.repeat(cheios)}${C.dim}${'░'.repeat(largura - cheios)}${C.reset}`;
}

function desenharRosca(titulo, itens, formatador) {
  const total = itens.reduce((acc, i) => acc + i.valor, 0);
  console.log(`\n${C.bold}${C.ciano}▶ ${titulo}${C.reset}`);
  if (total === 0) {
    console.log('  Sem dados suficientes para exibir.\n');
    return;
  }

  let anguloAtual = 0;
  const fatias = itens
    .filter(i => i.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .map((item, idx) => {
      const pct = (item.valor / total) * 100;
      const inicio = anguloAtual;
      const fim = anguloAtual + (pct / 100) * 360;
      anguloAtual = fim;
      return { ...item, pct, inicio, fim, cor: PALETA_ROSCA[idx % PALETA_ROSCA.length] };
    });

  const raioExterno = 7.65;
  const raioInterno = 3.55;
  const limiteY = 7;
  const limiteX = 15;
  let idxLegenda = 0;
  const inicioLegendaY = -Math.floor(fatias.length / 2);

  for (let y = -limiteY; y <= limiteY; y++) {
    let linha = '   ';
    for (let x = -limiteX; x <= limiteX; x++) {
      const nx = x / 2;
      const dist = Math.sqrt(nx * nx + y * y);
      if (dist <= raioExterno && dist >= raioInterno) {
        let angulo = (Math.atan2(y, nx) * 180) / Math.PI + 90;
        if (angulo < 0) angulo += 360;
        const fatia = fatias.find(f => angulo >= f.inicio && angulo <= f.fim) || fatias[fatias.length - 1];
        linha += `${fatia.cor}█${C.reset}`;
      } else {
        linha += ' ';
      }
    }

    if (y >= inicioLegendaY && idxLegenda < fatias.length) {
      const f = fatias[idxLegenda++];
      linha += `    ${f.cor}■${C.reset} ${f.nome.padEnd(15)} ${C.bold}${f.pct.toFixed(1).padStart(5)}%${C.reset} (${formatador(f.valor)})`;
    }
    console.log(linha);
  }
}

function auditarLogs() {
  const tags = { FLUXO: 0, TRANSF: 0, ERRO: 0 };
  const statusHttp = {};
  const endpoints = {};

  if (fs.existsSync('resultado_execucao.log')) {
    const linhas = fs.readFileSync('resultado_execucao.log', 'utf8').split('\n');
    for (const l of linhas) {
      if (l.includes('[FLUXO]')) tags.FLUXO++;
      if (l.includes('[TRANSF]')) tags.TRANSF++;
      if (l.includes('[ERRO]')) tags.ERRO++;

      const matchStatus = l.match(/HTTP\s+(\d{3})/i) || l.match(/\|\s*(\d{3})\s*\|/);
      if (matchStatus) {
        const code = matchStatus[1];
        statusHttp[code] = (statusHttp[code] || 0) + 1;
      }

      const matchRota = l.match(/(GET|POST|PATCH|DELETE|PUT)\s+(\/api\/v1\/[^\s|]+)/);
      if (matchRota) {
        const chave = `${matchRota[1]} ${matchRota[2]}`;
        endpoints[chave] = (endpoints[chave] || 0) + 1;
      }
    }
  }
  return { tags, statusHttp, endpoints };
}

async function renderizarDashboard() {
  try {
    const [resCat, resProd, resMov] = await Promise.all([
      buscarJson('/categorias'),
      buscarJson('/produtos'),
      buscarJson('/analytics/movimentacoes')
    ]);

    const categorias = resCat.categorias || [];
    const produtos = resProd.produtos || [];
    const movGeral = resMov.movimentacaoGeral || [];

    const mapaMov = {};
    movGeral.forEach(m => { mapaMov[m.id] = m; });

    let faturamentoTotal = 0;
    let capitalImobilizado = 0;
    let totalItensVendidos = 0;
    let totalItensEstoque = 0;

    let qtdEsgotado = 0;
    let qtdBaixo = 0;
    let qtdOk = 0;

    const fatPorCat = {};
    const estPorCat = {};
    categorias.forEach(c => {
      fatPorCat[c.nome] = 0;
      estPorCat[c.nome] = 0;
    });

    const analiseProdutos = produtos.map(p => {
      const m = mapaMov[p.id] || { entradas: 0, saidas: 0 };
      const min = p.estoqueMinimo || 5;
      const fat = m.saidas * p.precoUnitario;
      const imob = p.quantidade * p.precoUnitario;

      faturamentoTotal += fat;
      capitalImobilizado += imob;
      totalItensVendidos += m.saidas;
      totalItensEstoque += p.quantidade;

      fatPorCat[p.categoriaNome] = (fatPorCat[p.categoriaNome] || 0) + fat;
      estPorCat[p.categoriaNome] = (estPorCat[p.categoriaNome] || 0) + p.quantidade;

      let status = 'OK';
      if (p.quantidade === 0) { status = 'ESGOTADO'; qtdEsgotado++; }
      else if (p.quantidade <= min) { status = 'BAIXO'; qtdBaixo++; }
      else { qtdOk++; }

      return {
        ...p,
        entradas: m.entradas,
        saidas: m.saidas,
        faturamento: fat,
        imobilizado: imob,
        status
      };
    });

    const ticketMedio = totalItensVendidos > 0 ? faturamentoTotal / totalItensVendidos : 0;

    // CABEÇALHO EXECUTIVO
    console.clear();
    console.log(`${C.bold}${C.ciano}================================================================================${C.reset}`);
    console.log(`${C.bold}          DASHBOARD EXECUTIVO & OBSERVABILIDADE - LOJA GAMER                    ${C.reset}`);
    console.log(`${C.bold}${C.ciano}================================================================================${C.reset}`);

    // BLOCO 1: KPIs PRINCIPAIS
    console.log(`\n${C.bold}${C.ciano}▶ 1. INDICADORES-CHAVE DE DESEMPENHO (KPIs)${C.reset}`);
    console.log(`  • ${C.bold}Categorias Ativas:${C.reset} ${categorias.length}          • ${C.bold}SKUs Cadastrados:${C.reset} ${produtos.length}`);
    console.log(`  • ${C.bold}Faturamento Bruto:${C.reset} ${C.verde}${formatarMoeda(faturamentoTotal)}${C.reset}   • ${C.bold}Capital em Estoque:${C.reset} ${C.amarelo}${formatarMoeda(capitalImobilizado)}${C.reset}`);
    console.log(`  • ${C.bold}Unidades Vendidas:${C.reset} ${totalItensVendidos} un.    • ${C.bold}Saldo em Estoque:${C.reset}   ${totalItensEstoque} un.`);
    console.log(`  • ${C.bold}Ticket Médio/Item:${C.reset} ${formatarMoeda(ticketMedio)}   • ${C.bold}Alertas Reposição:${C.reset}  ${C.vermelho}${qtdEsgotado} Esgotados${C.reset} | ${C.amarelo}${qtdBaixo} Baixos${C.reset}`);

    // BLOCO 2: GRÁFICOS DE ROSCA (FATURAMENTO E ESTOQUE POR CATEGORIA)
    desenharRosca(
      '2. PARTICIPAÇÃO NO FATURAMENTO POR CATEGORIA (%)',
      Object.entries(fatPorCat).map(([nome, valor]) => ({ nome, valor })),
      formatarMoeda
    );

    desenharRosca(
      '3. DISTRIBUIÇÃO FÍSICA DO ESTOQUE POR CATEGORIA (%)',
      Object.entries(estPorCat).map(([nome, valor]) => ({ nome, valor })),
      v => `${v} un.`
    );

    // BLOCO 3: TOP 8 PRODUTOS POR RECEITA (CURVA ABC)
    console.log(`\n${C.bold}${C.ciano}▶ 4. RANKING DE RECEITA POR PRODUTO (TOP 8 - CURVA ABC)${C.reset}`);
    const topProdutos = [...analiseProdutos].sort((a, b) => b.faturamento - a.faturamento).slice(0, 8);
    const maxFat = topProdutos.length > 0 ? topProdutos[0].faturamento : 1;

    topProdutos.forEach((p, i) => {
      const pctTotal = faturamentoTotal > 0 ? (p.faturamento / faturamentoTotal) * 100 : 0;
      const barra = barraProporcional(p.faturamento, maxFat, 22, i < 3 ? C.verde : C.ciano);
      console.log(
        `  ${String(i + 1).padStart(2, '0')}. ${p.produto.padEnd(21)} | ${barra} ${pctTotal.toFixed(1).padStart(5)}% (${formatarMoeda(p.faturamento).padStart(12)} | ${String(p.saidas).padStart(2)}v)`
      );
    });

    // BLOCO 4: SAÚDE DO ESTOQUE & ALERTAS DE RUPTURA
    console.log(`\n${C.bold}${C.ciano}▶ 5. SAÚDE DO ESTOQUE & ALERTAS DE REPOSIÇÃO${C.reset}`);
    const totalProd = Math.max(1, produtos.length);
    console.log(`  ${C.vermelho}ESGOTADO (Ruptura)${C.reset} | ${barraProporcional(qtdEsgotado, totalProd, 25, C.vermelho)} ${qtdEsgotado} itens`);
    console.log(`  ${C.amarelo}ESTOQUE BAIXO     ${C.reset} | ${barraProporcional(qtdBaixo, totalProd, 25, C.amarelo)} ${qtdBaixo} itens`);
    console.log(`  ${C.verde}ESTOQUE SAUDÁVEL  ${C.reset} | ${barraProporcional(qtdOk, totalProd, 25, C.verde)} ${qtdOk} itens`);

    const criticos = analiseProdutos.filter(p => p.status !== 'OK');
    if (criticos.length > 0) {
      console.log(`\n  ${C.bold}Itens exigindo compra imediata:${C.reset}`);
      criticos.forEach(c => {
        const cor = c.status === 'ESGOTADO' ? C.vermelho : C.amarelo;
        console.log(`   - ${cor}[${c.status.padEnd(8)}]${C.reset} ${c.produto.padEnd(22)} (${c.categoriaNome.padEnd(13)}) -> Saldo atual: ${c.quantidade} un.`);
      });
    }

    // BLOCO 5: TELEMETRIA & OBSERVABILIDADE (LOGS)
    const { tags, statusHttp, endpoints } = auditarLogs();
    console.log(`\n${C.bold}${C.ciano}▶ 6. OBSERVABILIDADE & TELEMETRIA DA API (LOGS)${C.reset}`);
    const maxTag = Math.max(1, tags.FLUXO, tags.TRANSF, tags.ERRO);
    console.log(`  [FLUXO]  | ${barraProporcional(tags.FLUXO, maxTag, 24, C.ciano)} ${tags.FLUXO} eventos`);
    console.log(`  [TRANSF] | ${barraProporcional(tags.TRANSF, maxTag, 24, C.verde)} ${tags.TRANSF} eventos`);
    console.log(`  [ERRO]   | ${barraProporcional(tags.ERRO, maxTag, 24, C.vermelho)} ${tags.ERRO} eventos`);

    const listaStatus = Object.entries(statusHttp).sort((a, b) => a[0].localeCompare(b[0]));
    if (listaStatus.length > 0) {
      const resumoHttp = listaStatus.map(([code, qtd]) => {
        const cor = code.startsWith('2') ? C.verde : (code.startsWith('4') ? C.amarelo : C.vermelho);
        return `${cor}HTTP ${code}${C.reset}: ${qtd}`;
      }).join('  |  ');
      console.log(`\n  ${C.bold}Distribuição HTTP:${C.reset} ${resumoHttp}`);
    }

    const topRotas = Object.entries(endpoints).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (topRotas.length > 0) {
      console.log(`  ${C.bold}Endpoints mais requisitados:${C.reset}`);
      topRotas.forEach(([rota, qtd]) => {
        console.log(`   • ${rota.padEnd(36)} (${qtd} reqs)`);
      });
    }

    console.log(`\n${C.bold}${C.ciano}================================================================================${C.reset}\n`);
  } catch (err) {
    console.error(`${C.vermelho}[ERRO] Não foi possível conectar à API na porta 2020:${C.reset}`, err.message);
  }
}

renderizarDashboard();
