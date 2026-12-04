#!/bin/bash

API_PRODUTOS="http://localhost:2020/api/v1/produtos"
API_DASHBOARD="http://localhost:2020/api/v1/dashboard"
CSV_OUT="dataset_analitico.csv"

echo "=== INICIANDO PIPELINE ETL & ANALYTICS (ESTOQUE VIÁVEL) ==="

# [FLUXO] Extract: Consome os endpoints da API
HTTP_STATUS=$(curl -s -o /tmp/raw_produtos.json -w "%{http_code}" "$API_PRODUTOS")

# [ERRO] Valida se a API respondeu com HTTP 200
if [ "$HTTP_STATUS" -ne 200 ]; then
  echo "[ERRO] Falha na extração de $API_PRODUTOS. HTTP Status: $HTTP_STATUS"
  exit 1
fi

# [TRANSF] Transform & [FLUXO] Load: Converte JSON para CSV tabular
echo "[TRANSF] Gerando arquivo tabular $CSV_OUT..."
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

echo "[FLUXO] Arquivo CSV gerado com sucesso:"
cat "$CSV_OUT"

# [TRANSF] Resumo Executivo via Dashboard
echo ""
echo "=== INDICADORES EXECUTIVOS ==="
curl -s "$API_DASHBOARD" | jq -r '
  "Total de Categorias: \(.indicadores.totalCategorias)",
  "Total de Produtos:   \(.indicadores.totalProdutos)",
  "Capital Imobilizado: R$ \(.indicadores.valorTotalImobilizado)",
  "Itens em Alerta:     \(.indicadores.qtdItensCriticos)"
'

# [TRANSF] Gráfico de Barras de Quantidade em Estoque por Categoria (AWK)
echo ""
echo "=== VOLUME DE ITENS EM ESTOQUE POR CATEGORIA ==="
tail -n +2 "$CSV_OUT" | tr -d '"' | awk -F',' '
{
  soma[$3] += $4
}
END {
  for (cat in soma) {
    printf "%-15s  | ", cat
    for (i = 0; i < soma[cat]; i++) printf "█"
    printf " (%d un.)\n", soma[cat]
  }
}'

echo ""
echo "=== SAÚDE DO ESTOQUE (STATUS OPERACIONAL) ==="
tail -n +2 dataset_analitico.csv | tr -d '"' | awk -F',' '
{
  status[$8]++
}
END {
  for (s in status) {
    printf "%-15s  | ", s
    for (i = 0; i < status[s]; i++) printf "▓"
    printf " (%d produtos)\n", status[s]
  }
}'

echo ""
echo "=== CAPITAL IMOBILIZADO POR CATEGORIA (R$) ==="
tail -n +2 dataset_analitico.csv | tr -d '"' | awk -F',' '
{
  capital[$3] += $7
}
END {
  for (cat in capital) {
    # Desenha 1 bloco para cada R$ 1.000 (mínimo 1 bloco se > 0)
    if (capital[cat] > max_cap) max_cap = capital[cat]
    printf "%-15s  | ", cat
    for (i = 0; i < blocos; i++) printf "█"
    printf " R$ %.2f\n", capital[cat]
  }
}'
