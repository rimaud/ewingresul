# Ewing Sarcoma Human Single-Cell & Spatial Atlas (`ewingresul`)

Painel editorial interativo (React + TypeScript + Tailwind v4 + Vite, 7 temas WCAG 2.2 AA) consolidando **100% dos resultados das Ondas 1, 2, 3, 4 e 5** e a **galeria completa de 77 figuras em alta resolução** do pipeline unificado Snakemake (`Singlecell`), cobrindo exclusivamente tecidos tumorais humanos (zero PDX, zero linhagem, zero organoide).

## Seções do Dashboard (11 Spreads)

1. **01 · Capa & Inventário Geral** — KPIs consolidados (`5` coortes humanas independentes, `280.700` células/bins únicos, `38` tumores para alvos de superfície, `50` artefatos da Onda 2 e `77` plots HD).
2. **02 · Coortes Humanas** — Inventário filtrável por modalidade (`scRNA 10x 3'/5'`, `CEL-seq2`, `snRNA congelado`, `Visium HD 8 µm`).
3. **03 · Alvos de Superfície & Janela Terapêutica (`11c`)** — Comparativo `Tumor vs MaxOff` (`LINGO1 6,06×`, `IL1RAP 2,60×`, `STEAP1 1,95×`; alertas off-tumor em `CD276`, `FGFR1`, `CD44`, `NT5E`) e cobertura single/bivalente por coorte; melhor par `LINGO1 + STEAP1` (`53,8%` de mediana em 38 tumores).
4. **04 · Vias PROGENy 14 Vias (`11c`)** — Heatmap interativo cross-cohort e por coorte individual.
5. **05 · Espacial Visium HD · SARC037 (`09_spatial` + `11b`)** — 6 nichos multi-lâmina Pré → Pós-Trabectedin, colocalização `≤50 µm` por paciente e ganho juxtácrino `mistyR`.
6. **06 · Imunologia T, Comunicação L-R & BioTIP (`11a` + `11d`)** — Estados T intratumorais, eixos L-R `5/5` (`C1QA/B/C → LRP1`, `COL1A1/FN1 → CD44`) e âncoras CTS `BioTIP` para a Onda 3.
7. **07 · Auditorias Onda 1, Metodologia dos Eixos & Integração** — Validação genética `Numbat` (`p_cnv`), `inferCNV` em 5/5 coortes sc/snRNA, meta-análise limpa `SLFN11`, `edgeR` `scRNA vs snRNA`, Meta-Programas `starCAT` (`10b`), a correção de 09–10/12/2026 (bexiga e `integrated` fora do pipeline), e marcadores/fórmulas exatas de `08_ews_axis`, `10a` e `09_spatial`.
8. **08 · Onda 3 — Booleana CTMC (`12a`), Potência/Markov (`12b`) & MSC Congelada (`12c`)** — Trajetórias Gillespie em 4 nichos, triagem de 19 perturbações (`DBL_CAF_TAM_Blockade Δ = −0,866`), validação `GSE322640` calculada dos dados (`2/5` concordantes, `2` parciais, `1` discordante), matrizes de Markov por coorte e projeção mascarada em `GSE130020` (`5/5` coortes).
9. **09 · Onda 4 — Sobrevida BULK (`13c`), Células Híbridas Wrenn 2026 (`13b`), Mieloides (`13a`) & Benchmark (`13d`)** — Forest plot interativo em 3 coortes humanas BULK (`n = 174` OS / `142` EFS, `I² = 0%`: `TAM_C1Q_LRP1 HR = 1,279 p = 0,0485` vs `BioTIP 0,714`, `SLFN11 0,721`, `LINGO1 0,774`), células `Fusion_Hybrid` (`25,2%–34,0%`, prova `Numbat p_cnv = 0,9994–1,0000`, `TGFBR2` 4/5), subtipos `TAM_C1Q_High` + `TAM_SPP1_Profibrotic`, e benchmark `Slingshot` (`ρ = 0,434–0,657`) + `ssGSEA` (`EMT` 4/4 coortes sc/sn).
10. **10 · Onda 5 — Espacial Híbridas (`14a`), Cox Multivariado + NNLS (`14b`), Segurança HPA/GTEx (`14c`) & RNA Velocity (`14d`)** — Distância espacial física `Fusion_Hybrid → TAM_C1Q` menor em `10/10` lâminas (`C1Q×LRP1`, `SPP1×CD44 10,8×`, `TGFB2×TGFBR2 5,1×`); sobrevida multivariada + deconvolução NNLS em 3 coortes BULK (`Frac_CAF_true HR=1,329 p=0,0129`, `Frac_TAM_SPP1 HR=1,314 p=0,0244`, `BioTIP HR=0,647 p=0,0003`, `LINGO1 HR=0,656 p=0,0069`); segurança *off-tumor* em 50 tecidos HPA + 37 GTEx (`LINGO1` nº 1, `score 0,310`; bivalente AND `LINGO1+IL1RAP` máx. `6,3 nTPM` e `LINGO1+STEAP1` máx. `7,7 nTPM`); e validação física por RNA Velocity em BAMs 10x (`GSM8148860` `ρ = 0,983`, bidirecionalidade `0,416`–`0,540`).
11. **11 · Galeria Completa de Plots do Pipeline (`77` figuras HD)** — Figuras reais em PNG de todas as 5 Ondas com filtros por dataset/onda e zoom Lightbox.

---

## Coortes e Separação por Dataset (desde 09–10/12/2026)

- **Cada estudo é processado separadamente** em `result/seurat/<G>/`.
- **Cinco coortes humanas 100% Ewing:** `PRJNA1088440`, `GSE277083` (Goodspeed 2025), `GSE243347`, `SCPCP000015` e `GSE322640` (Visium HD).
- **Sem integração ativa:** `PRJNA1054289`/`GSE250523` (lesão da bexiga, sem `EWSR1::FLI1`) saiu do pipeline principal e o `integrated` foi desligado; `GSM7980899` ficou só como controle negativo suplementar.
- **Referência do `RCTD`** do `GSE322640`: `resource/rctd/reference_10x_clean.rds` = `PRJNA1088440` + `GSE277083` juntados sem integração (10.048 células, 12 classes; sem classe `Smooth_muscle`, redirecionando ~1,6% dos bins musculares para `Pericyte_vSMC`). Com ela, os bins com ≥ 70% de tumor passaram de 0,6–9,8% para 27–91% por lâmina.
- **Auditoria `STEAP1` (cluster 18 de `GSE277083`):** os 99 CAFs da amostra `001_Primary` são Matrix CAFs reais (`DCN 100%`, `LUM 100%`, `COL1A1 98%`, `PDGFRA 88%`, `NKX2-2 3%`) que expressam `STEAP1` endogenamente (`68,7%`, média `2,2` UMIs, máx. `17`), explicando a queda de `4,08× → 1,95×` e reforçando `LINGO1` (`6,06×`, `1%` nesses CAFs) e `LINGO1 + IL1RAP` (lógica AND).

### O que são as pastas `wave*_cross_cohort/` (Ondas 2, 3, 4 e 5)

`*_cross_cohort/` **NÃO é integração de matrizes** — cada script lê os datasets separadamente em loop (ou fontes externas como MSC `GSE130020`, coortes BULK e HPA/GTEx) e grava tabelas comparativas consolidadas:

| Pasta | Módulo | O que faz exatamente (e por que fica em `cross_cohort`) |
| :--- | :--- | :--- |
| **`wave2_cross_cohort/`** | **`11c_pseudobulk_targets`** | • Alvos de superfície (`LINGO1`, `STEAP1`, `IL1RAP`, `CD276`...): cobertura single e dos 28 pares bivalentes em todos os 38 tumores + janela terapêutica `Tumor vs TME` comparando todas as coortes juntas.<br>• `edgeR` `scRNA vs snRNA`: compara pseudobulk de célula inteira contra núcleo congelado (`SCPCP000015`, viés técnico em 5.518 genes) + pares intra-paciente do `GSE243347`.<br>• `PROGENy` 14 vias & `CollecTRI` TFs offline consolidados em todas as classes e coortes. |
| **`wave3_cross_cohort/`** | **`12a_boolean_plasticity`** | • Rede Booleana estocástica CTMC (23 nós): compara perfis binarizados das coortes, simula 19 perturbações KO/OE *in silico* (`DBL_CAF_TAM_Blockade Δ = −0,866`) e faz validação *out-of-sample* contra `GSE322640` Pré→Pós, calculada dos dados pelo critério de 4 de 5 pacientes (`2/5` concordantes). |
| **`wave3_cross_cohort/`** | **`12c_msc_projection`** | • Referência externa congelada de MSC humana (`GSE130020`, 96 células): cria a assinatura de MSC uma única vez e projeta separadamente em cada coorte (com máscara anti-ambiente de 21 genes) + comparação Pré→Pós no `GSE322640`. |
| **`wave4_cross_cohort/`** | **`13c_bulk_survival`** | • Validação clínica em 3 coortes humanas BULK independentes (`GSE17679` primário `n=32`, `GSE63157` `n=85`, `ICGC BOCA-FR` `n=57`; total `n=174` OS / `142` EFS): Cox, Kaplan-Meier e Meta-Análise RE (`I²=0%`) testando as assinaturas das Ondas 1–4. |
| **`wave5_cross_cohort/`** *(novo)* | **`14b_bulk_multivar_deconv`** & **`14c_target_safety`** | • `14b`: Cox multivariado (idade, sexo, estágio metastático, pureza) + Deconvolução celular NNLS (8 estados single-cell) nas 3 coortes BULK.<br>• `14c`: Segurança *off-tumor* dos alvos single e bivalentes (lógica AND/OR) nos 50 tecidos humanos normais do HPA Consensus + 37 do GTEx. |

---

## Como Reproduzir o Pipeline Snakemake (por Dataset Separado ou 3 Ondas Completas)

```bash
cd /mnt/home/rimaud/novo/Singlecell

# 1) Fase 1 (QC -> Cluster -> Estabilidade -> Marcadores -> Template M4):
bash run_pipeline.sh phase1_<G>

# 2) Fase 2 (Aplica anotação curada M4):
bash run_pipeline.sh downstream_<G>

# 3) Fase 3 (CNV SCEVAN + inferCNV — scRNA/snRNA):
bash run_pipeline.sh cnv_<G>

# 4) Onda 1 + Onda 2 + Onda 3 de UM dataset específico (ex.: GSE243347):
bash run_pipeline.sh \
  result/seurat/GSE243347/10a_ewing_panel_v2/res_1.2/merged_ewing_panel_v2.rds \
  result/seurat/GSE243347/10b_genenmf_starcat/res_1.2/metaprograms_spectra_starcat.tsv \
  result/seurat/GSE243347/10c_decoupler/res_1.2/progeny_pathway_activity.csv \
  result/seurat/GSE243347/11a_comm/res_1.2/lr_interactions_summary.csv \
  result/seurat/GSE243347/11d_tcell_biotip/res_1.2/biotip_ic_index_by_state.csv \
  result/seurat/GSE243347/12b_potency_trajectories/res_1.2/potency_by_state_per_patient.csv

# 5) Ou reproduzir as 5 Ondas inteiras nas 5 coortes + 3 coortes BULK + HPA/GTEx de uma vez:
bash run_pipeline.sh all_wave1 all_wave2 all_wave3 all_wave4 all_wave5 --rerun-triggers mtime
```

## Como Rodar Este Dashboard Web Localmente

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # vite build
```

