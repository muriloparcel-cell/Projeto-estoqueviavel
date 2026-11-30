const { body } = require('express-validator');                                          // [FLUXO] Importação do express-validator

const regrasCadastroProduto = [                                                         // [ERRO] Validação de cadastro de produto
  body('produto')
    .notEmpty().withMessage('O nome do produto é obrigatório.')
    .isString().withMessage('O produto deve ser um texto.')
    .trim()
    .toUpperCase(),

  body('categoriaId')
    .notEmpty().withMessage('O ID da categoria é obrigatório.')
    .isInt({ min: 1 }).withMessage('O categoriaId deve ser um número inteiro válido.')
    .toInt(),

  body('quantidade')
    .optional()
    .isInt({ min: 0 }).withMessage('A quantidade inicial deve ser um inteiro maior ou igual a zero.')
    .toInt(),

  body('estoqueMinimo')
    .optional()
    .isInt({ min: 0 }).withMessage('O estoque mínimo deve ser um inteiro maior ou igual a zero.')
    .toInt(),

  body('precoUnitario')
    .optional()
    .isFloat({ min: 0 }).withMessage('O preço unitário deve ser um valor numérico positivo.')
    .toFloat()
];

const regrasAtualizacaoProduto = [                                                      // [ERRO] Validação de atualização parcial (PATCH)
  body('produto')
    .optional()
    .isString().withMessage('O produto deve ser um texto.')
    .trim()
    .toUpperCase(),

  body('categoriaId')
    .optional()
    .isInt({ min: 1 }).withMessage('O categoriaId deve ser um número inteiro válido.')
    .toInt(),

  body('quantidade')
    .optional()
    .isInt({ min: 0 }).withMessage('A quantidade deve ser um inteiro maior ou igual a zero.')
    .toInt(),

  body('estoqueMinimo')
    .optional()
    .isInt({ min: 0 }).withMessage('O estoque mínimo deve ser um inteiro maior ou igual a zero.')
    .toInt(),

  body('precoUnitario')
    .optional()
    .isFloat({ min: 0 }).withMessage('O preço unitário deve ser positivo.')
    .toFloat()
];

const regrasMovimentacaoEstoque = [                                                     // [ERRO] Validação de entrada/saída de estoque
  body('tipo')
    .notEmpty().withMessage('O tipo de movimentação é obrigatório.')
    .isString()
    .trim()
    .toUpperCase()
    .isIn(['ENTRADA', 'SAIDA']).withMessage('O tipo deve ser ENTRADA ou SAIDA.'),

  body('quantidade')
    .notEmpty().withMessage('A quantidade movimentada é obrigatória.')
    .isInt({ min: 1 }).withMessage('A quantidade movimentada deve ser um inteiro maior que zero.')
    .toInt()
];

const regrasCadastroCategoria = [                                                       // [ERRO] Validação de cadastro de categoria
  body('nome')
    .notEmpty().withMessage('O nome da categoria é obrigatório.')
    .isString().withMessage('O nome deve ser um texto.')
    .trim()
    .toUpperCase()
];

const regrasAtualizacaoCategoria = [                                                    // [ERRO] Validação de atualização de categoria
  body('nome')
    .optional()
    .isString().withMessage('O nome deve ser um texto.')
    .trim()
    .toUpperCase()
];

module.exports = {                                                                      // [FLUXO] Exportação das regras
  regrasCadastroProduto,
  regrasAtualizacaoProduto,
  regrasMovimentacaoEstoque,
  regrasCadastroCategoria,
  regrasAtualizacaoCategoria
};
