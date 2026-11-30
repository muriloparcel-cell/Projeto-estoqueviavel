const express = require('express');                                                     // [FLUXO]
const router = express.Router();                                                        // [FLUXO]
const authcontroller = require('../controllers/authcontrollers');                       // [FLUXO]
const {
  regrasCadastroCategoria,
  regrasAtualizacaoCategoria
} = require('../middlewares/validarProduto');                                           // [FLUXO]
const validarRequisicao = require('../middlewares/validarRequisicao');                  // [FLUXO]

router.get('/', authcontroller.listarCategorias);                                       // [FLUXO]
router.get('/:id', authcontroller.buscarCategoriaPorId);                                // [FLUXO]
router.post('/', regrasCadastroCategoria, validarRequisicao, authcontroller.cadastrarCategoria); // [FLUXO]
router.patch('/:id', regrasAtualizacaoCategoria, validarRequisicao, authcontroller.atualizarCategoria); // [FLUXO]
router.put('/:id', regrasCadastroCategoria, validarRequisicao, authcontroller.substituirCategoria); // [FLUXO]
router.delete('/:id', authcontroller.deletarCategoria);                                 // [FLUXO]

module.exports = router;
