import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ExtendedAtlasPayload } from '../types/extended';
import { formatNumberPt } from '../utils/csvExport';

interface Wave1InventoryViewProps {
  wave1: ExtendedAtlasPayload['wave1'];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

const FOCUS_CLASSES = ['Tumor_CAF_like', 'Ewing_sarcoma_High', 'Ewing_sarcoma_Low', 'CAF_true'];

export const Wave1InventoryView: React.FC<Wave1InventoryViewProps> = ({ wave1, onExportCsv }) => {
  const [mpCohort, setMpCohort] = useState<string>('ALL');
  const [mpSearch, setMpSearch] = useState<string>('');
  const [numbatSample, setNumbatSample] = useState<string>('GSM8148860');
  const [ewsCohort, setEwsCohort] = useState<string>('GSE243347');
  const [cnvCohort, setCnvCohort] = useState<string>('GSE243347');

  const ewsV1Filtered = useMemo(() => {
    return (wave1.ews_v1_clusters ?? [])
      .filter((r) => r.cohort === ewsCohort)
      .sort((a, b) => (b.mean_EWS_activity ?? 0) - (a.mean_EWS_activity ?? 0));
  }, [wave1.ews_v1_clusters, ewsCohort]);

  const infercnvFiltered = useMemo(() => {
    return (wave1.infercnv_clusters ?? [])
      .filter((r) => r.cohort === cnvCohort)
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }, [wave1.infercnv_clusters, cnvCohort]);

  const numbatFiltered = useMemo(() => {
    return wave1.numbat_pcnv
      .filter((r) => r.sample_id === numbatSample && FOCUS_CLASSES.includes(r.class))
      .sort((a, b) => Number(b.median_p_cnv) - Number(a.median_p_cnv));
  }, [wave1.numbat_pcnv, numbatSample]);

  const mpCohorts = useMemo(
    () => Array.from(new Set(wave1.metaprograms.map((m) => m.cohort))),
    [wave1.metaprograms]
  );

  const mpFiltered = useMemo(() => {
    const q = mpSearch.trim().toLowerCase();
    return wave1.metaprograms.filter((m) => {
      if (mpCohort !== 'ALL' && m.cohort !== mpCohort) return false;
      if (!q) return true;
      return `${m.cohort} ${m.MP_id} ${m.MP_label} ${m.best_ref_match} ${m.top_genes}`
        .toLowerCase()
        .includes(q);
    });
  }, [wave1.metaprograms, mpCohort, mpSearch]);

  const handleExport = () => {
    onExportCsv(
      'wave1_auditorias_numbat_slfn11_mps.csv',
      ['Cohort', 'MP_id', 'MP_label', 'n_patients', 'best_ref_match', 'best_jaccard', 'top_genes'],
      mpFiltered.map((m) => [
        m.cohort,
        m.MP_id,
        m.MP_label,
        m.n_patients,
        m.best_ref_match,
        m.best_jaccard,
        m.top_genes,
      ])
    );
  };

  return (
    <section id="s07" className="spread spread--spined" aria-labelledby="h-s07">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Header full-width */}
          <div className="page-full space-y-5 pb-6 border-b border-[var(--rule)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">07 · AUDITORIAS ONDA 1 &amp; VIÉS DE MODALIDADE</p>
                <h2 id="h-s07" className="headline-h2">
                  Validação genética Numbat, meta-análise SLFN11, edgeR sc/sn e Meta-Programas
                </h2>
              </div>
              <button type="button" className="fig-table-btn" onClick={handleExport}>
                <Download className="w-3.5 h-3.5 inline mr-1.5" />
                Exportar MPs (CSV)
              </button>
            </div>
            <p className="body-single max-w-4xl">
              Consolidação completa das auditorias anti-artefato da Onda 1, do papel exato da
              integração <code>integrated</code> e da metodologia de construção dos eixos tumorais e
              espaciais (marcadores, fórmulas e métricas).
            </p>

            {/* Box metodologico: Papel de integrated + Construcao dos Eixos (08, 10a, 09) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div
                className="p-4 space-y-2"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                <div className="kicker">PAPEL DA INTEGRAÇÃO (ÚNICA ATIVA: integrated)</div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink)' }}>
                  Cada estudo humano roda <strong>separadamente</strong> em <code>result/seurat/&lt;G&gt;/</code>.
                  A única integração ativa (<code>enabled: true</code>) é <strong><code>integrated</code> (Nível 1, mesma modalidade)</strong>:
                  junta <strong>apenas</strong> <code>PRJNA1054289</code> (10x 3&prime;) + <code>PRJNA1088440</code> (10x 5&prime;) ={' '}
                  <strong>16.163 células</strong> via <strong>RPCA por estudo</strong> (sem genes Ig/TCR nos HVGs).
                </p>
                <ul className="text-xs space-y-1 list-disc pl-4" style={{ color: 'var(--ink-2)' }}>
                  <li><strong>(a)</strong> Aumentar poder estatístico em 10x scRNA (L-R, PROGENy, células T).</li>
                  <li><strong>(b)</strong> Fornecer a <strong>referência unificada de 14 tipos celulares</strong> (classe única <code>Tumor</code>, 0 células vazadas de <code>GSM7980899</code>) usada no <code>RCTD</code> espacial do <code>GSE322640</code>.</li>
                  <li><code>GSE243347</code>, <code>SCPCP000015</code> e <code>GSE322640</code> <strong>não</strong> são integrados em matriz conjunta (separação validada pelo <code>edgeR</code> abaixo).</li>
                </ul>
              </div>

              <div
                className="p-4 space-y-2"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                <div className="kicker">COMO OS EIXOS FORAM CONSTRUÍDOS (MARCADORES &amp; MÉTRICAS)</div>
                <div className="text-xs space-y-1.5 leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                  <div>
                    <strong style={{ color: 'var(--ink)' }}>Eixo EWS v1 (<code>08_ews_axis</code>):</strong>{' '}
                    <code>AddModuleScore</code> somente dentro de células malignas com <strong>17 alvos UP diretos sem ciclo</strong>{' '}
                    (<code>NR0B1, NKX2-2, PRKCB, CAV1, GSTM4, IL1RAP, STEAP1, EZH2, DKK2, IGF1, CCND1, LEF1, SOX2, NGFR, FCGRT, KDSR, JARID2</code>) vs{' '}
                    <strong>6 DOWN diretos</strong> (<code>TGFBR2, IGFBP3, LOX, DKK1, IGFBP5, CD59</code>). Métrica <strong>intra-amostra</strong>:{' '}
                    <code>EWS_activity = z(UP) − z(DOWN)</code> + tercis (High/Int/Low) + <code>CAF_like = CAF ≥ q67 &amp; EWS-low</code>.
                  </div>
                  <div>
                    <strong style={{ color: 'var(--ink)' }}>Painel Ewing v2 (<code>10a</code>):</strong>{' '}
                    Split ortogonal <code>SetA</code> (50g) vs <code>SetB</code> (50g) vs <code>EWS_Repressed</code> (21g);{' '}
                    <code>EWS_Core_Mean = 0,5·(SetA+SetB)</code>; <code>CAFlikeness_noAmbient</code> = média de <strong>7 genes limpos</strong>{' '}
                    (<code>NT5E, CD44, LMO7, LOX, TGFBI, VIM, ZEB2</code>, excluindo 9 genes ECM ambiente); <code>Tumor_CAF_like ≥ P80</code> intra-tumor.
                  </div>
                  <div>
                    <strong style={{ color: 'var(--ink)' }}>Espacial 8 µm (<code>09_spatial</code> + <code>11b</code>):</strong>{' '}
                    <code>237.198</code> bins <code>8 µm</code> com coordenadas <code>(x,y)</code>, <code>RCTD</code> mascarado (21g removidos; <code>r = 0,92–0,95</code>),{' '}
                    <code>BANKSY (λ=0,20)</code>, <code>w_Tumor &gt; 0,7</code> + WLS puro, borda CAF com permutação <code>3×3 (B=200)</code>, nichos GMM e <code>mistyR ≤24 µm</code>.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Left Page: Numbat p_cnv + SLFN11 clean meta-analysis */}
          <div className="page-left space-y-6 pt-6">
            {/* Numbat block */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    Validação Clonal Numbat (10d) — Probabilidade CNV (p_cnv)
                  </h3>
                  <p className="mono-meta">
                    Dupla referência (TME intratumoral vs 4.455 células não malignas GSM7980899)
                  </p>
                </div>
                <div className="seg-group" role="group" aria-label="Amostra Numbat">
                  {['GSM8148860', 'GSM9079331', 'GSM7980897'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`seg-btn ${numbatSample === s ? 'is-active' : ''}`}
                      onClick={() => setNumbatSample(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="p-4 space-y-3"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                {numbatFiltered.map((r) => {
                  const p = Number(r.median_p_cnv) || 0;
                  const isNegCtrl = r.class === 'CAF_true';
                  const barColor = isNegCtrl
                    ? 'var(--sem-green)'
                    : r.class === 'Tumor_CAF_like'
                    ? 'var(--vermilion)'
                    : 'var(--violet)';
                  return (
                    <div key={`${r.sample_id}-${r.class}`} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold" style={{ color: 'var(--ink)' }}>
                          {r.class}{' '}
                          <span className="mono-meta font-normal">
                            (n={r.n_cells_with_numbat})
                          </span>
                        </span>
                        <span className="font-mono num font-bold" style={{ color: barColor }}>
                          med p_cnv = {formatNumberPt(p, 4)} · ≥0,5:{' '}
                          {formatNumberPt(Number(r.pct_p_cnv_gt05), 1)}%
                        </span>
                      </div>
                      <div
                        className="h-3 w-full overflow-hidden"
                        style={{ background: 'var(--paper)' }}
                      >
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.max(1.5, p * 100)}%`,
                            background: barColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="mono-meta pt-2" style={{ borderTop: '1px solid var(--rule)' }}>
                  Conclusão H4: ≤1 clone CNV tumoral nos 3 BAMs (<code>UNINFORMATIVE_BY_CNV_ONLY</code>);
                  94,77% das 726 células discordantes em GSM8148860 são tumorais verdadeiras.
                </div>
              </div>
            </div>

            {/* SLFN11 Clean Meta-Analysis */}
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                  Meta-Análise Limpa SLFN11 (pós-Numbat, k = 21 amostras / 19 pacientes)
                </h3>
                <p className="mono-meta">
                  Correlação parcial controlada por log10(nUMI) + S.Score + G2M.Score
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="folio-table">
                  <thead>
                    <tr>
                      <th>Subconjunto / Contraste</th>
                      <th className="num">k</th>
                      <th className="num">r (RE)</th>
                      <th className="num">IC 95%</th>
                      <th className="num">p-valor</th>
                      <th className="num">Positivos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wave1.slfn11_meta.map((m) => (
                      <tr key={m.subset}>
                        <td className="font-mono text-[12px]">{m.subset}</td>
                        <td className="num">{m.k}</td>
                        <td
                          className="num font-bold"
                          style={{
                            color: Number(m.p_RE) < 0.05 ? 'var(--violet-ink)' : 'var(--ink-3)',
                          }}
                        >
                          {Number(m.r_RE) >= 0 ? '+' : ''}
                          {formatNumberPt(Number(m.r_RE), 4)}
                        </td>
                        <td className="num mono-meta">
                          [{formatNumberPt(Number(m.ci_lo), 3)}, {formatNumberPt(Number(m.ci_hi), 3)}]
                        </td>
                        <td className="num font-mono text-[11px]">{String(m.p_RE)}</td>
                        <td className="num">
                          {m.n_pos}/{m.k}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Eixo EWS v1 (08_ews_axis) por coorte (todos os 5 scRNA/snRNA) */}
            {ewsV1Filtered.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                      Eixo EWS v1 (08_ews_axis) por Cluster Maligno — Todos os 5 sc/snRNA
                    </h3>
                    <p className="mono-meta">
                      EWS_activity = z(UP_17g) − z(DN_6g) intra-amostra · inclui novos runs de GSE243347 &amp; SCPCP000015
                    </p>
                  </div>
                  <select
                    value={ewsCohort}
                    onChange={(e) => setEwsCohort(e.target.value)}
                    className="folio-select"
                    aria-label="Coorte 08_ews_axis"
                  >
                    {['GSE243347', 'SCPCP000015', 'PRJNA1054289', 'PRJNA1088440', 'integrated'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
                  <table className="folio-table">
                    <thead>
                      <tr>
                        <th>Cluster / Tipo Celular</th>
                        <th className="num">n</th>
                        <th className="num">EWS_act</th>
                        <th className="num">% High</th>
                        <th className="num">% CAF-like</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ewsV1Filtered.map((r) => (
                        <tr key={`${r.cohort}-${r.cluster}`}>
                          <td className="font-mono text-[11px]">
                            <strong>cl{r.cluster}</strong> · {r['Cell.Type']}
                          </td>
                          <td className="num">{r.n}</td>
                          <td
                            className="num font-bold"
                            style={{
                              color:
                                (r.mean_EWS_activity ?? 0) >= 0
                                  ? 'var(--violet-ink)'
                                  : 'var(--vermilion-ink)',
                            }}
                          >
                            {(r.mean_EWS_activity ?? 0) >= 0 ? '+' : ''}
                            {r.mean_EWS_activity !== null
                              ? formatNumberPt(r.mean_EWS_activity, 3)
                              : '—'}
                          </td>
                          <td className="num">
                            {r.pct_high !== null ? `${formatNumberPt(r.pct_high, 1)}%` : '—'}
                          </td>
                          <td className="num">
                            {r.pct_CAF_like !== null ? `${formatNumberPt(r.pct_CAF_like, 1)}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Right Page: edgeR scRNA vs snRNA + Meta-Programs starCAT */}
          <div className="page-right space-y-6 pt-6">
            {/* edgeR scRNA vs snRNA */}
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                  Auditoria Pseudobulk edgeR: scRNA vs snRNA (11.749 genes)
                </h3>
                <p className="mono-meta">
                  Genes centrais de Ewing e alvos de superfície têm viés NULO (FDR &gt; 0,11);
                  MHC-I/ECM enriquecem em scRNA e genes longos intrônicos em snRNA
                </p>
              </div>
              <div
                className="p-4 space-y-2"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                {wave1.edger_sc_vs_sn_key.map((r) => {
                  const lfc = r.logFC ?? 0;
                  const sig = (r.FDR ?? 1) < 0.05;
                  const pct = Math.min(48, (Math.abs(lfc) / 5) * 48);
                  const col = !sig
                    ? 'var(--neutral-data)'
                    : lfc > 0
                    ? 'var(--violet)'
                    : 'var(--vermilion)';
                  return (
                    <div
                      key={r.gene}
                      className="grid items-center gap-2 text-xs"
                      style={{ gridTemplateColumns: '76px 1fr 78px' }}
                    >
                      <span className="font-mono font-semibold" style={{ color: 'var(--ink)' }}>
                        {r.gene}
                      </span>
                      <div className="relative h-3.5" style={{ background: 'var(--paper)' }}>
                        <div
                          className="absolute top-0 bottom-0 w-px"
                          style={{ left: '50%', background: 'var(--ink-3)' }}
                        />
                        <div
                          className="absolute top-0.5 bottom-0.5"
                          style={{
                            left: lfc >= 0 ? '50%' : `${50 - pct}%`,
                            width: `${pct}%`,
                            background: col,
                          }}
                        />
                      </div>
                      <span
                        className="font-mono num text-right text-[11px]"
                        style={{ color: sig ? 'var(--ink)' : 'var(--ink-3)' }}
                      >
                        {lfc >= 0 ? '+' : ''}
                        {formatNumberPt(lfc, 2)} {sig ? '*' : 'ns'}
                      </span>
                    </div>
                  );
                })}
                <div className="flex justify-between mono-meta pt-2" style={{ borderTop: '1px solid var(--rule)' }}>
                  <span style={{ color: 'var(--vermilion-ink)' }}>← Enriquecido scRNA (citosólico)</span>
                  <span>ns = sem viés (FDR &gt; 0,05)</span>
                  <span style={{ color: 'var(--violet-ink)' }}>Enriquecido snRNA (intrônico) →</span>
                </div>
              </div>
            </div>

            {/* Meta-Programs 10b searchable table */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    Meta-Programas NMF / starCAT (10b — 0 MPs de Dissoc_Stress)
                  </h3>
                  <p className="mono-meta">
                    {mpFiltered.length} de {wave1.metaprograms.length} MPs após remoção pré-NMF de 35 IEGs/HSPs
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={mpCohort}
                    onChange={(e) => setMpCohort(e.target.value)}
                    className="folio-select"
                    aria-label="Coorte Meta-Programas"
                  >
                    <option value="ALL">Todas coortes</option>
                    {mpCohorts.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={mpSearch}
                    onChange={(e) => setMpSearch(e.target.value)}
                    placeholder="Filtrar gene ou label..."
                    className="folio-input w-40"
                  />
                </div>
              </div>
              <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                <table className="folio-table">
                  <thead>
                    <tr>
                      <th>Coorte</th>
                      <th>MP</th>
                      <th>Match / Jaccard</th>
                      <th>Top Genes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mpFiltered.map((m, idx) => (
                      <tr key={`${m.cohort}-${m.MP_id}-${idx}`}>
                        <td className="font-mono text-[11px] font-semibold">{m.cohort}</td>
                        <td className="font-mono text-[11px]">
                          {m.MP_id}
                          <div className="mono-meta">{m.MP_label}</div>
                        </td>
                        <td className="mono-meta">
                          {m.best_ref_match} ({m.best_jaccard !== null ? formatNumberPt(m.best_jaccard, 2) : '—'})
                        </td>
                        <td className="font-mono text-[11px]" style={{ color: 'var(--ink-2)' }}>
                          {m.top_genes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* inferCNV vs SCEVAN vs M4 (todos os 5 scRNA/snRNA) */}
            {infercnvFiltered.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                      CNV por Cluster: inferCNV vs SCEVAN vs M4 (5 Coortes sc/snRNA)
                    </h3>
                    <p className="mono-meta">
                      inferCNV coloca 100% dos top 8 clusters em Ewing (resgata falsos-negativos do SCEVAN em GSE243347 e SCPCP000015)
                    </p>
                  </div>
                  <select
                    value={cnvCohort}
                    onChange={(e) => setCnvCohort(e.target.value)}
                    className="folio-select"
                    aria-label="Coorte inferCNV"
                  >
                    {['GSE243347', 'SCPCP000015', 'PRJNA1054289', 'PRJNA1088440', 'integrated'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
                  <table className="folio-table">
                    <thead>
                      <tr>
                        <th className="num">Rank</th>
                        <th>Cluster / Tipo Celular (M4)</th>
                        <th className="num">n</th>
                        <th className="num">inferCNV</th>
                        <th className="num">SCEVAN %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {infercnvFiltered.map((r) => {
                        const isEwing = r['Cell.Type'].toLowerCase().includes('ewing');
                        return (
                          <tr key={`${r.cohort}-${r.cluster}`}>
                            <td className="num font-mono text-[11px]">{r.rank}</td>
                            <td className="font-mono text-[11px]">
                              <strong>cl{r.cluster}</strong> · {r['Cell.Type']}
                            </td>
                            <td className="num">{r.n_cells}</td>
                            <td
                              className="num font-bold font-mono text-[11px]"
                              style={{ color: isEwing ? 'var(--violet-ink)' : 'var(--sem-green-ink)' }}
                            >
                              {r.cnv_score !== null ? formatNumberPt(r.cnv_score, 5) : '—'}
                            </td>
                            <td className="num font-mono text-[11px]">
                              {r.scevan_pct_tumor !== null
                                ? `${formatNumberPt(r.scevan_pct_tumor, 1)}%`
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Full-width Cross-Cohort Directory Architecture Card */}
          <div className="page-full pt-6 border-t border-[var(--rule)] space-y-3">
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                Arquitetura das Pastas <code>wave*_cross_cohort/</code> (Ondas 2, 3, 4 e 5)
              </h3>
              <p className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                <strong>Importante:</strong> <code>*_cross_cohort/</code> <strong>NÃO é integração de matrizes</strong>{' '}
                (não mistura células de estudos/tecnologias diferentes num único Seurat). Cada script lê os datasets
                separadamente em loop ou fontes externas (MSC <code>GSE130020</code>, coortes clínicas BULK e HPA/GTEx)
                e consolida tabelas/gráficos comparativos entre coortes:
              </p>
            </div>
            <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
              <table className="folio-table w-full text-[11px]">
                <thead>
                  <tr>
                    <th className="w-[18%]">Pasta</th>
                    <th className="w-[22%]">Módulo</th>
                    <th>O que faz exatamente (e por que fica em <code>cross_cohort</code>)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-mono font-semibold">wave2_cross_cohort/</td>
                    <td className="font-mono">11c_pseudobulk_targets</td>
                    <td>
                      <strong>Alvos de superfície</strong> (<code>LINGO1, STEAP1, IL1RAP, CD276</code>…): cobertura single e 28 pares bivalentes em todos os tumores (32; 39 com <code>GSE277083</code>) + janela <code>Tumor vs TME</code>; <strong>edgeR scRNA vs snRNA</strong> (5.518 genes com viés técnico + pares <code>GSE243347</code>); e <strong>PROGENy 14 vias &amp; CollecTRI</strong> offline.
                    </td>
                  </tr>
                  <tr>
                    <td className="font-mono font-semibold">wave3_cross_cohort/</td>
                    <td className="font-mono">12a_boolean_plasticity</td>
                    <td>
                      <strong>Rede Booleana estocástica CTMC (23 nós):</strong> compara perfis binarizados das coortes, simula 19 perturbações KO/OE <em>in silico</em> (<code>DBL_CAF_TAM_Blockade Δ = −0,866</code>) e valida <em>out-of-sample</em> contra <code>GSE322640</code> Pré→Pós (4/5).
                    </td>
                  </tr>
                  <tr>
                    <td className="font-mono font-semibold">wave3_cross_cohort/</td>
                    <td className="font-mono">12c_msc_projection</td>
                    <td>
                      <strong>Referência congelada de MSC humana (<code>GSE130020</code>, 96 células):</strong> cria a assinatura MSC uma única vez e projeta separadamente em cada coorte (com máscara anti-ambiente de 21 genes) + comparação Pré→Pós no <code>GSE322640</code>.
                    </td>
                  </tr>
                  <tr>
                    <td className="font-mono font-semibold">wave4_cross_cohort/</td>
                    <td className="font-mono">13c_bulk_survival</td>
                    <td>
                      <strong>Validação clínica em 3 coortes humanas BULK</strong> (<code>GSE17679</code> primário n=32, <code>GSE63157</code> n=85, <code>ICGC BOCA-FR</code> n=57; total n=174 OS / 142 EFS): Cox, Kaplan-Meier e Meta-Análise RE (<code>I²=0%</code>) testando as assinaturas das Ondas 1–4.
                    </td>
                  </tr>
                  <tr>
                    <td className="font-mono font-semibold">wave5_cross_cohort/</td>
                    <td className="font-mono">14b_bulk_multivar_deconv &amp; 14c_target_safety</td>
                    <td>
                      <strong>14b:</strong> Cox multivariado (idade, sexo, estágio metastático, pureza) + Deconvolução celular NNLS (8 estados) nas 3 coortes BULK. <strong>14c:</strong> Segurança <em>off-tumor</em> dos alvos single e bivalentes (lógica AND/OR) nos 50 tecidos humanos normais do HPA Consensus + 37 do GTEx.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

