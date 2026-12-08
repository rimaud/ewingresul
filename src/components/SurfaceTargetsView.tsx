import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type {
  SurfaceCoverageRecord,
  TherapeuticWindowRecord,
  WindowCategory,
} from '../types/atlas';
import { formatNumberPt } from '../utils/csvExport';

interface SurfaceTargetsViewProps {
  therapeuticWindow: TherapeuticWindowRecord[];
  surfaceCoverage: SurfaceCoverageRecord[];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

const COVERAGE_COHORT_OPTIONS = [
  { id: 'medGt0', label: 'Mediana 32 tumores (>0)' },
  { id: 'medGt05', label: 'Mediana 32 tumores (>0,5)' },
  { id: 'PRJNA1054289', label: 'PRJNA1054289 (resgate IL1RAP)' },
  { id: 'PRJNA1088440', label: 'PRJNA1088440' },
  { id: 'GSE243347', label: 'GSE243347' },
  { id: 'SCPCP000015', label: 'SCPCP000015' },
  { id: 'GSE322640', label: 'GSE322640 (Visium HD)' },
] as const;

type CoverageMetricId = (typeof COVERAGE_COHORT_OPTIONS)[number]['id'];

const CATEGORY_STYLE: Record<
  WindowCategory,
  { label: string; glyph: string; fill: string; ink: string }
> = {
  favorable: {
    label: 'Favorável ≥3×',
    glyph: '●',
    fill: 'var(--sem-green)',
    ink: 'var(--sem-green-ink)',
  },
  moderate: {
    label: 'Intermediário',
    glyph: '▲',
    fill: 'var(--sem-amber)',
    ink: 'var(--sem-amber-ink)',
  },
  off_tumor_alert: {
    label: 'Alerta Off-Tumor',
    glyph: '✖',
    fill: 'var(--sem-red)',
    ink: 'var(--sem-red-ink)',
  },
};

export const SurfaceTargetsView: React.FC<SurfaceTargetsViewProps> = ({
  therapeuticWindow,
  surfaceCoverage,
  onExportCsv,
}) => {
  const [windowMode, setWindowMode] = useState<'ratio' | 'expr'>('ratio');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | WindowCategory>('ALL');
  const [coverageMetric, setCoverageMetric] = useState<CoverageMetricId>('medGt0');
  const [coverageStrategy, setCoverageStrategy] = useState<'ALL' | 'bivalent' | 'single'>('ALL');
  const [search, setSearch] = useState('');

  const filteredWindow = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...therapeuticWindow]
      .filter((r) => {
        if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
        if (!q) return true;
        return r.gene.toLowerCase().includes(q) || (r.maxOffCompartment ?? '').toLowerCase().includes(q);
      })
      .sort((a, b) => (b.ratio ?? -1) - (a.ratio ?? -1));
  }, [therapeuticWindow, categoryFilter, search]);

  const getCovValue = (row: SurfaceCoverageRecord, metric: CoverageMetricId): number => {
    if (metric === 'medGt0') return row.medGt0 ?? 0;
    if (metric === 'medGt05') return row.medGt05 ?? 0;
    return row.byCohort[metric] ?? 0;
  };

  const filteredCoverage = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...surfaceCoverage]
      .filter((r) => {
        if (coverageStrategy !== 'ALL' && r.strategy !== coverageStrategy) return false;
        if (!q) return true;
        return r.targetCombo.toLowerCase().includes(q);
      })
      .sort((a, b) => getCovValue(b, coverageMetric) - getCovValue(a, coverageMetric));
  }, [surfaceCoverage, coverageStrategy, coverageMetric, search]);

  const maxRatio = useMemo(
    () => Math.max(6.2, ...filteredWindow.map((r) => r.ratio ?? 0)),
    [filteredWindow]
  );

  const handleExportWindow = () => {
    onExportCsv(
      '02_surface_targets_therapeutic_window_filtrado.csv',
      ['gene', 'Tumor', 'CAF_true', 'Myeloid', 'Endothelial', 'T_cell', 'MaxOff', 'Ratio_Tumor_MaxOff'],
      filteredWindow.map((r) => [
        r.gene,
        r.tumorExpr,
        r.cafTrue,
        r.myeloid,
        r.endothelial,
        r.tCell,
        r.maxOffExpr,
        r.ratio,
      ])
    );
  };

  const handleExportCoverage = () => {
    onExportCsv(
      '03_surface_targets_coverage_single_bivalent_filtrado.csv',
      [
        'target_type',
        'target_combo',
        'n_tumors',
        'med_gt0',
        'med_gt05',
        'min_gt0',
        'PRJNA1054289',
        'PRJNA1088440',
        'GSE243347',
        'SCPCP000015',
        'GSE322640',
      ],
      filteredCoverage.map((r) => [
        r.strategy === 'bivalent' ? 'Bivalent' : 'Single',
        r.targetCombo,
        r.nTumors,
        r.medGt0,
        r.medGt05,
        r.minGt0,
        r.byCohort.PRJNA1054289 ?? null,
        r.byCohort.PRJNA1088440 ?? null,
        r.byCohort.GSE243347 ?? null,
        r.byCohort.SCPCP000015 ?? null,
        r.byCohort.GSE322640 ?? null,
      ])
    );
  };

  return (
    <section id="s03" className="spread spread--spined" aria-labelledby="h-s03">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Left Page: Therapeutic Window Tumor vs MaxOff */}
          <div className="page-left space-y-5">
            <div>
              <p className="kicker">03 · ALVOS DE SUPERFÍCIE &amp; JANELA TERAPÊUTICA</p>
              <h2 id="h-s03" className="headline-h2">
                LINGO1 e STEAP1 lideram; alerta off-tumor em CD276, FGFR1, CD44 e NT5E
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="seg-group" role="group" aria-label="Filtro de janela terapêutica">
                {(
                  [
                    { id: 'ALL', label: 'Todos (8)' },
                    { id: 'favorable', label: '● Verde' },
                    { id: 'moderate', label: '▲ Âmbar' },
                    { id: 'off_tumor_alert', label: '✖ Alerta' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={categoryFilter === b.id}
                    onClick={() => setCategoryFilter(b.id)}
                    className="seg-btn"
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <div className="seg-group" role="group" aria-label="Modo de visualização">
                <button
                  type="button"
                  aria-pressed={windowMode === 'ratio'}
                  onClick={() => setWindowMode('ratio')}
                  className="seg-btn"
                >
                  Razão (×)
                </button>
                <button
                  type="button"
                  aria-pressed={windowMode === 'expr'}
                  onClick={() => setWindowMode('expr')}
                  className="seg-btn"
                >
                  Tumor vs MaxOff (%)
                </button>
              </div>
            </div>

            {/* SVG Chart */}
            <div className="table-scroll">
              <svg
                viewBox={`0 0 600 ${Math.max(220, filteredWindow.length * 40 + 38)}`}
                className="w-full min-w-[460px] h-auto"
                role="img"
                aria-label="Gráfico comparativo de janela terapêutica Tumor sobre MaxOff"
              >
                {windowMode === 'ratio' ? (
                  <>
                    {[0, 1, 2, 3, 4, 5, 6].map((tick) => {
                      const x = 92 + (tick / maxRatio) * 395;
                      return (
                        <g key={tick}>
                          <line
                            x1={x}
                            y1={8}
                            x2={x}
                            y2={filteredWindow.length * 40 + 10}
                            stroke={
                              tick === 1
                                ? 'var(--sem-red)'
                                : tick === 3
                                ? 'var(--sem-green)'
                                : 'var(--rule)'
                            }
                            strokeDasharray={tick === 1 || tick === 3 ? '4 3' : undefined}
                            strokeWidth={tick === 1 || tick === 3 ? 1.5 : 0.8}
                          />
                          <text
                            x={x}
                            y={filteredWindow.length * 40 + 26}
                            textAnchor="middle"
                            fill="var(--ink-3)"
                            fontFamily="var(--font-mono)"
                            fontSize="11"
                          >
                            {tick}×
                          </text>
                        </g>
                      );
                    })}
                    {filteredWindow.map((r, idx) => {
                      const y = 14 + idx * 40;
                      const st = CATEGORY_STYLE[r.category];
                      const w = Math.max(4, ((r.ratio ?? 0) / maxRatio) * 395);
                      return (
                        <g key={r.gene}>
                          <text
                            x={0}
                            y={y + 16}
                            fill="var(--ink)"
                            fontFamily="var(--font-mono)"
                            fontSize="12"
                            fontWeight={600}
                          >
                            {r.gene}
                          </text>
                          <rect x={92} y={y + 3} width={w} height={18} fill={st.fill} />
                          <text
                            x={92 + w + 8}
                            y={y + 16}
                            fill={st.ink}
                            fontFamily="var(--font-mono)"
                            fontSize="12"
                            fontWeight={600}
                          >
                            {formatNumberPt(r.ratio, 2)}× ({r.maxOffCompartment})
                          </text>
                        </g>
                      );
                    })}
                  </>
                ) : (
                  <>
                    {[0, 20, 40, 60, 80].map((tick) => {
                      const x = 92 + (tick / 85) * 410;
                      return (
                        <g key={tick}>
                          <line
                            x1={x}
                            y1={8}
                            x2={x}
                            y2={filteredWindow.length * 40 + 10}
                            stroke="var(--rule)"
                            strokeWidth={0.8}
                          />
                          <text
                            x={x}
                            y={filteredWindow.length * 40 + 26}
                            textAnchor="middle"
                            fill="var(--ink-3)"
                            fontFamily="var(--font-mono)"
                            fontSize="11"
                          >
                            {tick}%
                          </text>
                        </g>
                      );
                    })}
                    {filteredWindow.map((r, idx) => {
                      const y = 12 + idx * 40;
                      const st = CATEGORY_STYLE[r.category];
                      const wTum = Math.max(2, ((r.tumorExpr ?? 0) / 85) * 410);
                      const wOff = Math.max(2, ((r.maxOffExpr ?? 0) / 85) * 410);
                      return (
                        <g key={r.gene}>
                          <text
                            x={0}
                            y={y + 18}
                            fill="var(--ink)"
                            fontFamily="var(--font-mono)"
                            fontSize="12"
                            fontWeight={600}
                          >
                            {r.gene}
                          </text>
                          <rect x={92} y={y + 2} width={wTum} height={10} fill="var(--violet)" />
                          <rect x={92} y={y + 14} width={wOff} height={10} fill={st.fill} />
                          <text
                            x={510}
                            y={y + 18}
                            fill="var(--ink-2)"
                            fontFamily="var(--font-mono)"
                            fontSize="11"
                          >
                            {formatNumberPt(r.tumorExpr, 1)} / {formatNumberPt(r.maxOffExpr, 1)}%
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
            </div>

            {/* 5-Compartment Matrix Table */}
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Gene</th>
                    <th className="is-num">Tumor%</th>
                    <th className="is-num">CAF</th>
                    <th className="is-num">Myel</th>
                    <th className="is-num">Endo</th>
                    <th className="is-num">T</th>
                    <th className="is-num">MaxOff</th>
                    <th className="is-num">Razão</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWindow.map((r) => {
                    const st = CATEGORY_STYLE[r.category];
                    return (
                      <tr key={r.gene}>
                        <td className="font-mono font-semibold">{r.gene}</td>
                        <td className="is-num font-medium">{formatNumberPt(r.tumorExpr, 1)}</td>
                        <td className="is-num">{formatNumberPt(r.cafTrue, 1)}</td>
                        <td className="is-num">{formatNumberPt(r.myeloid, 1)}</td>
                        <td className="is-num">{formatNumberPt(r.endothelial, 1)}</td>
                        <td className="is-num">{formatNumberPt(r.tCell, 1)}</td>
                        <td className="is-num">{formatNumberPt(r.maxOffExpr, 1)}</td>
                        <td className="is-num font-semibold" style={{ color: st.ink }}>
                          {st.glyph} {formatNumberPt(r.ratio, 2)}×
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="fig-caption">
              <div className="fig-meta">
                <p className="fig-text">
                  Verde: LINGO1 (5,73×) e STEAP1 (4,08×) · Âmbar: IL1RAP (1,91×) · Vermelho: ENPP1 (0,89×), NT5E (0,61×), CD44 (0,57×), FGFR1 (0,42×), CD276 (0,22×).
                </p>
              </div>
              <button type="button" onClick={handleExportWindow} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                CSV Janela
              </button>
            </div>
          </div>

          {/* Right Page: Single vs Bivalent Coverage Comparator */}
          <div className="page-right space-y-5">
            <div>
              <div className="mono-meta">FIGURA 3.2 · 32 TUMORES HUMANOS (36 COMBINAÇÕES)</div>
              <h3 className="h3-sub mt-0.5">Comparador Single vs Bivalente por Coorte</h3>
            </div>

            {/* Verified Rescue Highlight Box */}
            <div className="folio-box--ink text-sm space-y-1">
              <div className="mono-meta" style={{ color: 'var(--sem-amber-ink)' }}>
                RESGATE BIVALENTE EM PRJNA1054289
              </div>
              <p className="text-[var(--ink)]">
                Em <span className="font-mono font-semibold">PRJNA1054289</span>, o alvo único{' '}
                <span className="font-mono font-semibold" style={{ color: 'var(--sem-red-ink)' }}>
                  LINGO1 = 0,0%
                </span>{' '}
                é resgatado por{' '}
                <span className="font-mono font-semibold" style={{ color: 'var(--sem-amber-ink)' }}>
                  IL1RAP = 40,2%
                </span>
                , tornando <span className="font-mono font-semibold">LINGO1 + IL1RAP</span> o par de
                maior mediana global (<span className="font-mono">54,7%</span> em 32 tumores; mínimo{' '}
                <span className="font-mono">8,0%</span>).
              </p>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={coverageMetric}
                onChange={(e) => setCoverageMetric(e.target.value as CoverageMetricId)}
                aria-label="Selecionar coorte ou mediana de cobertura"
                className="folio-select"
              >
                {COVERAGE_COHORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="seg-group" role="group" aria-label="Filtrar Single ou Bivalente">
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: 'bivalent', label: 'Bivalente' },
                    { id: 'single', label: 'Single' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={coverageStrategy === b.id}
                    onClick={() => setCoverageStrategy(b.id)}
                    className="seg-btn"
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar gene ou par..."
                aria-label="Buscar alvo ou combinação"
                className="folio-input flex-1 min-w-[140px]"
              />
            </div>

            {/* Ranked Coverage Table with Inline Bars */}
            <div className="table-scroll max-h-[470px] overflow-y-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Alvo / Combinação</th>
                    <th>Tipo</th>
                    <th className="is-num">Cobertura (%)</th>
                    <th className="is-num">PRJ105</th>
                    <th className="is-num">PRJ108</th>
                    <th className="is-num">GSE243</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCoverage.map((row) => {
                    const activeVal = getCovValue(row, coverageMetric);
                    const isTopRescue =
                      row.targetCombo === 'LINGO1 + IL1RAP' ||
                      row.targetCombo === 'LINGO1 + STEAP1' ||
                      row.targetCombo === 'LINGO1' ||
                      row.targetCombo === 'IL1RAP';
                    return (
                      <tr
                        key={`${row.strategy}-${row.targetCombo}`}
                        className={isTopRescue ? 'is-selected' : ''}
                      >
                        <td className="font-mono font-medium whitespace-nowrap">
                          {row.targetCombo}
                        </td>
                        <td className="mono-meta">
                          {row.strategy === 'bivalent' ? 'Bivalente' : 'Single'}
                        </td>
                        <td className="is-num">
                          <span className="inline-flex items-center gap-2 justify-end">
                            <span className="inline-bar-track">
                              <span
                                className="inline-bar-fill"
                                style={{
                                  width: `${Math.min(100, activeVal)}%`,
                                  background:
                                    activeVal === 0
                                      ? 'var(--sem-red)'
                                      : row.strategy === 'bivalent'
                                      ? 'var(--violet)'
                                      : 'var(--vermilion)',
                                }}
                              />
                            </span>
                            <span className="font-semibold w-12 text-right">
                              {formatNumberPt(activeVal, 1)}%
                            </span>
                          </span>
                        </td>
                        <td className="is-num">{formatNumberPt(row.byCohort.PRJNA1054289, 1)}</td>
                        <td className="is-num">{formatNumberPt(row.byCohort.PRJNA1088440, 1)}</td>
                        <td className="is-num">{formatNumberPt(row.byCohort.GSE243347, 1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="fig-caption">
              <div className="fig-meta">
                <p className="fig-text">
                  Ordenado pela métrica selecionada ({COVERAGE_COHORT_OPTIONS.find((o) => o.id === coverageMetric)?.label}).
                </p>
              </div>
              <button type="button" onClick={handleExportCoverage} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                CSV Cobertura
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
