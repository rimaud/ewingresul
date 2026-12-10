import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type {
  BioTipAnchorRecord,
  LRReproducibleRecord,
  TCellPatientRecord,
} from '../types/atlas';
import { formatNumberPt } from '../utils/csvExport';

interface ImmunoBioTipViewProps {
  tcells: TCellPatientRecord[];
  lrAxes: LRReproducibleRecord[];
  biotipAnchors: BioTipAnchorRecord[];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

const TCELL_METRICS = [
  { key: 'CD8' as const, label: 'CD8+' },
  { key: 'Cyto' as const, label: 'Cyto' },
  { key: 'Tpex' as const, label: 'Tpex' },
  { key: 'Exh' as const, label: 'Exh' },
  { key: 'Treg' as const, label: 'Treg' },
  { key: 'PD1_pos' as const, label: 'PD1+' },
];

export const ImmunoBioTipView: React.FC<ImmunoBioTipViewProps> = ({
  tcells,
  lrAxes,
  biotipAnchors,
  onExportCsv,
}) => {
  const [tCohort, setTCohort] = useState<string>('ALL');
  const [tMetric, setTMetric] = useState<(typeof TCELL_METRICS)[number]['key']>('Tpex');
  const [lrSupport, setLrSupport] = useState<'ALL' | '5' | '3'>('ALL');
  const [lrPathway, setLrPathway] = useState<string>('ALL');
  const [biotipCohortFilter, setBiotipCohortFilter] = useState<'ALL' | '3' | '2'>('ALL');
  const [search, setSearch] = useState('');

  const tCohorts = useMemo(
    () => Array.from(new Set(tcells.map((t) => t.cohort))),
    [tcells]
  );

  const filteredTCells = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...tcells]
      .filter((t) => (tCohort === 'ALL' ? true : t.cohort === tCohort))
      .filter((t) => !q || t.patient.toLowerCase().includes(q) || t.cohort.toLowerCase().includes(q))
      .sort((a, b) => (b[tMetric] ?? -1) - (a[tMetric] ?? -1));
  }, [tcells, tCohort, tMetric, search]);

  const lrPathways = useMemo(
    () => Array.from(new Set(lrAxes.map((r) => r.pathway).filter((p): p is string => Boolean(p)))),
    [lrAxes]
  );

  const filteredLr = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lrAxes.filter((r) => {
      if (lrSupport === '5' && r.cohortsCount !== 5) return false;
      if (lrSupport === '3' && r.cohortsCount !== 3) return false;
      if (lrPathway !== 'ALL' && r.pathway !== lrPathway) return false;
      if (!q) return true;
      return (
        r.axis.toLowerCase().includes(q) ||
        (r.pathway ?? '').toLowerCase().includes(q) ||
        (r.sourceClass ?? '').toLowerCase().includes(q) ||
        (r.targetClass ?? '').toLowerCase().includes(q)
      );
    });
  }, [lrAxes, lrSupport, lrPathway, search]);

  const filteredBioTip = useMemo(() => {
    const q = search.trim().toLowerCase();
    return biotipAnchors.filter((b) => {
      if (biotipCohortFilter === '3' && b.nCohorts !== 3) return false;
      if (biotipCohortFilter === '2' && b.nCohorts !== 2) return false;
      if (!q) return true;
      return (
        b.gene.toLowerCase().includes(q) ||
        (b.cohortsList ?? '').toLowerCase().includes(q)
      );
    });
  }, [biotipAnchors, biotipCohortFilter, search]);

  const maxOcc = useMemo(
    () => Math.max(1, ...biotipAnchors.map((b) => b.occurrences ?? 0)),
    [biotipAnchors]
  );

  const handleExportTCells = () => {
    onExportCsv(
      '08_tcell_states_intratumoral_filtrado.csv',
      ['cohort', 'sample_id', 'n_T_cells', 'CD8_pct', 'Cyto_pct', 'Tpex_pct', 'Exh_pct', 'Treg_pct', 'PD1_pct', 'tumor_med_MHC1_FFPE', 'tumor_mean_SLFN11'],
      filteredTCells.map((t) => [
        t.cohort,
        t.patient,
        t.nTCells,
        t.CD8,
        t.Cyto,
        t.Tpex,
        t.Exh,
        t.Treg,
        t.PD1_pos,
        t.tumorMhc1,
        t.tumorSlfn11,
      ])
    );
  };

  const handleExportLr = () => {
    onExportCsv(
      '10_lr_reproducible_axes_filtrado.csv',
      ['axis', 'pathway', 'sender', 'receiver', 'n_cohorts', 'mean_prob', 'cohorts'],
      filteredLr.map((r) => [
        r.axis,
        r.pathway ?? '',
        r.sourceClass ?? '',
        r.targetClass ?? '',
        r.cohortsCount,
        r.score,
        r.cohortsList ?? '',
      ])
    );
  };

  const handleExportBioTip = () => {
    onExportCsv(
      '09_biotip_cts_anchors_filtrado.csv',
      ['rank', 'gene', 'occurrences', 'n_cohorts', 'cohorts'],
      filteredBioTip.map((b) => [b.rank, b.gene, b.occurrences, b.nCohorts, b.cohortsList ?? ''])
    );
  };

  return (
    <section id="s06" className="spread spread--spined" aria-labelledby="h-s06">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Top Full-Width Block: Intratumoral T-Cell Composition */}
          <div className="page-full space-y-5 pb-6 border-b border-[var(--rule)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">06 · IMUNOLOGIA T, EIXOS L-R &amp; BIOTIP ONDA 3</p>
                <h2 id="h-s06" className="headline-h2">
                  Composição T intratumoral (n ≥ 10), comunicação L-R e âncoras CTS BioTIP
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar paciente T, eixo L-R ou âncora BioTIP..."
                  aria-label="Buscar paciente, eixo L-R ou gene BioTIP"
                  className="folio-input w-64"
                />
                <select
                  value={tCohort}
                  onChange={(e) => setTCohort(e.target.value)}
                  aria-label="Filtrar pacientes T por coorte"
                  className="folio-select"
                >
                  <option value="ALL">Todas coortes ({tcells.length} amostras)</option>
                  {tCohorts.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="seg-group" role="group" aria-label="Estado T para ordenação e gráfico">
                {TCELL_METRICS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={tMetric === m.key}
                    onClick={() => setTMetric(m.key)}
                    className="seg-btn"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={handleExportTCells} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                CSV Células T
              </button>
            </div>

            {/* Horizontal Bar Chart + Compact Multi-State Table */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-6 table-scroll">
                <svg
                  viewBox={`0 0 600 ${Math.max(240, filteredTCells.length * 28 + 30)}`}
                  className="w-full min-w-[460px] h-auto"
                  role="img"
                  aria-label="Percentual do estado de célula T selecionado por paciente"
                >
                  {[0, 15, 30, 45].map((tick) => {
                    const x = 160 + (tick / 50) * 350;
                    return (
                      <g key={tick}>
                        <line
                          x1={x}
                          y1={6}
                          x2={x}
                          y2={filteredTCells.length * 28 + 6}
                          stroke="var(--rule)"
                          strokeWidth={0.8}
                        />
                        <text
                          x={x}
                          y={filteredTCells.length * 28 + 22}
                          textAnchor="middle"
                          fill="var(--ink-3)"
                          fontFamily="var(--font-mono)"
                          fontSize="10.5"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}
                  {filteredTCells.map((t, idx) => {
                    const y = 8 + idx * 28;
                    const val = t[tMetric] ?? 0;
                    const w = Math.max(2, (Math.min(50, val) / 50) * 350);
                    return (
                      <g key={`${t.cohort}-${t.patient}`}>
                        <text
                          x={0}
                          y={y + 14}
                          fill="var(--ink)"
                          fontFamily="var(--font-mono)"
                          fontSize="11"
                          fontWeight={500}
                        >
                          {t.patient}
                        </text>
                        <text
                          x={110}
                          y={y + 14}
                          fill="var(--ink-3)"
                          fontFamily="var(--font-mono)"
                          fontSize="10"
                        >
                          n={t.nTCells}
                        </text>
                        <rect
                          x={160}
                          y={y + 3}
                          width={w}
                          height={14}
                          fill={
                            tMetric === 'Treg' || tMetric === 'Exh'
                              ? 'var(--vermilion)'
                              : tMetric === 'PD1_pos'
                              ? 'var(--magenta)'
                              : 'var(--violet)'
                          }
                        />
                        <text
                          x={160 + w + 7}
                          y={y + 14}
                          fill="var(--ink)"
                          fontFamily="var(--font-mono)"
                          fontSize="11"
                          fontWeight={600}
                        >
                          {formatNumberPt(val, 1)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="xl:col-span-6 table-scroll max-h-[420px] overflow-y-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Amostra</th>
                      <th className="is-num">n T</th>
                      <th className="is-num">CD8</th>
                      <th className="is-num">Cyto</th>
                      <th className="is-num">Tpex</th>
                      <th className="is-num">Exh</th>
                      <th className="is-num">Treg</th>
                      <th className="is-num">PD1+</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTCells.map((t) => (
                      <tr key={`${t.cohort}-${t.patient}`}>
                        <td className="font-mono text-xs">
                          <div className="font-semibold">{t.patient}</div>
                          <div className="mono-meta">{t.cohort}</div>
                        </td>
                        <td className="is-num">{t.nTCells}</td>
                        <td className="is-num">{formatNumberPt(t.CD8, 1)}%</td>
                        <td className="is-num">{formatNumberPt(t.Cyto, 1)}%</td>
                        <td className="is-num font-medium">{formatNumberPt(t.Tpex, 1)}%</td>
                        <td className="is-num">{formatNumberPt(t.Exh, 1)}%</td>
                        <td className="is-num">{formatNumberPt(t.Treg, 1)}%</td>
                        <td className="is-num">{formatNumberPt(t.PD1_pos, 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Bottom Left Page: Reproducible L-R Axes (5/5 & 3/5) */}
          <div className="page-left space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="mono-meta">FIGURA 6.2 · COMUNICAÇÃO LIGANTE–RECEPTOR</div>
                <h3 className="h3-sub mt-0.5">Eixos Reproduzidos 5/5 e 3/5 ({filteredLr.length})</h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="seg-group" role="group" aria-label="Suporte em coortes L-R">
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: '5', label: '5/5 Coortes' },
                    { id: '3', label: '3/5 Coortes' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={lrSupport === b.id}
                    onClick={() => setLrSupport(b.id)}
                    className="seg-btn"
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <select
                value={lrPathway}
                onChange={(e) => setLrPathway(e.target.value)}
                aria-label="Filtrar via L-R"
                className="folio-select"
              >
                <option value="ALL">Todas vias</option>
                {lrPathways.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="table-scroll max-h-[420px] overflow-y-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Eixo L → R</th>
                    <th>Sender → Receiver</th>
                    <th className="is-num">Suporte</th>
                    <th className="is-num">Prob.</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLr.map((r, idx) => (
                    <tr key={`${r.axis}-${r.sourceClass}-${r.targetClass}-${idx}`}>
                      <td className="font-mono text-xs font-semibold whitespace-nowrap">
                        <div>
                          {r.ligand} → {r.receptor}
                        </div>
                        <div className="mono-meta">{r.pathway}</div>
                      </td>
                      <td className="font-mono text-xs">
                        {r.sourceClass} → {r.targetClass}
                      </td>
                      <td
                        className="is-num font-semibold"
                        style={{
                          color:
                            r.cohortsCount === 5 ? 'var(--sem-green-ink)' : 'var(--violet-ink)',
                        }}
                      >
                        {r.cohortsCount}/5
                      </td>
                      <td className="is-num">
                        <span className="inline-flex items-center gap-2 justify-end">
                          <span className="inline-bar-track">
                            <span
                              className="inline-bar-fill"
                              style={{ width: `${Math.min(100, (r.score ?? 0) * 100)}%` }}
                            />
                          </span>
                          <span>{formatNumberPt(r.score, 3)}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="fig-caption">
              <div className="fig-meta">
                <p className="fig-text">
                  5/5 coortes: C1QA/B/C → LRP1, COL1A1/FN1 → CD44, THBS1 → CD47 · 3/5: JAG1 → NOTCH2, VEGFA/B → FLT1 (sem endotélio/pericito anotados no GSE277083 e no GSE322640).
                </p>
              </div>
              <button type="button" onClick={handleExportLr} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                CSV L-R
              </button>
            </div>
          </div>

          {/* Bottom Right Page: BioTIP CTS Anchors Ranking */}
          <div className="page-right space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="mono-meta">FIGURA 6.3 · ONDA 3 — MODELAGEM BOOLEANA</div>
                <h3 className="h3-sub mt-0.5">
                  Genes-Âncora CTS BioTIP ({filteredBioTip.length})
                </h3>
              </div>

              <div className="seg-group" role="group" aria-label="Filtrar recorrência de coortes BioTIP">
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: '3', label: '3 Coortes' },
                    { id: '2', label: '2 Coortes' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={biotipCohortFilter === b.id}
                    onClick={() => setBiotipCohortFilter(b.id)}
                    className="seg-btn"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-scroll max-h-[420px] overflow-y-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-10">#</th>
                    <th>Gene-Âncora</th>
                    <th className="is-num">Coortes</th>
                    <th className="is-num">Ocorrências</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBioTip.map((b) => (
                    <tr
                      key={b.gene}
                      className={b.nCohorts === 3 ? 'is-selected' : ''}
                    >
                      <td className="font-mono text-xs text-[var(--ink-3)]">
                        {String(b.rank ?? 0).padStart(2, '0')}
                      </td>
                      <td>
                        <div className="font-mono text-xs font-semibold">{b.gene}</div>
                        <div className="mono-meta">{b.cohortsList}</div>
                      </td>
                      <td
                        className="is-num font-semibold"
                        style={{
                          color: b.nCohorts === 3 ? 'var(--violet-ink)' : 'var(--ink-2)',
                        }}
                      >
                        {b.nCohorts}
                      </td>
                      <td className="is-num">
                        <span className="inline-flex items-center gap-2 justify-end">
                          <span className="inline-bar-track">
                            <span
                              className="inline-bar-fill"
                              style={{
                                width: `${((b.occurrences ?? 0) / maxOcc) * 100}%`,
                                background:
                                  b.nCohorts === 3 ? 'var(--violet)' : 'var(--vermilion)',
                              }}
                            />
                          </span>
                          <span className="font-semibold w-6 text-right">{b.occurrences}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="fig-caption">
              <div className="fig-meta">
                <p className="fig-text">
                  Âncoras recorrentes em 3 coortes (HMCN1, DCC, DKK2, FN1, CPEB2) e 2 coortes (LSAMP, PAPPA, PRKCB...) priorizadas para a rede booleana da Onda 3.
                </p>
              </div>
              <button type="button" onClick={handleExportBioTip} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                CSV BioTIP
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
