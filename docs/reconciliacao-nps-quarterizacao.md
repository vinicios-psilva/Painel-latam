# Reconciliação: NPS Geral (19 pts) vs. Quarterização (22 / 29 pts) e Mês Recorde (29 pts)

Este documento registra a origem técnica exata das diferenças numéricas entre os blocos do Painel de Indicadores (`NPS`), auditada diretamente em `src/legacy/painel-engine.js` e no snapshot local `src/server/painel-data/npsData.json`.

> **Observação arquitetural:** não há queries `.sql` no repositório para esses cálculos; toda a agregação exibida na tela ocorre em memória no motor cliente (`src/legacy/painel-engine.js`).

---

## 1. Resumo das regras atuais no código

| Bloco da UI | Função / Linha (`painel-engine.js`) | Escopo temporal | Granularidade | Resultado no snapshot local (`npsData.json`) |
| --- | --- | --- | --- | --- |
| **KPI Geral (`#kpi-total-score`)** | `renderTable` (linhas ~1945–1968) | **Todos os meses ativos** em `filterList(npsData)` | Pesquisas (`d + n + p`) | **19 pts** (`n = 81.065`) |
| **Tabela SAG (`TOTAL GERAL`)** | `renderTable` (linhas ~1815–1955) | **Todos os meses ativos** em `filterList(npsData)` | Pesquisas por SAG (`d + n + p`) | **19 pts** (`n = 81.065`) |
| **Quarterização (`TOTAL (NPS)`)** | `renderQuartisEZonasTabela` (linhas ~1229–1300) | **Um mês por coluna** (`m1` e `m2` via `getComparisonMonths`) | Agentes com `tot > 0`, filtrados pelos quartis selecionados (`Q1–Q4`) | **NOV: 22 pts** (`n = 2.017`) *(em produção, DEZ separado aparece como `29 pts`)* |
| **Mês Recorde (`#kpi-best-month`)** | `updateBestMonthGoal` (linhas ~1046–1075) | **Todos os meses de `filterOptions.mes`, sem aplicar filtros** | Pesquisas (`d + n + p`) | **ABRIL · 29 pts** (`n = 6.891`) |
| **Zonas de Eficiência** | `renderHeaderEfficiencyZones` (linhas ~1079–1166) | **Um mês por linha** (`m1` vs `m2` via `getComparisonMonths`) | **Agentes distintos** (`agentMap`), não pesquisas | Percentuais em 1 casa decimal (`pt-BR`) |

### Por que `19 pts` diverge de `22 / 29 pts`?

1. **Período acumulado vs. mês isolado:** o KPI Geral e o `TOTAL GERAL` da tabela SAG somam **todos os meses do recorte ativo** (`filterList(npsData)`). Já a tabela de Quarterização calcula `m1` e `m2` separadamente (`filterList(npsData, m1)` e `filterList(npsData, m2)`).
2. **Quartis selecionáveis:** na Quarterização, `totalScore` considera apenas os quartis ativos em `selectedQuartisTabela` (`Q1–Q4`), e exclui agentes com `tot === 0`.
3. **Recorde histórico global:** `updateBestMonthGoal()` ignora todos os filtros ativos, lendo `npsData` inteiro; por isso `ABRIL (29 pts)` permanece fixo mesmo quando o recorte está filtrado.

### Evidência verificada no snapshot local (`src/server/painel-data/npsData.json`)

| Mês | Total (`d + n + p`) | Detratores (`d`) | Neutros (`n`) | Promotores (`p`) | NPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| JANEIRO | 8.815 | 3.061 | 659 | 5.095 | 23 |
| FEVEREIRO | 7.159 | 2.451 | 470 | 4.238 | 25 |
| MARÇO | 7.864 | 2.629 | 535 | 4.700 | 26 |
| **ABRIL (recorde)** | **6.891** | **2.209** | **490** | **4.192** | **29** |
| MAIO | 6.865 | 2.344 | 464 | 4.057 | 25 |
| JUNHO | 6.831 | 2.731 | 490 | 3.610 | 13 |
| JULHO | 8.047 | 3.561 | 571 | 3.915 | 4 |
| AGOSTO | 9.021 | 3.722 | 680 | 4.619 | 10 |
| SETEMBRO | 9.348 | 3.786 | 614 | 4.948 | 12 |
| OUTUBRO | 8.207 | 2.926 | 551 | 4.730 | 22 |
| **NOVEMBRO (`m2` local)** | **2.017** | **714** | **142** | **1.161** | **22** |
| **TOTAL ACUMULADO (`ALL`)** | **81.065** | **30.134** | **5.666** | **45.265** | **19** |

---

## 2. Achados adicionais de consistência

- **Zonas de Eficiência (`99%` / `101%`):** o código antigo usava `Math.round((val / total) * 100)`. Agora exibe **1 casa decimal em `pt-BR`** (`55,4%`, `0,3%`, `2,3%`, `42,0%` = `100,0%` para `n = 305`; `13,7%`, `11,6%`, `36,7%`, `38,0%` = `100,0%` para `n = 1.000`).
- **Fórmula do `C.V.` na Quarterização (linha ~1323):**
  ```js
  const cvCalc = meanAgents !== 0 ? (stdDevPop / meanAgents) * 6 : 0;
  ```
  Trata-se de uma métrica específica multiplicada por `6` sobre o desvio padrão populacional dos scores dos agentes dividido pela média (não é o coeficiente de variação percentual clássico `std / mean * 100`). Caso a área de negócio deseje o CV clássico, a mudança deve ser aprovada em conjunto com a operação.
- **Categorias técnicas encontradas em `src/server/painel-data/filterOptions.json`:**
  - `sag`: `CHAT ERROR`, `ERRO`, `NO INFORMADO`, `SIP:CRISLANEPINHO...`, `SIP:WEIDYSANTOS01...`
  - `tipo`: `INVALIDO`
  - `estado` / `site` / `modelo` / `turno` / `safra`: `DUMMY`
  - `supervisor`: `-`
  O componente `SagBreakdownTable` sinaliza automaticamente essas categorias com badge `Técnico` e permite ocultá-las.

---

## 3. Queries SQL de referência (para futura migração ao Postgres / Supabase)

### 3.1 KPI Geral (Filtrado) e Consolidado por SAG

```sql
-- Equivalente ao KPI Geral (#kpi-total-score) e à tabela SagBreakdownTable
WITH base AS (
  SELECT
    sag,
    d,
    n,
    p
  FROM nps_records
  WHERE (:mes_list IS NULL OR mes = ANY(:mes_list))
    AND (:sag_list IS NULL OR sag = ANY(:sag_list))
    AND (:exclude_technical = FALSE OR (
      UPPER(TRIM(sag)) NOT IN (
        'N/A', 'OUTRO', 'INVALIDO', 'INVÁLIDO', 'ERROR',
        'CHAT ERROR', 'ERRO', 'NÃO IDENTIFICADO', 'NAO IDENTIFICADO',
        'NO INFORMADO', 'DUMMY'
      )
      AND UPPER(TRIM(sag)) NOT LIKE 'SIP:%'
    ))
)
SELECT
  COALESCE(sag, 'TOTAL GERAL') AS sag,
  SUM(d) AS detratores,
  SUM(n) AS neutros,
  SUM(p) AS promotores,
  SUM(d + n + p) AS total,
  ROUND(((SUM(p) - SUM(d))::numeric / NULLIF(SUM(d + n + p), 0)) * 100) AS score_nps
FROM base
GROUP BY ROLLUP (sag)
ORDER BY (sag IS NULL), score_nps DESC;
```

### 3.2 Quarterização Mensal (`m1` e `m2`)

```sql
-- Equivalente a renderQuartisEZonasTabela() por mês isolado
WITH agentes_mes AS (
  SELECT
    mes,
    COALESCE(NULLIF(TRIM(agente), ''), bp_agente) AS agent_key,
    SUM(d) AS d,
    SUM(n) AS n,
    SUM(p) AS p,
    SUM(d + n + p) AS tot
  FROM nps_records
  WHERE mes = ANY(:comparison_months) -- ex.: ARRAY['NOVEMBRO','DEZEMBRO']
  GROUP BY 1, 2
  HAVING SUM(d + n + p) > 0
),
ranked AS (
  SELECT
    *,
    ROUND(((p - d)::numeric / tot) * 100) AS score,
    NTILE(4) OVER (
      PARTITION BY mes
      ORDER BY ROUND(((p - d)::numeric / tot) * 100) DESC, tot DESC
    ) AS quartil
  FROM agentes_mes
)
SELECT
  mes,
  'Q' || quartil AS quartil,
  COUNT(*) AS agentes,
  SUM(tot) AS volume,
  ROUND(((SUM(p) - SUM(d))::numeric / NULLIF(SUM(tot), 0)) * 100) AS nps_quartil
FROM ranked
GROUP BY mes, quartil
ORDER BY mes, quartil;
```

### 3.3 Zonas de Eficiência por Agente (1 casa decimal)

```sql
-- Equivalente a renderHeaderEfficiencyZones()
WITH agentes_mes AS (
  SELECT
    mes,
    COALESCE(NULLIF(TRIM(agente), ''), bp_agente) AS agent_key,
    SUM(d) AS d,
    SUM(p) AS p,
    SUM(d + n + p) AS tot
  FROM nps_records
  WHERE mes = ANY(:comparison_months)
  GROUP BY 1, 2
  HAVING SUM(d + n + p) > 0
),
zonas AS (
  SELECT
    mes,
    CASE
      WHEN ROUND(((p - d)::numeric / tot) * 100) >= 76 THEN 'Excelência'
      WHEN ROUND(((p - d)::numeric / tot) * 100) >= 51 THEN 'Qualidade'
      WHEN ROUND(((p - d)::numeric / tot) * 100) >= 1  THEN 'Aperfeiçoamento'
      ELSE 'Crítica'
    END AS zona
  FROM agentes_mes
)
SELECT
  mes,
  zona,
  COUNT(*) AS qtd_agentes,
  ROUND((COUNT(*)::numeric / SUM(COUNT(*)) OVER (PARTITION BY mes)) * 100, 1) AS pct_agentes
FROM zonas
GROUP BY mes, zona
ORDER BY mes, zona;
```

### 3.4 Mês Recorde Histórico (sem filtros)

```sql
-- Equivalente a updateBestMonthGoal()
SELECT
  mes,
  SUM(d + n + p) AS total,
  ROUND(((SUM(p) - SUM(d))::numeric / NULLIF(SUM(d + n + p), 0)) * 100) AS score_nps
FROM nps_records
GROUP BY mes
HAVING SUM(d + n + p) > 0
ORDER BY score_nps DESC
LIMIT 1;
```
