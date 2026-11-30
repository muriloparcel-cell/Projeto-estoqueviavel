const express = require('express');                                                     // [FLUXO]
const router = express.Router();                                                        // [FLUXO]
const authcontroller = require('../controllers/authcontrollers');                       // [FLUXO]
const {
  regrasCadastroProduto,
  regrasAtualizacaoProduto,
  regrasMovimentacaoEstoque
} = require('../middlewares/validarProduto');                                           // [FLUXO]
const validarRequisicao = require('../middlewares/validarRequisicao');                  // [FLUXO]

router.get('/', authcontroller.listar);                                                 // [FLUXO] Lista produtos com filtros
router.get('/:id', authcontroller.buscarPorId);                                         // [FLUXO] Busca produto por ID
router.post('/', regrasCadastroProduto, validarRequisicao, authcontroller.cadastrar);   // [FLUXO] Cadastra produto
router.post('/:id/movimentar', regrasMovimentacaoEstoque, validarRequisicao, authcontroller.movimentarEstoque); // [TRANSF] Entrada/Saída
router.patch('/:id', regrasAtualizacaoProduto, validarRequisicao, authcontroller.atualizar); // [FLUXO] Atualização parcial
router.put('/:id', regrasCadastroProduto, validarRequisicao, authcontroller.substituir); // [FLUXO] Substituição completa
router.delete('/:id', authcontroller.deletar);                                          // [FLUXO] Remoção

module.exports = router;
