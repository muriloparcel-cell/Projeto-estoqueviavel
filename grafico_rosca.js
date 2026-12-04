const http = require('http');

const CORES = [
  '\x1b[36m', // Ciano
  '\x1b[32m', // Verde
  '\x1b[33m', // Amarelo
  '\x1b[35m', // Magenta
  '\x1b[31m', // Vermelho
  '\x1b[34m'  // Azul
];
const RESET = '\x1b[0m';
const NEGRITO = '\x1b[1m';

function buscarJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let dados = '';
      res.on('data', chunk => dados += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(dados));
        } catch (e) {
          reject(new Error(`Erro ao ler JSON de ${url}`));
        }
      });
    }).on('error', reject);
  });
}

function desenharRosca(titulo, itens, formatarValor) {
  const total = itens.reduce((acc, item) => acc + item.valor, 0);

  if (total === 0) {
    console.log(`\n=== ${titulo} ===\n[AVISO] Sem valores registrados para exibir a rosca.\n`);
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
      return {
        ...item,
        pct,
        inicio,
        fim,
        cor: CORES[idx % CORES.length]
      };
    });

  console.log(`\n${NEGRITO}=== ${titulo} ===${RESET}\n`);

  const raioExterno = 7.65; // Evita pixels isolados no topo, base e laterais
  const raioInterno = 3.55;
  const limiteY = 7;
  const limiteX = 15;
  let idxLegenda = 0;

  for (let y = -limiteY; y <= limiteY; y++) {
    let linha = '   ';

    for (let x = -limiteX; x <= limiteX; x++) {
      const nx = x / 2;
      const dist = Math.sqrt(nx * nx + y * y);

      if (dist <= raioExterno && dist >= raioInterno) {
        let angulo = (Math.atan2(y, nx) * 180) / Math.PI + 90;
        if (angulo < 0) angulo += 360;

        const fatia = fatias.find(f => angulo >= f.inicio && angulo <= f.fim) || fatias[fatias.length - 1];
        linha += `${fatia.cor}█${RESET}`;
      } else {
        linha += ' ';
      }
    }

    if (y >= -Math.floor(fatias.length / 2) && idxLegenda < fatias.length) {
      const f = fatias[idxLegenda++];
      const nomeAlinhado = f.nome.padEnd(15);
      const pctAlinhado = `${f.pct.toFixed(1)}%`.padStart(6);
      linha += `    ${f.cor}■${RESET} ${nomeAlinhado} ${NEGRITO}${pctAlinhado}${RESET} (${formatarValor(f.valor)})`;
    }

    console.log(linha);
  }
  console.log('');
}

async function executar() {
  try {
    const modo = process.argv[2] || 'estoque';

    const [resProdutos, resMov] = await Promise.all([
      buscarJson('http://localhost:2020/api/v1/produtos'),
      buscarJson('http://localhost:2020/api/v1/analytics/movimentacoes')
    ]);

    if (modo === 'capital') {
      const mapaSaidas = {};
      resMov.movimentacaoGeral.forEach(m => { mapaSaidas[m.id] = m.saidas; });

      const porCategoria = {};
      resProdutos.produtos.forEach(p => {
        const arrecadado = (mapaSaidas[p.id] || 0) * p.precoUnitario;
        porCategoria[p.categoriaNome] = (porCategoria[p.categoriaNome] || 0) + arrecadado;
      });

      const dados = Object.entries(porCategoria).map(([nome, valor]) => ({ nome, valor }));
      desenharRosca('GRÁFICO DE ROSCA: CAPITAL ARRECADADO POR CATEGORIA (%)', dados, v => `R$ ${v.toFixed(2)}`);
    } else {
      const porCategoria = {};
      resProdutos.produtos.forEach(p => {
        porCategoria[p.categoriaNome] = (porCategoria[p.categoriaNome] || 0) + p.quantidade;
      });

      const dados = Object.entries(porCategoria).map(([nome, valor]) => ({ nome, valor }));
      desenharRosca('GRÁFICO DE ROSCA: VOLUME EM ESTOQUE POR CATEGORIA (%)', dados, v => `${v} un.`);
    }
  } catch (err) {
    console.error('[ERRO] Falha ao gerar gráfico de rosca:', err.message);
  }
}

executar();
