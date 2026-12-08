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
              Consolidação completa das auditorias anti-artefato da Onda 1 e do controle de
              modalidade da Onda 2: prova genética por haplótipo de que{' '}
              <code>Tumor_CAF_like</code> é tumoral (<code>p_cnv = 0,9998–1,0000</code> vs controle
              negativo diploide <code>CAF_true</code>), meta-análise limpa <code>SLFN11 ~ Set A</code>{' '}
              (<code>k = 21</code>), ausência de viés <code>scRNA vs snRNA</code> nos alvos centrais
              de Ewing e catálogo de Meta-Programas <code>starCAT</code> livres de estresse de
              dissociação.
            </p>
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
          </div>
        </div>
      </div>
    </section>
  );
};

