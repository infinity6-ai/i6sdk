# Compatibilidade SQLite nos Bundles de Inferência: `RIGHT JOIN` e Operadores JSON

Este documento contém a explicação técnica pronta para compartilhar com a equipe/desenvolvedor responsável pela geração das queries SQL embutidas nos bundles SQLite de inferência (`namedqueries`).

---

## Assunto: Compatibilidade das queries nos bundles clientes: `RIGHT JOIN` e operadores `->>`

Olá! Durante os testes de execução de inferência local nos SDKs (Go, Python e Web) em ambientes reais, identificamos incompatibilidades ao executar a query `{model_id}-input` em sistemas Linux que utilizam versões do SQLite anteriores à `3.39`.

Abaixo estão os detalhes e como podemos resolver isso de forma simples diretamente no gerador de queries do bundle:

---

### 1. Substituir `RIGHT JOIN` por `LEFT JOIN`

* **A query atual no bundle:**
  ```sql
  input_skus AS (
      SELECT
          COALESCE(ps.pos, es.pos) AS pos,
          ps.sku_id AS sku_id
      FROM
          params_skus AS ps
          RIGHT JOIN empty_skus AS es ON ps.pos = es.pos
  )
  ```

* **O Problema:**
  O SQLite só adicionou suporte a `RIGHT JOIN` e `FULL OUTER JOIN` na versão **SQLite 3.39.0** (lançada em meados de 2022).
  Muitos ambientes de produção LTS, imagens base do Docker (como Ubuntu 22.04 LTS com Python 3.10 padrão, que vem com o SQLite 3.37.2), além de runtimes em dispositivos móveis e embarcados, utilizam SQLite 3.37.x. Nesses ambientes, a query falha imediatamente com o erro:
  ```text
  sqlite3.OperationalError: RIGHT and FULL OUTER JOINs are not currently supported
  ```

* **A Solução Universal:**
  Basta inverter a ordem das tabelas e utilizar `LEFT JOIN` (que é suportado em absolutamente todas as versões do SQLite desde a versão 1.0):
  ```sql
  input_skus AS (
      SELECT
          COALESCE(ps.pos, es.pos) AS pos,
          ps.sku_id AS sku_id
      FROM
          empty_skus AS es
          LEFT JOIN params_skus AS ps ON es.pos = ps.pos
  )
  ```
  O plano de execução e o resultado lógico são exatamente os mesmos: a tabela fixa `empty_skus` (posições de 1 a 10) é preservada como base, associando os SKUs de entrada (`params_skus`) que casam na posição, e preenchendo com `NULL` onde não houver SKU.

---

### 2. Recomendação Adicional: `json_extract(...)` em vez de `->>`

* **A query atual no bundle:**
  ```sql
  value ->> '$.sku_id' AS sku_id
  ```

* **O Problema:**
  Os operadores de seta (`->` e `->>`) para JSON foram adicionados apenas no **SQLite 3.38.0**. Em versões 3.37 ou inferiores, o parser acusa:
  ```text
  sqlite3.OperationalError: near ">>": syntax error
  ```

* **A Alternativa Universal:**
  Substituir pelo `json_extract()` nativo:
  ```sql
  json_extract(value, '$.sku_id') AS sku_id
  ```
  O `json_extract()` é suportado desde o SQLite 3.9 (lançado em 2015) e funciona nativamente em qualquer build que tenha a extensão JSON ativa.

---

## Benefícios Desta Mudança

1. **Portabilidade Universal Imediata**: Os bundles SQLite passam a rodar perfeitamente em qualquer máquina, servidor Linux LTS, container, aplicativo móvel ou ambiente WebAssembly, independentemente da versão do SQLite do sistema operacional.
2. **Eliminação de Pré-Processamento no Cliente**: Evita a necessidade de os SDKs clientes terem que interceptar, analisar e reescrever o SQL via Regex em tempo de execução antes de enviar para o driver do banco.
3. **Plano de Consulta Determinado**: Garante que o otimizador do SQLite gere o plano de execução nativo sem depender de compatibilidades parciais.
