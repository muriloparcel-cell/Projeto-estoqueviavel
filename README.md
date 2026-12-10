# 🎮 Estoque Viável — Sistema de Gestão de Estoque, ETL & Observabilidade (Loja Gamer)

Projeto de conclusão de curso (**SENAI Campinas**) que integra desenvolvimento **Back-End** (API RESTful em Node.js e Express) com conceitos de **Engenharia de Dados, Automação ETL e Observabilidade** aplicados ao varejo especializado de **Hardware e Produtos Gamer**.

---

## 📐 Arquitetura do Sistema

O sistema opera de forma desacoplada, conectando a camada transacional da API aos pipelines de extração analítica e painéis executivos no terminal:

```text
┌───────────────────────────┐       ┌──────────────────────────────────┐
│  Simulador / Cliente CLI  │──────▶│      API RESTful (Porta 2020)    │
│  (simular_loja_gamer.js / │ HTTP  │  • Rotas & Controllers Modulares │
│   menu_api.sh)            │◀──────│  • Middlewares de Validação      │
└───────────────────────────┘       │  • Telemetria ([FLUXO/TRANSF])   │
                                    └────────────────┬─────────────────┘
                                                     │
                         ┌───────────────────────────┴───────────────────────────┐
                         ▼                                                       ▼
        ┌─────────────────────────────────┐                     ┌─────────────────────────────────┐
        │   Pipeline ETL (Shell / AWK)    │                     │   Dashboard Executivo Widescreen │
        │   • Extração JSON via cURL      │                     │   (dashboard_gamer.js --watch)  │
        │   • Transformação & Status      │                     │   • KPIs & Gráficos de Rosca    │
        │   • Load: dataset_analitico.csv │                     │   • Curva ABC & Alertas Ruptura │
        └─────────────────────────────────┘                     └─────────────────────────────────┘
```

---

## 🚀 Funcionalidades Principais

### 1. API RESTful & Regras de Negócio
* **Gestão de Categorias (8 Verticais Gamer):** `PERIFÉRICOS`, `HARDWARES`, `CONSOLES`, `MOBILIARIO`, `COMPUTADORES`, `AUDIO`, `CONECTIVIDADE` e `ENERGIA`.
* **Propagação Automática:** Atualizações parciais (`PATCH`) no nome de uma categoria refletem automaticamente em todos os produtos vinculados.
* **Controle Transacional de Estoque:** Rotas dedicadas para movimentações de `ENTRADA` (reposição) e `SAIDA` (venda), bloqueando operações que resultem em saldo negativo (`HTTP 400`).
* **Blindagem e Tratamento de Erros:** Middlewares dedicados para validação de schema/payload, verificação de `Content-Type` e padronização de respostas HTTP (`200`, `201`, `400`, `404`, `409`, `422`).

### 2. Engenharia de Dados & Pipeline ETL
* **Extração Automatizada (`pipeline_etl.sh`):** Consome os endpoints da API via `curl` e cruza estoque atual, estoque mínimo e preço unitário.
* **Transformação e Carga:** Gera o arquivo `dataset_analitico.csv` com colunas calculadas (`VALOR_TOTAL` imobilizado e classificação operacional `ESTOQUE_OK`, `ESTOQUE_BAIXO` ou `ESGOTADO`), pronto para consumo em Power BI, Excel ou Python.

### 3. Dashboard Executivo & Observabilidade no Terminal
* **Layout Grid Widescreen (`dashboard_gamer.js`):** Renderização em colunas paralelas no terminal com suporte a atualização em tempo real (`--watch`).
* **Visualização de Dados:** Gráficos de rosca (Donut Charts) trigonométricos em Unicode comparando participação no faturamento vs. volume físico em estoque, além de ranking de **Curva ABC**.
* **Auditoria de Logs (`resultado_execucao.log`):** Monitoramento da saúde da aplicação através de tags estruturadas (`[FLUXO]`, `[TRANSF]`, `[ERRO]`), distribuição de status HTTP (`2xx` vs `4xx`) e identificação de endpoints mais requisitados.

---

## 🔌 Endpoints da API (`/api/v1`)

| Método | Endpoint | Descrição | Status Esperado |
| :--- | :--- | :--- | :--- |
| `GET` | `/categorias` | Lista todas as categorias cadastradas | `200 OK` |
| `POST` | `/categorias` | Cadastra uma nova categoria | `201 Created` |
| `PATCH` | `/categorias/:id` | Atualiza o nome da categoria e propaga aos produtos | `200 OK` / `404` |
| `DELETE` | `/categorias/:id` | Remove categoria (bloqueia se houver produtos vinculados) | `200 OK` / `409` |
| `GET` | `/produtos` | Lista todos os produtos com saldo, preço e categoria | `200 OK` |
| `POST` | `/produtos` | Cadastra um novo SKU no catálogo | `201 Created` / `422` |
| `PATCH` | `/produtos/:id` | Atualiza parcialmente dados de um produto | `200 OK` / `404` |
| `POST` | `/produtos/:id/movimentar` | Registra `ENTRADA` ou `SAIDA` de estoque | `200 OK` / `400` |
| `DELETE` | `/produtos/:id` | Remove um produto do catálogo | `200 OK` / `404` |
| `GET` | `/analytics/movimentacoes` | Retorna o consolidado de entradas e saídas por produto | `200 OK` |

---

## 🛠️ Como Executar o Projeto

### Pré-requisitos
* **Node.js** (v18 ou superior)
* Ambiente Linux/Bash com `curl` e `jq`

### 1. Instalação e Inicialização do Servidor
```bash
# Instalar dependências do projeto
npm install

# Iniciar a API na porta 2020
node server.js
```

### 2. Demonstração Guiada Completa (Roteiro de Banca)
Em um segundo terminal (recomendado em tela cheia), execute o orquestrador interativo:
```bash
./apresentacao_completa.sh
```

### 3. Comandos Individuais Úteis
```bash
# Popular catálogo gamer (16 SKUs) e simular vendas/reposições
node simular_loja_gamer.js

# Gerar dataset CSV via Pipeline ETL
./pipeline_etl.sh

# Abrir Dashboard Executivo Widescreen (atualização única ou ao vivo)
node dashboard_gamer.js
node dashboard_gamer.js --watch

# Abrir cliente interativo para operações CRUD manuais
./menu_api.sh

# Executar suíte de testes automatizados End-to-End (E2E)
./testes_automacao.sh
```

---

## 📂 Estrutura de Arquivos

```text
projeto-estoque/
├── server.js                    # Ponto de entrada da aplicação Express (Porta 2020)
├── src/
│   ├── routes/                  # Definição de rotas RESTful (produtos, categorias, auth)
│   ├── controllers/             # Regras de negócio, persistência e telemetria
│   └── middlewares/             # Validações de requisição, Content-Type e erros
├── simular_loja_gamer.js        # Gerador de carga transacional (16 produtos + vendas)
├── pipeline_etl.sh              # Extração JSON e exportação para dataset_analitico.csv
├── dashboard_gamer.js           # Painel executivo widescreen e auditoria de logs
├── apresentacao_completa.sh     # Script orquestrador passo a passo para demonstração
├── menu_api.sh                  # Cliente CLI interativo para testes manuais
├── testes_automacao.sh          # Suíte de testes E2E automatizados
├── dataset_analitico.csv        # Base tabular gerada pelo ETL
└── resultado_execucao.log       # Log estruturado de telemetria e requisições HTTP
```

---

## 👨‍💻 Autor

Desenvolvido por **Murilo Parcel** e **Kenzo Masahiro** — Projeto Integrador Back-End & Data Analytics (SENAI Jairo Candido).
