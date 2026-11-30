#!/bin/bash

URL="http://localhost:2020/api/v1"
LOG_FILE="resultado_execucao.log"

VERDE='\033[0;32m'
VERMELHO='\033[0;31m'
AZUL='\033[0;34m'
NC='\033[0m'

# [ERRO] Verifica se a API está respondendo antes de iniciar
if ! curl -s "$URL/dashboard" > /dev/null; then
  echo -e "${VERMELHO}[ERRO] Servidor offline na porta 2020. Execute 'npm start &' primeiro.${NC}"
  exit 1
fi

# [FLUXO] Função auxiliar para executar requisição, validar HTTP status e gravar log
testar_rota() {
  local descricao="$1"
  local esperado="$2"
  local metodo="$3"
  local endpoint="$4"
  local payload="$5"

  if [ -n "$payload" ]; then
    RESPOSTA=$(curl -s -w "\n%{http_code}" -X "$metodo" "$URL$endpoint" \
      -H "Content-Type: application/json" -d "$payload")
  else
    RESPOSTA=$(curl -s -w "\n%{http_code}" -X "$metodo" "$URL$endpoint")
  fi

  HTTP_CODE=$(echo "$RESPOSTA" | tail -n1)
  CORPO=$(echo "$RESPOSTA" | sed '$d')

  if [ "$HTTP_CODE" -eq "$esperado" ]; then
    echo -e "\n${VERDE}[PASS]${NC} $descricao (HTTP $HTTP_CODE)" | tee -a "$LOG_FILE"
  else
    echo -e "\n${VERMELHO}[FAIL]${NC} $descricao (Esperado: $esperado | Recebido: $HTTP_CODE)" | tee -a "$LOG_FILE"
  fi

  echo "$CORPO" | jq . | tee -a "$LOG_FILE"
}

> "$LOG_FILE"
echo -e "${AZUL}=== INÍCIO DA SUÍTE DE TESTES E2E - $(date) ===${NC}" | tee -a "$LOG_FILE"

# [FLUXO] 1. Restaura cenário inicial e valida Dashboard Executivo
testar_rota "1. Resetar base de demonstração" 200 "POST" "/admin/reset"
testar_rota "2. Consultar Dashboard Executivo (KPIs e Alertas)" 200 "GET" "/dashboard"

# [FLUXO] 3. CRUD de Categorias e Integridade Referencial
testar_rota "3. Cadastrar nova categoria (Hortifruti)" 201 "POST" "/categorias" '{"nome": "Hortifruti"}'
testar_rota "4. Bloquear exclusão de categoria com produtos vinculados" 409 "DELETE" "/categorias/1"

# [TRANSF] 5. CRUD de Produtos e Movimentação de Estoque
testar_rota "5. Cadastrar produto com estoque e preço" 201 "POST" "/produtos" '{"produto": "Maca Gala", "categoriaId": 4, "quantidade": 30, "estoqueMinimo": 10, "precoUnitario": 4.50}'
testar_rota "6. Registrar SAÍDA válida de estoque" 200 "POST" "/produtos/1/movimentar" '{"tipo": "SAIDA", "quantidade": 20}'
testar_rota "7. Bloquear SAÍDA maior que saldo disponível" 400 "POST" "/produtos/1/movimentar" '{"tipo": "SAIDA", "quantidade": 500}'

# [ERRO] 8. Validações de erro (422 e 404)
testar_rota "8. Bloquear payload inválido (express-validator)" 422 "POST" "/produtos" '{"produto": ""}'
testar_rota "9. Buscar produto inexistente" 404 "GET" "/produtos/999"

# [FLUXO] 10. Restaura base limpa ao final para a apresentação
testar_rota "10. Restaurar cenário limpo pós-testes" 200 "POST" "/admin/reset"

echo -e "\n${AZUL}=== FIM DOS TESTES (Log salvo em $LOG_FILE) ===${NC}" | tee -a "$LOG_FILE"
