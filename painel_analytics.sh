#!/bin/bash

API_MOV="http://localhost:2020/api/v1/analytics/movimentacoes"
LOG_FILE="resultado_execucao.log"

C_RESET="\033[0m"
C_BOLD="\033[1m"
C_DIM="\033[2m"
C_CIANO="\033[36m"
C_VERDE="\033[32m"
C_AMARELO="\033[33m"
C_VERMELHO="\033[31m"

echo -e "${C_BOLD}${C_CIANO}════════════════════════════════════════════════════════════════════════════════${C_RESET}"
echo -e "${C_BOLD}   PAINEL DE ANALYTICS & OBSERVABILIDADE — ESTOQUE VIÁVEL                       ${C_RESET}"
echo -e "${C_BOLD}${C_CIANO}════════════════════════════════════════════════════════════════════════════════${C_RESET}"

# [FLUXO] Extrai dados consolidados de movimentação e vendas
DADOS=$(curl -s "$API_MOV")

if [ -z "$DADOS" ] || ! echo "$DADOS" | jq empty 2>/dev/null; then
  echo -e "${C_VERMELHO}[ERRO] API offline ou rota /api/v1/analytics/movimentacoes indisponível.${C_RESET}"
  exit 1
fi

# 1. FLUXO DE ESTOQUE (ENTRADAS vs. SAÍDAS)
echo -e "\n${C_BOLD}${C_CIANO}▶ 1. FLUXO DE ESTOQUE (ENTRADAS vs. SAÍDAS)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
echo "$DADOS" | jq -r '.movimentacaoGeral[] | "\(.produto)|\(.entradas)|\(.saidas)|\(.saldoAtual)"' | awk -F'|' '
function pad_utf8(str, largura,   tmp, n_chars) {
  tmp = str
  n_chars = gsub(/[^\x80-\xBF]/, "", tmp)
  return sprintf("%-*s", largura + (length(str) - n_chars), str)
}
{
  printf "  %s \033[2m|\033[0m \033[32mEntradas: %-4s\033[0m \033[2m|\033[0m \033[33mSaídas: %-4s\033[0m \033[2m|\033[0m \033[1mSaldo: %s un.\033[0m\n", pad_utf8($1, 22), $2, $3, $4
}'

# 2. RANKING DE VENDAS
echo -e "\n${C_BOLD}${C_CIANO}▶ 2. RANKING DE VENDAS (MAIS VENDIDOS → MENOS VENDIDOS)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
MAIS=$(echo "$DADOS" | jq -r '.maisVendido | "\(.produto) (\(.saidas) un.)"')
MENOS=$(echo "$DADOS" | jq -r '.menosVendido | "\(.produto) (\(.saidas) un.)"')
echo -e "  ${C_VERDE}▲ Mais Vendido:${C_RESET}  ${C_BOLD}$MAIS${C_RESET}"
echo -e "  ${C_AMARELO}▼ Menos Vendido:${C_RESET} $MENOS\n"

echo "$DADOS" | jq -r '.rankingVendas[] | "\(.produto)|\(.saidas)"' | awk -F'|' '
function pad_utf8(str, largura,   tmp, n_chars) {
  tmp = str
  n_chars = gsub(/[^\x80-\xBF]/, "", tmp)
  return sprintf("%-*s", largura + (length(str) - n_chars), str)
}
{
  prod[NR] = $1; vendas[NR] = $2
  if ($2 > max_v) max_v = $2
}
END {
  for (j = 1; j <= NR; j++) {
    b = (max_v > 0) ? int((vendas[j] / max_v) * 28) : 0
    if (vendas[j] > 0 && b == 0) b = 1
    printf "  %s \033[2m|\033[0m \033[36m", pad_utf8(prod[j], 22)
    for (i = 0; i < b; i++) printf "█"
    printf "\033[2m"
    for (i = b; i < 28; i++) printf "░"
    printf "\033[0m (%d vendas)\n", vendas[j]
  }
}'

# 3. INSTRUMENTAÇÃO DO CÓDIGO ([FLUXO], [TRANSF], [ERRO])
echo -e "\n${C_BOLD}${C_CIANO}▶ 3. COBERTURA DE INSTRUMENTAÇÃO NO CÓDIGO ([FLUXO], [TRANSF], [ERRO])${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
grep -rhoE "\[(FLUXO|TRANSF|ERRO)\]" server.js src/ | sort | uniq -c | awk '
{
  qtd[NR] = $1; tag[NR] = $2
  if ($1 > max_t) max_t = $1
}
END {
  for (j = 1; j <= NR; j++) {
    cor = (tag[j] == "[ERRO]") ? "\033[31m" : (tag[j] == "[TRANSF]") ? "\033[33m" : "\033[36m"
    b = (max_t > 0) ? int((qtd[j] / max_t) * 28) : 0
    printf "  %s%-12s\033[0m \033[2m|\033[0m %s", cor, tag[j], cor
    for (i = 0; i < b; i++) printf "█"
    printf "\033[2m"
    for (i = b; i < 28; i++) printf "░"
    printf "\033[0m (%d tags)\n", qtd[j]
  }
}'

# 4. STATUS HTTP NOS LOGS
echo -e "\n${C_BOLD}${C_CIANO}▶ 4. DISTRIBUIÇÃO DE STATUS HTTP (AUDITORIA DE LOGS)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
if [ -f "$LOG_FILE" ]; then
  grep -oE "Status: [0-9]{3}" "$LOG_FILE" | awk '{print $2}' | sort | uniq -c | awk '
  {
    qtd[NR] = $1; status[NR] = $2
    if ($1 > max_h) max_h = $1
  }
  END {
    for (j = 1; j <= NR; j++) {
      st = status[j]
      cat = (st ~ /^2/) ? "2xx_SUCESSO" : (st ~ /^4/) ? "4xx_CLIENT " : "5xx_SERVER "
      cor = (st ~ /^2/) ? "\033[32m" : (st ~ /^4/) ? "\033[33m" : "\033[31m"
      b = (max_h > 0) ? int((qtd[j] / max_h) * 28) : 0
      if (qtd[j] > 0 && b == 0) b = 1
      printf "  HTTP %s (%s) \033[2m|\033[0m %s", st, cat, cor
      for (i = 0; i < b; i++) printf "█"
      printf "\033[2m"
      for (i = b; i < 28; i++) printf "░"
      printf "\033[0m (%d reqs)\n", qtd[j]
    }
  }'
else
  echo -e "  ${C_AMARELO}[AVISO] Arquivo $LOG_FILE ainda não possui registros.${C_RESET}"
fi

# 5. CURVA ABC DE CAPITAL IMOBILIZADO (PARETO)
echo -e "\n${C_BOLD}${C_CIANO}▶ 5. CURVA ABC — CAPITAL IMOBILIZADO POR PRODUTO (TOP 10)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
curl -s "http://localhost:2020/api/v1/produtos" | jq -r '.produtos | sort_by(-.valorEmEstoque)[:10][] | "\(.produto)|\(.valorEmEstoque)"' | awk -F'|' '
function pad_utf8(str, largura,   tmp, n_chars) {
  tmp = str
  n_chars = gsub(/[^\x80-\xBF]/, "", tmp)
  return sprintf("%-*s", largura + (length(str) - n_chars), str)
}
{
  prod[NR] = $1; val[NR] = $2
  if ($2 > max_v) max_v = $2
}
END {
  for (j = 1; j <= NR; j++) {
    b = (max_v > 0) ? int((val[j] / max_v) * 28) : 0
    if (val[j] > 0 && b == 0) b = 1
    cor = (j <= 3) ? "\033[32m" : "\033[36m"
    printf "  %02d. %s \033[2m|\033[0m %s", j, pad_utf8(prod[j], 20), cor
    for (i = 0; i < b; i++) printf "█"
    printf "\033[2m"
    for (i = b; i < 28; i++) printf "░"
    printf "\033[0m R$ %.2f\n", val[j]
  }
}'

# 6. TOP ENDPOINTS MAIS ACESSADOS
echo -e "\n${C_BOLD}${C_CIANO}▶ 6. TOP 5 ENDPOINTS MAIS ACESSADOS (HOTSPOTS)${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
if [ -f "$LOG_FILE" ]; then
  grep "/api/v1/" "$LOG_FILE" | awk -F'|' '{print $2}' | sed 's/^ *//;s/ *$//' | sort | uniq -c | sort -rn | head -n 5 | awk '
  {
    qtd[NR] = $1; rota[NR] = $2 " " $3
    if ($1 > max_r) max_r = $1
  }
  END {
    for (j = 1; j <= NR; j++) {
      b = (max_r > 0) ? int((qtd[j] / max_r) * 26) : 0
      if (qtd[j] > 0 && b == 0) b = 1
      printf "  %-34s \033[2m|\033[0m \033[35m", rota[j]
      for (i = 0; i < b; i++) printf "█"
      printf "\033[2m"
      for (i = b; i < 26; i++) printf "░"
      printf "\033[0m (%d reqs)\n", qtd[j]
    }
  }'
fi

# 7. COBERTURA DE TAGS POR ARQUIVO
echo -e "\n${C_BOLD}${C_CIANO}▶ 7. DENSIDADE DE TELEMETRIA POR ARQUIVO${C_RESET}"
echo -e "${C_DIM}────────────────────────────────────────────────────────────────────────────────${C_RESET}"
grep -rcE "\[(FLUXO|TRANSF|ERRO)\]" server.js src/ | awk -F':' '
$2 > 0 {
  arq[NR] = $1; qtd[NR] = $2
  if ($2 > max_a) max_a = $2
}
END {
  for (j in arq) {
    b = (max_a > 0) ? int((qtd[j] / max_a) * 26) : 0
    if (qtd[j] > 0 && b == 0) b = 1
    printf "  %-38s \033[2m|\033[0m \033[36m", arq[j]
    for (i = 0; i < b; i++) printf "▪"
    printf "\033[0m (%d tags)\n", qtd[j]
  }
}' | sort -t'(' -k2 -rn

echo -e "${C_BOLD}${C_CIANO}════════════════════════════════════════════════════════════════════════════════${C_RESET}"

# Gráficos de Rosca (Node.js)
node grafico_rosca.js estoque
node grafico_rosca.js capital
