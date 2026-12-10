#!/bin/bash

API_PRODUTOS="http://localhost:2020/api/v1/produtos"
API_DASHBOARD="http://localhost:2020/api/v1/dashboard"
CSV_OUT="dataset_analitico.csv"

# Paleta de Cores ANSI
C_RESET="\033[0m"
C_BOLD="\033[1m"
C_DIM="\033[2m"
C_CIANO="\033[36m"
C_VERDE="\033[32m"
C_AMARELO="\033[33m"
C_VERMELHO="\033[31m"

echo -e "${C_BOLD}${C_CIANO}════════════════════════════════════════════════════════════════════════════════${C_RESET}"
echo -e "${C_BOLD}   PIPELINE ETL & ANALYTICS — ESTOQUE VIÁVEL (LOJA GAMER)                       ${C_RESET}"
echo -e "${C_BOLD}${C_CIANO}════════════════════════════════════════════════════════════════════════════════${C_RESET}"

# [FLUXO] Extract: Consome os endpoints da API
HTTP_STATUS=$(curl -s -o /tmp/raw_produtos.json -w "%{http_code}" "$API_PRODUTOS")

# [ERRO] Valida se a API respondeu com HTTP 200
if [ "$HTTP_STATUS" -ne 200 ]; then
  echo -e "${C_VERMELHO}[ERRO] Falha na extração de $API_PRODUTOS. HTTP Status: $HTTP_STATUS${C_RESET}"
  exit 1
fi

# [TRANSF] Transform & [FLUXO] Load: Converte JSON para CSV tabular
echo -e "\n${C_AMARELO}[TRANSF]${C_RESET} Gerando arquivo tabular ${C_BOLD}$CSV_OUT${C_RESET}..."
jq -r '
  (["ID","PRODUTO","CATEGORIA","QTD","EST_MIN","PRECO_UNIT","VALOR_TOTAL","STATUS_ESTOQUE"] | @csv),
  (.produtos[] | [
    .id,
    .produto,
    .categoriaNome,
    .quantidade,
    .estoqueMinimo,
    .precoUnitario,
    .valorEmEstoque,
    .statusEstoque
  ] | @csv)
' /tmp/raw_produtos.json > "$CSV_OUT"

echo -e "${C_VERDE}[FLUXO]${C_RESET} Dataset gerado com sucesso (visão tabular):\n"
tr -d '"' < "$CSV_OUT" | column -s ',' -t | sed '1s/^/\x1b[1;36m/;1s/$/\x1b[0m/'

# [TRANSF] Resumo Executivo via Dashboard
echo -e "\n${C_BOLD}${C_CIANO}▶ INDICADORES EXECUTIVOS CONSOLIDADOS${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
curl -s "$API_DASHBOARD" | jq -r '
  "  • Categorias Ativas:   \(.indicadores.totalCategorias)",
  "  • Total de Produtos:   \(.indicadores.totalProdutos) SKUs",
  "  • Capital Imobilizado: R$ \(.indicadores.valorTotalImobilizado)",
  "  • Itens em Alerta:     \(.indicadores.qtdItensCriticos) produtos"
'

# [TRANSF] Gráfico 1: Volume em Estoque por Categoria (Escala Normalizada + UTF-8 Safe)
echo -e "\n${C_BOLD}${C_CIANO}▶ VOLUME DE ITENS EM ESTOQUE POR CATEGORIA${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
tail -n +2 "$CSV_OUT" | tr -d '"' | awk -F',' '
function pad_utf8(str, largura,   tmp, n_chars) {
  tmp = str
  n_chars = gsub(/[^\x80-\xBF]/, "", tmp)
  return sprintf("%-*s", largura + (length(str) - n_chars), str)
}
{
  soma[$3] += $4
  if (soma[$3] > max_v) max_v = soma[$3]
}
END {
  for (cat in soma) {
    b = (max_v > 0) ? int((soma[cat] / max_v) * 30) : 0
    if (soma[cat] > 0 && b == 0) b = 1
    printf "  %s \033[2m|\033[0m \033[36m", pad_utf8(cat, 16)
    for (i = 0; i < b; i++) printf "█"
    printf "\033[2m"
    for (i = b; i < 30; i++) printf "░"
    printf "\033[0m (%d un.)\n", soma[cat]
  }
}' | sort -t'(' -k2 -rn

# [TRANSF] Gráfico 2: Saúde do Estoque
echo -e "\n${C_BOLD}${C_CIANO}▶ SAÚDE DO ESTOQUE (STATUS OPERACIONAL)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
tail -n +2 "$CSV_OUT" | tr -d '"' | awk -F',' '
{
  status[$8]++
  total++
}
END {
  for (s in status) {
    cor = (s == "ESGOTADO") ? "\033[31m" : (s == "ESTOQUE_BAIXO") ? "\033[33m" : "\033[32m"
    b = (total > 0) ? int((status[s] / total) * 30) : 0
    if (status[s] > 0 && b == 0) b = 1
    printf "  %-16s \033[2m|\033[0m %s", s, cor
    for (i = 0; i < b; i++) printf "█"
    printf "\033[2m"
    for (i = b; i < 30; i++) printf "░"
    printf "\033[0m (%d produtos)\n", status[s]
  }
}'

# [TRANSF] Gráfico 3: Capital Imobilizado por Categoria (Escala Normalizada + UTF-8 Safe)
echo -e "\n${C_BOLD}${C_CIANO}▶ CAPITAL IMOBILIZADO POR CATEGORIA (R$)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
tail -n +2 "$CSV_OUT" | tr -d '"' | awk -F',' '
function pad_utf8(str, largura,   tmp, n_chars) {
  tmp = str
  n_chars = gsub(/[^\x80-\xBF]/, "", tmp)
  return sprintf("%-*s", largura + (length(str) - n_chars), str)
}
{
  capital[$3] += $7
  if (capital[$3] > max_cap) max_cap = capital[$3]
}
END {
  for (cat in capital) {
    b = (max_cap > 0) ? int((capital[cat] / max_cap) * 30) : 0
    if (capital[cat] > 0 && b == 0) b = 1
    printf "  %s \033[2m|\033[0m \033[32m", pad_utf8(cat, 16)
    for (i = 0; i < b; i++) printf "█"
    printf "\033[2m"
    for (i = b; i < 30; i++) printf "░"
    printf "\033[0m R$ %.2f\n", capital[cat]
  }
}' | sort -t'$' -k2 -rn

echo -e "${C_BOLD}${C_CIANO}════════════════════════════════════════════════════════════════════════════════${C_RESET}\n"
