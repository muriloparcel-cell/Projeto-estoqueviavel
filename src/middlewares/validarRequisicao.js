const { validationResult } = require('express-validator');                              // [FLUXO] Importação do coletor de erros

const validarRequisicao = (req, res, next) => {
  const erros = validationResult(req);                                                  // [ERRO] Verificação das regras aplicadas
  if (!erros.isEmpty()) {
    return res.status(422).json({                                                       // [ERRO] Retorno HTTP 422 (Entidade improcessável)
      status: "ERRO_VALIDACAO",
      erros: erros.array().map(err => ({ campo: err.path, mensagem: err.msg }))
    });
  }
  next();                                                                               // [FLUXO] Segue para o controller
};

module.exports = validarRequisicao;
