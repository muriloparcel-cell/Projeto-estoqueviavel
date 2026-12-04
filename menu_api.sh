#!/bin/bash
BASE="http://localhost:2020/api/v1"

while true; do
  echo ""
  echo "=== CLIENTE INTERATIVO - ESTOQUE VIÁVEL ==="
  select OP in "GET Produtos" "POST Novo Produto" "POST Movimentar Estoque" "PATCH Atualizar Qtd" "DELETE Produto" "GET Categorias" "POST Nova Categoria" "PATCH Atualizar Categoria" "DELETE Categoria" "Sair"; do
    case $REPLY in
      1) curl -s "$BASE/produtos" | jq; break ;;
      2)
        read -p "Nome do produto: " PROD
        read -p "ID Categoria: " CAT
        read -p "Quantidade: " QTD
        read -p "Preço Unitário: " PRECO
        curl -s -X POST "$BASE/produtos" -H "Content-Type: application/json" \
          -d "{\"produto\":\"$PROD\",\"categoriaId\":$CAT,\"quantidade\":$QTD,\"precoUnitario\":$PRECO}" | jq
        break ;;
      3)
        read -p "ID do produto: " ID
        read -p "Tipo (ENTRADA ou SAIDA): " TIPO
        read -p "Quantidade: " QTD
        curl -s -X POST "$BASE/produtos/$ID/movimentar" -H "Content-Type: application/json" \
          -d "{\"tipo\":\"$TIPO\",\"quantidade\":$QTD}" | jq
        break ;;
      4)
        read -p "ID do produto: " ID
        read -p "Nova quantidade: " QTD
        curl -s -X PATCH "$BASE/produtos/$ID" -H "Content-Type: application/json" \
          -d "{\"quantidade\":$QTD}" | jq
        break ;;
      5)
        read -p "ID do produto para deletar: " ID
        curl -s -X DELETE "$BASE/produtos/$ID" | jq
        break ;;
      6) curl -s "$BASE/categorias" | jq; break ;;
      7)
        read -p "Nome da nova categoria: " NOME_CAT
        curl -s -X POST "$BASE/categorias" -H "Content-Type: application/json" \
          -d "{\"nome\":\"$NOME_CAT\"}" | jq
        break ;;
      8)
        read -p "ID da categoria: " ID_CAT
        read -p "Novo nome da categoria: " NOVO_NOME
        curl -s -X PATCH "$BASE/categorias/$ID_CAT" -H "Content-Type: application/json" \
          -d "{\"nome\":\"$NOVO_NOME\"}" | jq
        break ;;
      9)
        read -p "ID da categoria para deletar: " ID_CAT
        curl -s -X DELETE "$BASE/categorias/$ID_CAT" | jq
        break ;;
      10) exit 0 ;;
      *) echo "Opção inválida" ;;
    esac
  done
done
