const gerenciadorErros = (err, req, res, next) => {                                     // [ERRO] Middleware global de falhas internas
  console.error(`[ERRO INTERNO API]: ${err.message}`);

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {              // [ERRO] Tratamento de JSON malformado no body
    return res.status(400).json({
      status: "JSON_INVALIDO",
      mensagem: "O corpo da requisição contém um JSON malformado."
    });
  }

  res.status(500).json({                                                                // [ERRO] Retorno HTTP 500 padronizado
    status: "ERRO_INTERNO",
    mensagem: "Ocorreu um erro interno no servidor.",
    detalhes: err.message
  });
};

module.exports = gerenciadorErros;
