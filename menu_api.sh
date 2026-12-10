#!/bin/bash

BASE="http://localhost:2020/api/v1"

# Paleta de Cores ANSI
C_RESET="\033[0m"
C_BOLD="\033[1m"
C_DIM="\033[2m"
C_CIANO="\033[36m"
C_VERDE="\033[32m"
C_AMARELO="\033[33m"
C_VERMELHO="\033[31m"
C_MAGENTA="\033[35m"

# Imprime uma linha dentro da caixa com largura visual exata (78 colunas internas)
linha_caixa() {
  local texto="$1"
  local limpo
  limpo=$(echo -e "$texto" | sed 's/\x1b\[[0-9;]*m//g')
  local len=${#limpo}
  local pad=$((78 - len))
  [ $pad -lt 0 ] && pad=0
  printf "${C_BOLD}${C_CIANO}║${C_RESET}%b%*s${C_BOLD}${C_CIANO}║${C_RESET}\n" "$texto" "$pad" ""
}

# Imprime duas colunas alinhadas dentro da caixa (38 + 1 + 39 = 78 colunas internas)
linha_dupla() {
  local esq="$1"
  local dir="$2"
  local limpo_e limpo_d
  limpo_e=$(echo -e "$esq" | sed 's/\x1b\[[0-9;]*m//g')
  limpo_d=$(echo -e "$dir" | sed 's/\x1b\[[0-9;]*m//g')
  local pad_e=$((38 - ${#limpo_e}))
  local pad_d=$((39 - ${#limpo_d}))
  [ $pad_e -lt 0 ] && pad_e=0
  [ $pad_d -lt 0 ] && pad_d=0
  printf "${C_BOLD}${C_CIANO}║${C_RESET}%b%*s${C_BOLD}${C_CIANO}║${C_RESET}%b%*s${C_BOLD}${C_CIANO}║${C_RESET}\n" \
    "$esq" "$pad_e" "" "$dir" "$pad_d" ""
}

formatar_json() {
  if command -v jq >/dev/null 2>&1 && jq --version >/dev/null 2>&1; then
    jq .
  else
    node -e 'let d=require("fs").readFileSync(0,"utf8");try{console.log(JSON.stringify(JSON.parse(d),null,2))}catch{console.log(d)}'
  fi
}

pausar() {
  echo -e "\n${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
  read -p "Pressione [ENTER] para voltar ao menu..." _
}

verificar_api() {
  if curl -s --max-time 1 "$BASE/categorias" >/dev/null 2>&1; then
    echo -e "${C_VERDE}● ONLINE${C_RESET}"
  else
    echo -e "${C_VERMELHO}● OFFLINE (inicie: node server.js)${C_RESET}"
  fi
}

while true; do
  clear
  STATUS_API=$(verificar_api)

  echo -e "${C_BOLD}${C_CIANO}╔══════════════════════════════════════════════════════════════════════════════╗${C_RESET}"
  linha_caixa "   ${C_BOLD}ESTOQUE VIÁVEL — CLIENTE INTERATIVO DE API (LOJA GAMER)${C_RESET}"
  echo -e "${C_BOLD}${C_CIANO}╠══════════════════════════════════════════════════════════════════════════════╣${C_RESET}"
  linha_caixa "  Endpoint: ${C_DIM}$BASE${C_RESET}          Status: $STATUS_API"
  echo -e "${C_BOLD}${C_CIANO}╠══════════════════════════════════════╦═══════════════════════════════════════╣${C_RESET}"
  linha_dupla "  ${C_BOLD}GESTÃO DE PRODUTOS (SKUs)${C_RESET}" "  ${C_BOLD}GESTÃO DE CATEGORIAS${C_RESET}"
  echo -e "${C_BOLD}${C_CIANO}╠══════════════════════════════════════╬═══════════════════════════════════════╣${C_RESET}"
  linha_dupla "  ${C_BOLD}[1]${C_RESET} ${C_CIANO}GET${C_RESET}    Listar Produtos" "  ${C_BOLD}[6]${C_RESET} ${C_CIANO}GET${C_RESET}    Listar Categorias"
  linha_dupla "  ${C_BOLD}[2]${C_RESET} ${C_VERDE}POST${C_RESET}   Cadastrar Produto" "  ${C_BOLD}[7]${C_RESET} ${C_VERDE}POST${C_RESET}   Nova Categoria"
  linha_dupla "  ${C_BOLD}[3]${C_RESET} ${C_VERDE}POST${C_RESET}   Movimentar (Ent/Saída)" "  ${C_BOLD}[8]${C_RESET} ${C_AMARELO}PATCH${C_RESET}  Renomear Categoria"
  linha_dupla "  ${C_BOLD}[4]${C_RESET} ${C_AMARELO}PATCH${C_RESET}  Ajustar Quantidade" "  ${C_BOLD}[9]${C_RESET} ${C_VERMELHO}DELETE${C_RESET} Remover Categoria"
  linha_dupla "  ${C_BOLD}[5]${C_RESET} ${C_VERMELHO}DELETE${C_RESET} Remover Produto" ""
  echo -e "${C_BOLD}${C_CIANO}╠══════════════════════════════════════╩═══════════════════════════════════════╣${C_RESET}"
  linha_caixa "  ${C_BOLD}FERRAMENTAS ANALÍTICAS & SISTEMA${C_RESET}"
  linha_caixa "  ${C_BOLD}[11]${C_RESET} ${C_MAGENTA}DASHBOARD${C_RESET} Abrir Painel Widescreen   ${C_BOLD}[12]${C_RESET} ${C_MAGENTA}ETL${C_RESET} Gerar Dataset CSV"
  linha_caixa "  ${C_BOLD}[0]${C_RESET}  ${C_VERMELHO}SAIR${C_RESET}"
  echo -e "${C_BOLD}${C_CIANO}╚══════════════════════════════════════════════════════════════════════════════╝${C_RESET}"
  echo ""
  read -p "$(echo -e "${C_BOLD}${C_CIANO}▶ Escolha uma opção [0-12]: ${C_RESET}")" OP

  case $OP in
    1)
      echo -e "\n${C_CIANO}▶ GET /produtos${C_RESET}\n"
      curl -s "$BASE/produtos" | formatar_json
      pausar ;;
    2)
      echo -e "\n${C_VERDE}▶ POST /produtos (Novo Item)${C_RESET}"
      echo -e "${C_DIM}Categorias disponíveis:${C_RESET}"
      curl -s "$BASE/categorias" | node -e 'let d=JSON.parse(require("fs").readFileSync(0,"utf8"));(d.categorias||[]).forEach(c=>console.log(`  ID ${c.id}: ${c.nome}`))'
      echo ""
      read -p "Nome do produto: " PROD
      read -p "ID Categoria: " CAT
      read -p "Quantidade inicial: " QTD
      read -p "Estoque mínimo: " EST_MIN
      read -p "Preço Unitário (ex: 499.90): " PRECO
      echo ""
      curl -s -X POST "$BASE/produtos" -H "Content-Type: application/json" \
        -d "{\"produto\":\"$PROD\",\"categoriaId\":$CAT,\"quantidade\":$QTD,\"estoqueMinimo\":${EST_MIN:-5},\"precoUnitario\":$PRECO}" | formatar_json
      pausar ;;
    3)
      echo -e "\n${C_VERDE}▶ POST /produtos/:id/movimentar${C_RESET}"
      curl -s "$BASE/produtos" | node -e 'let d=JSON.parse(require("fs").readFileSync(0,"utf8"));(d.produtos||[]).forEach(p=>console.log(`  ID ${p.id}: ${p.produto} (Saldo: ${p.quantidade} un.)`))'
      echo ""
      read -p "ID do produto: " ID
      read -p "Tipo (ENTRADA ou SAIDA): " TIPO
      read -p "Quantidade: " QTD
      echo ""
      curl -s -X POST "$BASE/produtos/$ID/movimentar" -H "Content-Type: application/json" \
        -d "{\"tipo\":\"${TIPO^^}\",\"quantidade\":$QTD}" | formatar_json
      pausar ;;
    4)
      echo -e "\n${C_AMARELO}▶ PATCH /produtos/:id (Ajuste Direto)${C_RESET}"
      read -p "ID do produto: " ID
      read -p "Nova quantidade: " QTD
      echo ""
      curl -s -X PATCH "$BASE/produtos/$ID" -H "Content-Type: application/json" \
        -d "{\"quantidade\":$QTD}" | formatar_json
      pausar ;;
    5)
      echo -e "\n${C_VERMELHO}▶ DELETE /produtos/:id${C_RESET}"
      read -p "ID do produto para remover: " ID
      echo ""
      curl -s -X DELETE "$BASE/produtos/$ID" | formatar_json
      pausar ;;
    6)
      echo -e "\n${C_CIANO}▶ GET /categorias${C_RESET}\n"
      curl -s "$BASE/categorias" | formatar_json
      pausar ;;
    7)
      echo -e "\n${C_VERDE}▶ POST /categorias${C_RESET}"
      read -p "Nome da nova categoria: " NOME_CAT
      echo ""
      curl -s -X POST "$BASE/categorias" -H "Content-Type: application/json" \
        -d "{\"nome\":\"${NOME_CAT^^}\"}" | formatar_json
      pausar ;;
    8)
      echo -e "\n${C_AMARELO}▶ PATCH /categorias/:id${C_RESET}"
      curl -s "$BASE/categorias" | node -e 'let d=JSON.parse(require("fs").readFileSync(0,"utf8"));(d.categorias||[]).forEach(c=>console.log(`  ID ${c.id}: ${c.nome}`))'
      echo ""
      read -p "ID da categoria: " ID_CAT
      read -p "Novo nome da categoria: " NOVO_NOME
      echo ""
      curl -s -X PATCH "$BASE/categorias/$ID_CAT" -H "Content-Type: application/json" \
        -d "{\"nome\":\"${NOVO_NOME^^}\"}" | formatar_json
      pausar ;;
    9)
      echo -e "\n${C_VERMELHO}▶ DELETE /categorias/:id${C_RESET}"
      read -p "ID da categoria para remover: " ID_CAT
      echo ""
      curl -s -X DELETE "$BASE/categorias/$ID_CAT" | formatar_json
      pausar ;;
    11)
      node dashboard_gamer.js
      pausar ;;
    12)
      ./pipeline_etl.sh
      pausar ;;
    0|10)
      echo -e "\n${C_CIANO}Encerrando cliente interativo. Até logo!${C_RESET}\n"
      exit 0 ;;
    *)
      echo -e "\n${C_VERMELHO}[ERRO] Opção inválida. Escolha entre 0 e 12.${C_RESET}"
      sleep 1 ;;
  esac
done
