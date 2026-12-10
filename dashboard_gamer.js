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

// Remove códigos ANSI para medir largura visual exata no terminal
function larguraVisivel(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '').length;
}

function padVisivel(str, largura) {
  const diff = largura - larguraVisivel(str);
  return diff > 0 ? str + ' '.repeat(diff) : str;
}

// Mescla dois blocos de linhas lado a lado com divisória vertical
function ladoALado(blocoEsq, blocoDir, larguraEsq = 76) {
  const maxLinhas = Math.max(blocoEsq.length, blocoDir.length);
  const saida = [];
  for (let i = 0; i < maxLinhas; i++) {
    const esq = padVisivel(blocoEsq[i] || '', larguraEsq);
    const dir = blocoDir[i] || '';
    saida.push(`${esq} ${C.dim}│${C.reset} ${dir}`);
  }
  return saida;
}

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

function moeda(valor) {
  return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function barra(valor, maximo, largura = 18, cor = C.ciano) {
  const pct = maximo > 0 ? Math.min(1, valor / maximo) : 0;
  const cheios = Math.round(pct * largura);
  return `${cor}${'█'.repeat(cheios)}${C.dim}${'░'.repeat(largura - cheios)}${C.reset}`;
}

// Retorna array de linhas da Rosca compacta para caber em meia tela
function gerarBlocoRosca(titulo, itens, formatador) {
  const linhas = [`${C.bold}${C.ciano}▶ ${titulo}${C.reset}`, ''];
  const total = itens.reduce((acc, i) => acc + i.valor, 0);
  if (total === 0) {
    linhas.push('  Sem dados registrados.');
    return linhas;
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

  const raioExterno = 6.65;
  const raioInterno = 3.05;
  const limiteY = 6;
  const limiteX = 13;
  let idxLegenda = 0;
  const inicioLegendaY = -Math.floor(fatias.length / 2);

  for (let y = -limiteY; y <= limiteY; y++) {
    let linha = ' ';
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
      linha += `  ${f.cor}■${C.reset} ${f.nome.padEnd(13)} ${C.bold}${f.pct.toFixed(1).padStart(5)}%${C.reset} (${formatador(f.valor)})`;
    }
    linhas.push(linha);
  }
  return linhas;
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
      if (matchStatus) statusHttp[matchStatus[1]] = (statusHttp[matchStatus[1]] || 0) + 1;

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

    let faturamentoTotal = 0, capitalImobilizado = 0, totalVendidos = 0, totalEstoque = 0;
    let qtdEsgotado = 0, qtdBaixo = 0, qtdOk = 0;

    const fatPorCat = {}, estPorCat = {};
    categorias.forEach(c => { fatPorCat[c.nome] = 0; estPorCat[c.nome] = 0; });

    const analise = produtos.map(p => {
      const m = mapaMov[p.id] || { entradas: 0, saidas: 0 };
      const min = p.estoqueMinimo || 5;
      const fat = m.saidas * p.precoUnitario;
      const imob = p.quantidade * p.precoUnitario;

      faturamentoTotal += fat;
      capitalImobilizado += imob;
      totalVendidos += m.saidas;
      totalEstoque += p.quantidade;

      fatPorCat[p.categoriaNome] = (fatPorCat[p.categoriaNome] || 0) + fat;
      estPorCat[p.categoriaNome] = (estPorCat[p.categoriaNome] || 0) + p.quantidade;

      let status = 'OK';
      if (p.quantidade === 0) { status = 'ESGOTADO'; qtdEsgotado++; }
      else if (p.quantidade <= min) { status = 'BAIXO'; qtdBaixo++; }
      else { qtdOk++; }

      return { ...p, saidas: m.saidas, faturamento: fat, imobilizado: imob, status };
    });

    const ticketMedio = totalVendidos > 0 ? faturamentoTotal / totalVendidos : 0;
    const LARGURA_TOTAL = 154;
    const LARGURA_COL = 76;

    console.clear();

    // 1. BANNER SUPERIOR + CARDS DE KPI EM LINHA HORIZONTAL
    console.log(`${C.bold}${C.ciano}${'═'.repeat(LARGURA_TOTAL)}${C.reset}`);
    console.log(`${C.bold}  ESTOQUE VIÁVEL // PAINEL EXECUTIVO & OBSERVABILIDADE (LOJA GAMER)${' '.repeat(54)}${C.dim}PORTA: 2020 | 8 CATEGORIAS${C.reset}`);
    console.log(`${C.bold}${C.ciano}${'═'.repeat(LARGURA_TOTAL)}${C.reset}`);

    const c1 = ` ${C.bold}FATURAMENTO:${C.reset} ${C.verde}${moeda(faturamentoTotal)}${C.reset}`;
    const c2 = ` ${C.bold}CAPITAL ESTOQUE:${C.reset} ${C.amarelo}${moeda(capitalImobilizado)}${C.reset}`;
    const c3 = ` ${C.bold}VENDAS / SALDO:${C.reset} ${totalVendidos}v / ${totalEstoque}un (TM: ${moeda(ticketMedio)})`;
    const c4 = ` ${C.bold}ALERTAS:${C.reset} ${C.vermelho}${qtdEsgotado} Esgot.${C.reset} | ${C.amarelo}${qtdBaixo} Baixo${C.reset}`;

    console.log(
      `${padVisivel(c1, 35)} ${C.dim}│${C.reset}` +
      `${padVisivel(c2, 39)} ${C.dim}│${C.reset}` +
      `${padVisivel(c3, 45)} ${C.dim}│${C.reset}${c4}`
    );
    console.log(`${C.dim}${'─'.repeat(LARGURA_TOTAL)}${C.reset}`);

    // 2. LINHA CENTRAL: DUAS ROSCAS LADO A LADO
    const roscaFat = gerarBlocoRosca(
      'PARTICIPAÇÃO NO FATURAMENTO (%)',
      Object.entries(fatPorCat).map(([nome, valor]) => ({ nome, valor })),
      moeda
    );
    const roscaEst = gerarBlocoRosca(
      'VOLUME FÍSICO EM ESTOQUE (%)',
      Object.entries(estPorCat).map(([nome, valor]) => ({ nome, valor })),
      v => `${v} un.`
    );

    ladoALado(roscaFat, roscaEst, LARGURA_COL).forEach(l => console.log(l));
    console.log(`${C.dim}${'─'.repeat(LARGURA_TOTAL)}${C.reset}`);

    // 3. LINHA INFERIOR ESQUERDA: CURVA ABC + SAÚDE DO ESTOQUE
    const blocoEsqInf = [`${C.bold}${C.ciano}▶ CURVA ABC - TOP 8 PRODUTOS POR RECEITA${C.reset}`, ''];
    const topProd = [...analise].sort((a, b) => b.faturamento - a.faturamento).slice(0, 8);
    const maxFat = topProd.length > 0 ? topProd[0].faturamento : 1;

    topProd.forEach((p, i) => {
      const pct = faturamentoTotal > 0 ? (p.faturamento / faturamentoTotal) * 100 : 0;
      const b = barra(p.faturamento, maxFat, 16, i < 3 ? C.verde : C.ciano);
      blocoEsqInf.push(
        ` ${String(i + 1).padStart(2, '0')}. ${p.produto.padEnd(20)} ${b} ${pct.toFixed(1).padStart(5)}% (${moeda(p.faturamento)})`
      );
    });

    blocoEsqInf.push('', `${C.bold}${C.ciano}▶ SAÚDE OPERACIONAL DO ESTOQUE${C.reset}`);
    const totP = Math.max(1, produtos.length);
    blocoEsqInf.push(` ${C.vermelho}ESGOTADO${C.reset} | ${barra(qtdEsgotado, totP, 18, C.vermelho)} ${qtdEsgotado}   ${C.amarelo}BAIXO${C.reset} | ${barra(qtdBaixo, totP, 18, C.amarelo)} ${qtdBaixo}   ${C.verde}OK${C.reset} | ${barra(qtdOk, totP, 14, C.verde)} ${qtdOk}`);

    // 4. LINHA INFERIOR DIREITA: ALERTAS DE COMPRA + TELEMETRIA/LOGS
    const blocoDirInf = [`${C.bold}${C.ciano}▶ ALERTAS DE REPOSIÇÃO IMEDIATA${C.reset}`, ''];
    const criticos = analise.filter(p => p.status !== 'OK').slice(0, 5);
    if (criticos.length === 0) {
      blocoDirInf.push(' Nenhum item crítico no momento.');
    } else {
      criticos.forEach(c => {
        const cor = c.status === 'ESGOTADO' ? C.vermelho : C.amarelo;
        blocoDirInf.push(` ${cor}[${c.status.padEnd(8)}]${C.reset} ${c.produto.padEnd(21)} (${c.categoriaNome.padEnd(13)}) Saldo: ${c.quantidade}un`);
      });
    }

    const { tags, statusHttp, endpoints } = auditarLogs();
    const maxTag = Math.max(1, tags.FLUXO, tags.TRANSF, tags.ERRO);
    blocoDirInf.push('', `${C.bold}${C.ciano}▶ OBSERVABILIDADE & TELEMETRIA DE LOGS${C.reset}`);
    blocoDirInf.push(` [FLUXO]  ${barra(tags.FLUXO, maxTag, 16, C.ciano)} ${String(tags.FLUXO).padStart(3)}   [TRANSF] ${barra(tags.TRANSF, maxTag, 16, C.verde)} ${String(tags.TRANSF).padStart(3)}`);
    blocoDirInf.push(` [ERRO]   ${barra(tags.ERRO, maxTag, 16, C.vermelho)} ${String(tags.ERRO).padStart(3)}`);

    const resumoHttp = Object.entries(statusHttp)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([code, qtd]) => `${code.startsWith('2') ? C.verde : C.amarelo}${code}${C.reset}:${qtd}`)
      .join(' | ');
    if (resumoHttp) blocoDirInf.push(` ${C.bold}HTTP:${C.reset} ${resumoHttp}`);

    const topRota = Object.entries(endpoints).sort((a, b) => b[1] - a[1])[0];
    if (topRota) blocoDirInf.push(` ${C.bold}Hotspot:${C.reset} ${topRota[0]} (${topRota[1]} reqs)`);

    ladoALado(blocoEsqInf, blocoDirInf, LARGURA_COL).forEach(l => console.log(l));
    console.log(`${C.bold}${C.ciano}${'═'.repeat(LARGURA_TOTAL)}${C.reset}`);
  } catch (err) {
    console.error(`${C.vermelho}[ERRO] Falha ao conectar na API (porta 2020):${C.reset}`, err.message);
  }
}

if (process.argv.includes("--watch")) {
  renderizarDashboard();
  setInterval(renderizarDashboard, 2000);
} else {
  renderizarDashboard();
}
