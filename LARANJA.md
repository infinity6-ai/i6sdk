# Ajuste nas Queries SQL de Dashboard SQLite (`relevance-fashion-dash-*`)

Fala, Laranja! Beleza?

Primeiramente, **muito obrigado pelo ajuste anterior nas queries de inferência (`LEFT JOIN` e `json_extract`)!** Testamos nos três SDKs (Go CLI, Python e Web via headless Chrome com OPFS) e a inferência do `fashion-fbt` rodou 100% lisa, baixando o bundle e executando sem nenhum erro.

Durante a criação e execução dos testes end-to-end do módulo de Dashboard (`fashion-dash-funnel`) contra o sandbox do `dectest`, identificamos dois detalhes nas queries analíticas embutidas na tabela `namedqueries` do bundle `results.relevance-fashion-store-dash`:

Abaixo estão os detalhes e a solução recomendada:

---

## 1. Problema: Prefixo `$.params.` no `json_extract`

### O que está acontecendo:
Nas queries atuais de dashboard, o filtro de data está escrito assim:
```sql
WHERE year_month >= json_extract(?1, '$.params.min_year_month')
  AND year_month <= json_extract(?1, '$.params.max_year_month')
```

Os SDKs (Go, Python e Web) recebem o objeto de requisição:
```json
{
  "input": {
    "dataset": "dectest",
    "params": {
      "min_year_month": "2026-01",
      "max_year_month": "2026-12"
    }
  },
  "partitions": { "store_id": "1" }
}
```
E extraem diretamente o conteúdo de `params` para fazer o bind no parâmetro `?1` do SQLite. Ou seja, o JSON que chega no `?1` é diretamente:
```json
{
  "min_year_month": "2026-01",
  "max_year_month": "2026-12"
}
```

### O impacto:
Como `?1` **não tem** uma chave `params` na raiz:
* `json_extract(?1, '$.params.min_year_month')` avalia para **`NULL`**.
* No SQLite, `WHERE year_month >= NULL AND year_month <= NULL` resulta em **`NULL` (falso)** para todas as linhas.
* A query retorna **0 linhas** (`"rows": []`), mesmo existindo 42 registros válidos (de `2026-07` a `2026-12`) na tabela `funil` do sandbox.

### Solução recomendada:
Acessar os campos diretamente na raiz do `?1`, ou usar um `COALESCE` para aceitar ambos os formatos (com ou sem o envelope `params`):
```sql
WHERE year_month >= COALESCE(json_extract(?1, '$.min_year_month'), json_extract(?1, '$.params.min_year_month'))
  AND year_month <= COALESCE(json_extract(?1, '$.max_year_month'), json_extract(?1, '$.params.max_year_month'))
```

*(Esse mesmo padrão `$.params.` se repete em: `relevance-fashion-dash-funnel`, `relevance-fashion-dash-impacted-metrics-by-sku`, `relevance-fashion-dash-display-metrics-status`, `relevance-fashion-dash-attached-revenue`, `relevance-fashion-dash-impacted-metrics-by-showcase-category` e `relevance-fashion-dash-coverage`).*

---

## 2. Problema: Envelope de Resposta (`rows` vs `results.rows`)

### O que está acontecendo:
No final da query `relevance-fashion-dash-funnel`, o resultado é formatado assim:
```sql
SELECT json_object(
    'rows', COALESCE(
        json_group_array(
            json_object(
                'event_type', event_type,
                'from_rec', from_rec,
                'qt_events', qt_events
            )
        ),
        json_array()
    )
) as ret
FROM raw_result;
```
Ou seja, a query retorna:
```json
{
  "rows": [ ... ]
}
```

### O impacto no Go (`i6cli`):
O schema de retorno do Go (`sdkcorez` / `relevancefashiondashfunnel`) define:
```go
type RespOutput struct {
    Results Result `json:"results"`
}
type Result struct {
    Rows []*Row `json:"rows"`
}
```
O unmarshaler do Go espera que o JSON tenha o envelope `"results"`:
```json
{
  "results": {
    "rows": [ ... ]
  }
}
```
Como o JSON gerado pelo SQLite devolve diretamente `{"rows": [...]}`, o Go não encontra a chave `"results"`, e o campo `Results.Rows` fica `nil` (`"rows": null` no output da CLI).

### Solução recomendada:
Encapsular os dados sob a chave `'results'`, compatibilizando com o contrato do schema:
```sql
SELECT json_object(
    'results', json_object(
        'rows', COALESCE(
            json_group_array(
                json_object(
                    'event_type', event_type,
                    'from_rec', from_rec,
                    'qt_events', qt_events
                )
            ),
            json_array()
        )
    )
) as ret
FROM raw_result;
```

---

## Comprovação Empírica (Testes Realizados no Banco do Sandbox)

Fizemos o teste diretamente no arquivo `blob.bin` baixado do cache:

1. **Executando a query atual com o payload padrão dos SDKs (`{"min_year_month": "2026-01", "max_year_month": "2026-12"}`):**
   ```json
   {"rows": []}
   ```
2. **Executando a mesma query passando `{"params": {"min_year_month": "2026-01", "max_year_month": "2026-12"}}`:**
   ```json
   {
     "rows": [
       {"event_type": null, "from_rec": 0, "qt_events": 5},
       {"event_type": "add_to_cart", "from_rec": 0, "qt_events": 10228},
       {"event_type": "add_to_cart", "from_rec": 1, "qt_events": 557},
       {"event_type": "click", "from_rec": 0, "qt_events": 15286},
       {"event_type": "click", "from_rec": 1, "qt_events": 942},
       {"event_type": "purchase", "from_rec": 0, "qt_events": 2655},
       {"event_type": "purchase", "from_rec": 1, "qt_events": 306},
       {"event_type": "remove_from_cart", "from_rec": 0, "qt_events": 1305},
       {"event_type": "remove_from_cart", "from_rec": 1, "qt_events": 82},
       {"event_type": "search", "from_rec": 0, "qt_events": 5320}
     ]
   }
   ```

Se puder dar uma olhada e aplicar esse ajuste no gerador das queries do dashboard analítico, fechamos com chave de ouro tanto o `infer` quanto o `dash` em todos os SDKs!

Valeu demais, Laranja!
