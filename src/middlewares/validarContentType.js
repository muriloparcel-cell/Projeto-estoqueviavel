const verificarContentTypeJson = (req, res, next) => {                                  // [TRANSF] Validação de sintaxe do cabeçalho
  const metodosComCorpo = ['POST', 'PUT', 'PATCH'];                                     // [TRANSF] Métodos que exigem payload JSON

  if (metodosComCorpo.includes(req.method)) {
    const contentLength = req.headers['content-length'];
    // Permite requisições sem corpo (ex: POST /admin/reset), mas exige JSON se houver payload
    if (contentLength && Number(contentLength) > 0) {
      const contentType = req.headers['content-type'];
      if (!contentType || !req.is('json')) {                                            // [ERRO] Bloqueio de tipo de mídia inválido
        return res.status(400).json({
          status: 'BAD_REQUEST',
          mensagem: 'O cabeçalho Content-Type deve ser application/json quando houver envio de dados.'
        });
      }
    }
  }

  return next();                                                                        // [FLUXO] Prossegue para o próximo middleware
};

module.exports = { verificarContentTypeJson };
