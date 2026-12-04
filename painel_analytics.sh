#!/bin/bash

API_MOV="http://localhost:2020/api/v1/analytics/movimentacoes"
LOG_FILE="resultado_execucao.log"

echo "============================================================"
echo "          PAINEL DE ANALYTICS & OBSERVABILIDADE             "
echo "============================================================"

# [FLUXO] Extrai dados consolidados de movimentação e vendas
DADOS=$(curl -s "$API_MOV")

if [ -z "$DADOS" ] || ! echo "$DADOS" | jq empty 2>/dev/null; then
  echo "[ERRO] API offline ou rota /api/v1/analytics/movimentacoes indisponível."
  exit 1
fi

# 1. FUNÇÃO: PRODUTOS QUE ENTRAM E SAEM DO ESTOQUE
echo ""
echo "=== 1. FLUXO DE ESTOQUE (ENTRADAS vs. SAÍDAS) ==="
echo "$DADOS" | jq -r '.movimentacaoGeral[] | "\(.produto)|\(.entradas)|\(.saidas)|\(.saldoAtual)"' | awk -F'|' '
{
  printf "%-18s | Entradas: %-4s | Saídas: %-4s | Saldo: %s\n", $1, $2, $3, $4
}'

# 2. FUNÇÃO: MAIS VENDIDOS E MENOS VENDIDOS (RANKING)
echo ""
echo "=== 2. RANKING DE VENDAS (MAIS VENDIDOS -> MENOS VENDIDOS) ==="
MAIS=$(echo "$DADOS" | jq -r '.maisVendido | "\(.produto) (\(.saidas) un.)"')
MENOS=$(echo "$DADOS" | jq -r '.menosVendido | "\(.produto) (\(.saidas) un.)"')
echo "Mais Vendido:  $MAIS"
echo "Menos Vendido: $MENOS"
echo "------------------------------------------------------------"
echo "$DADOS" | jq -r '.rankingVendas[] | "\(.produto)|\(.saidas)"' | awk -F'|' '
{
  printf "%-18s | ", $1
  for (i = 0; i < $2; i++) printf "█"
  printf " (%d vendas)\n", $2
}'

# 3. GRÁFICO: INSTRUMENTAÇÃO DO CÓDIGO ([FLUXO], [TRANSF], [ERRO]) EM TODO O PROJETO
echo ""
echo "=== 3. GRÁFICO DE INSTRUMENTAÇÃO (ERRO, TRANSF, FLUXO) ==="
grep -rhoE "\[(FLUXO|TRANSF|ERRO)\]" server.js src/ | sort | uniq -c | awk '
{
  printf "%-10s | ", $2
  for (i = 0; i < $1; i++) printf "▓"
  printf " (%d tags)\n", $1
}'

# 4. GRÁFICO: ANÁLISE E STATUS HTTP NOS LOGS
echo ""
echo "=== 4. GRÁFICO DE ANÁLISE E STATUS HTTP (LOGS) ==="
if [ -f "$LOG_FILE" ]; then
  grep -oE "Status: [0-9]{3}" "$LOG_FILE" | awk '{print $2}' | sort | uniq -c | awk '
  {
    status = $2
    cat = (status ~ /^2/) ? "2xx_SUCESSO" : (status ~ /^4/) ? "4xx_CLIENT " : "5xx_SERVER "
    printf "HTTP %s (%s) | ", status, cat
    for (i = 0; i < $1; i++) printf "█"
    printf " (%d reqs)\n", $1
  }'
else
  echo "[AVISO] Arquivo $LOG_FILE ainda não possui registros."
fi
echo "============================================================"

# 5. GRÁFICO: CURVA ABC DE CAPITAL IMOBILIZADO (PARETO)
echo ""
echo "=== 5. CURVA ABC (CAPITAL IMOBILIZADO POR PRODUTO) ==="
curl -s "http://localhost:2020/api/v1/produtos" | jq -r '.produtos | sort_by(-.valorEmEstoque)[] | "\(.produto)|\(.valorEmEstoque)"' | awk -F'|' '
{
  blocos = int($2 / 1500)
  if ($2 > 0 && blocos == 0) blocos = 1
  printf "%-18s | ", $1
  for (i = 0; i < blocos; i++) printf "█"
  printf " R$ %.2f\n", $2
}'

# 6. GRÁFICO: TOP ENDPOINTS MAIS ACESSADOS (LOGS)
echo ""
echo "=== 6. TOP ENDPOINTS MAIS ACESSADOS (LOGS) ==="
if [ -f "$LOG_FILE" ]; then
  grep "/api/v1/" "$LOG_FILE" | awk -F'|' '{print $2}' | sed 's/^ *//;s/ *$//' | sort | uniq -c | sort -rn | head -n 5 | awk '
  {
    rota = $2 " " $3
    printf "%-32s | ", rota
    b = ($1 > 30) ? 30 : $1; for (i = 0; i < b; i++) printf "▇"
    printf " (%d)\n", $1
  }'
fi

# 7. GRÁFICO: DENSIDADE DE INSTRUMENTAÇÃO POR ARQUIVO
echo ""
echo "=== 7. COBERTURA DE TAGS POR ARQUIVO ==="
grep -rcE "\[(FLUXO|TRANSF|ERRO)\]" server.js src/ | awk -F':' '
$2 > 0 {
  printf "%-38s | ", $1
  for (i = 0; i < $2; i++) printf "▪"
  printf " (%d tags)\n", $2
}'
echo "============================================================"

# Gráficos de Rosca (Node.js)
node grafico_rosca.js estoque
node grafico_rosca.js capital
