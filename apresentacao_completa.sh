#!/bin/bash

CIANO='\033[1;36m'
VERDE='\033[1;32m'
AMARELO='\033[1;33m'
RESET='\033[0m'

pausar() {
  echo -e "\n${AMARELO}>>> Pressione [ENTER] para avançar para a próxima etapa...${RESET}"
  read -r
}

clear
echo -e "${CIANO}================================================================${RESET}"
echo -e "${CIANO}   DEMONSTRAÇÃO INTEGRADA - ESTOQUE VIÁVEL (LOJA GAMER)         ${RESET}"
echo -e "${CIANO}================================================================${RESET}"
echo "Este roteiro executará ao vivo:"
echo "  1. Estrutura & Arquitetura do Código-Fonte"
echo "  2. Validação da API REST (Categorias, CRUD e Regras de Negócio)"
echo "  3. Simulação Operacional de Loja Gamer (16 SKUs + Vendas)"
echo "  4. Pipeline ETL (Extração JSON -> Transformação CSV)"
echo "  5. Dashboard Executivo & Observabilidade de Logs"
pausar

# ETAPA 1: ARQUITETURA
clear
echo -e "${CIANO}=== ETAPA 1/5: ARQUITETURA E ORGANIZAÇÃO DO PROJETO ===${RESET}\n"
find . -maxdepth 3 -not -path '*/.*' -not -path './node_modules*' | sort
echo -e "\n${VERDE}[OK] Separação clara entre rotas, controllers, middlewares, ETL e analytics.${RESET}"
pausar

# ETAPA 2: API REST & INTEGRIDADE
clear
echo -e "${CIANO}=== ETAPA 2/5: API REST, CATEGORIAS E BLINDAGEM DE ERROS ===${RESET}\n"
echo -e "${AMARELO}1) Listando as 8 categorias ativas (GET /api/v1/categorias):${RESET}"
curl -s http://localhost:2020/api/v1/categorias | jq '{total, categorias: [.categorias[] | {id, nome}]}'

echo -e "\n${AMARELO}2) Testando regra de negócio (tentativa de buscar ID inexistente -> HTTP 404):${RESET}"
curl -s http://localhost:2020/api/v1/produtos/99999 | jq
pausar

# ETAPA 3: SIMULAÇÃO OPERACIONAL
clear
echo -e "${CIANO}=== ETAPA 3/5: SIMULAÇÃO DE OPERAÇÃO DA LOJA GAMER ===${RESET}\n"
node simular_loja_gamer.js
pausar

# ETAPA 4: PIPELINE ETL
clear
echo -e "${CIANO}=== ETAPA 4/5: PIPELINE ETL (EXTRAÇÃO E GERAÇÃO DE CSV) ===${RESET}\n"
./pipeline_etl.sh
echo -e "\n${VERDE}[OK] Dataset analítico gerado e pronto para ferramentas de BI.${RESET}"
pausar

# ETAPA 5: DASHBOARD EXECUTIVO & TELEMETRIA
clear
echo -e "${CIANO}=== ETAPA 5/5: DASHBOARD EXECUTIVO & OBSERVABILIDADE ===${RESET}\n"
node dashboard_gamer.js

echo -e "${VERDE}================================================================${RESET}"
echo -e "${VERDE}   DEMONSTRAÇÃO CONCLUÍDA COM SUCESSO!                          ${RESET}"
echo -e "${VERDE}================================================================${RESET}"
