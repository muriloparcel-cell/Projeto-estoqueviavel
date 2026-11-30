const express = require('express');                                                     // [FLUXO] Carregamento do framework HTTP
const cors = require('cors');                                                           // [FLUXO] Carregamento do controle de acesso
const authroutes = require('./src/routes/authroutes');                                  // [FLUXO] Importação das rotas de produtos
const categoriaRoutes = require('./src/routes/categoriaRoutes');                        // [FLUXO] Importação das rotas de categorias
const authcontroller = require('./src/controllers/authcontrollers');                    // [FLUXO] Importação do controller principal
const gerenciadorErros = require('./src/middlewares/gerenciadorErros');                 // [FLUXO] Importação do gerenciador de erros
const { verificarContentTypeJson } = require('./src/middlewares/validarContentType');   // [FLUXO] Importação do validador de conteúdo

const app = express();                                                                  // [FLUXO] Instância do servidor
const PORT = 2020;                                                                      // [FLUXO] Configuração da porta de entrada

app.use(cors());                                                                        // [FLUXO] Habilitação de CORS
app.use(verificarContentTypeJson);                                                      // [ERRO] Validação crítica do cabeçalho antes do parse
app.use(express.json());                                                                // [TRANSF] Parsing da entrada (string --> JSON)

// [TRANSF] Interceptação global da resposta para padronizar o status HTTP no corpo JSON
app.use((req, res, next) => {
  const jsonOriginal = res.json.bind(res);                                              // [TRANSF] Preservação do método original

  res.json = (corpo) => {                                                               // [TRANSF] Regra de formatação de saída
    if (corpo && typeof corpo === 'object' && !Array.isArray(corpo)) {
      corpo.statusHttp = res.statusCode;                                                // [TRANSF] Enriquecimento do objeto de saída
    }
    return jsonOriginal(corpo);                                                         // [FLUXO] Envio da resposta ao cliente
  };

  next();                                                                               // [FLUXO] Avanço para o próximo middleware
});

// [FLUXO] Rotas Principais da API
app.use('/api/v1/produtos', authroutes);                                                // [FLUXO] Direcionamento de produtos e movimentações
app.use('/api/v1/categorias', categoriaRoutes);                                         // [FLUXO] Direcionamento de categorias

// [TRANSF] Rotas Executivas e de Suporte à Demonstração
app.get('/api/v1/dashboard', authcontroller.dashboard);                                 // [TRANSF] KPIs financeiros e alertas de estoque mínimo
app.post('/api/v1/admin/reset', authcontroller.resetarDemo);                            // [TRANSF] Restaura dados iniciais em memória

// [ERRO] Exceção para rotas inexistentes
app.use((req, res) => {
  res.status(404).json({
    status: "NAO_ENCONTRADO",
    mensagem: "Endpoint não encontrado na API."
  });
});

app.use(gerenciadorErros);                                                              // [ERRO] Captura global de exceções

app.listen(PORT, () => {                                                                // [FLUXO] Abertura de conexão para tráfego
  console.log(`[ESTOQUE-VIAVEL] Servidor ativo na porta ${PORT} (PID: ${process.pid})`);
});
