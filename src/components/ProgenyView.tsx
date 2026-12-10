import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PROGENY_CELL_CLASSES, type CohortRecord, type ProgenyRow } from '../types/atlas';
import { formatNumberPt } from '../utils/csvExport';

interface ProgenyViewProps {
  progenyRows: ProgenyRow[];
  cohorts: CohortRecord[];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

function getDivergingStyle(val: number | null, maxAbs: number): { bg: string; fg: string } {
  if (val === null || !Number.isFinite(val)) {
    return { bg: 'var(--paper-raised)', fg: 'var(--ink-3)' };
  }
  const norm = Math.max(-1, Math.min(1, val / Math.max(1, maxAbs)));
  if (norm >= 0) {
    const pct = Math.round(14 + norm * 82);
    return {
      bg: `color-mix(in srgb, var(--vermilion) ${pct}%, var(--paper-raised))`,
      fg: norm > 0.55 ? 'var(--on-vermilion)' : 'var(--ink)',
    };
  }
  const pct = Math.round(14 + Math.abs(norm) * 82);
  return {
    bg: `color-mix(in srgb, var(--violet) ${pct}%, var(--paper-raised))`,
    fg: Math.abs(norm) > 0.55 ? 'var(--on-violet)' : 'var(--ink)',
  };
}

export const ProgenyView: React.FC<ProgenyViewProps> = ({
  progenyRows,
  cohorts,
  onExportCsv,
}) => {
  const [selectedCohort, setSelectedCohort] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'pathway' | 'spread' | 'CAF_true' | 'Ewing_sarcoma_High'>(
    'spread'
  );
  const [hovered, setHovered] = useState<{
    pathway: string;
    cls: string;
    value: number | null;
  } | null>(null);

  const cohortOptions = useMemo(() => {
    const set = new Set<string>(['ALL', ...cohorts.map((c) => c.id)]);
    progenyRows.forEach((r) => set.add(r.cohort));
    return Array.from(set);
  }, [cohorts, progenyRows]);

  const activeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = progenyRows
      .filter((r) => r.cohort === selectedCohort)
      .filter((r) => !q || r.pathway.toLowerCase().includes(q));

    return [...list].sort((a, b) => {
      if (sortBy === 'pathway') return a.pathway.localeCompare(b.pathway);
      if (sortBy === 'CAF_true') {
        return (b.scores.CAF_true ?? -999) - (a.scores.CAF_true ?? -999);
      }
      if (sortBy === 'Ewing_sarcoma_High') {
        return (b.scores.Ewing_sarcoma_High ?? -999) - (a.scores.Ewing_sarcoma_High ?? -999);
      }
      const spread = (row: ProgenyRow) => {
        const vals = Object.values(row.scores).filter((v): v is number => v !== null);
        return vals.length >= 2 ? Math.max(...vals) - Math.min(...vals) : 0;
      };
      return spread(b) - spread(a);
    });
  }, [progenyRows, selectedCohort, search, sortBy]);

  const maxAbs = useMemo(() => {
    let m = 4;
    activeRows.forEach((r) => {
      Object.values(r.scores).forEach((v) => {
        if (v !== null && Math.abs(v) > m) m = Math.abs(v);
      });
    });
    return m;
  }, [activeRows]);

  const handleExport = () => {
    onExportCsv(
      `04_progeny_14pathways_${selectedCohort}.csv`,
      ['cohort', 'pathway', ...PROGENY_CELL_CLASSES],
      activeRows.map((r) => [
        r.cohort,
        r.pathway,
        ...PROGENY_CELL_CLASSES.map((cls) => r.scores[cls] ?? null),
      ])
    );
  };

  return (
    <section id="s04" className="spread" aria-labelledby="h-s04">
      <div className="spread-container">
        <div className="spread-grid">
          <div className="page-full space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">04 · VIAS PROGENy (14 VIAS)</p>
                <h2 id="h-s04" className="headline-h2">
                  Gradiente TGFb/Hipóxia em CAF_true e NFkB/TNFa em Myeloid
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedCohort}
                  onChange={(e) => setSelectedCohort(e.target.value)}
                  aria-label="Selecionar coorte PROGENy"
                  className="folio-select"
                >
                  {cohortOptions.map((c) => (
                    <option key={c} value={c}>
                      {c === 'ALL' ? 'ALL (Média 5 coortes)' : c}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar via (TGFb, NFkB, PI3K...)"
                  aria-label="Filtrar via PROGENy"
                  className="folio-input w-52"
                />

                <div className="seg-group" role="group" aria-label="Ordenação das vias">
                  {(
                    [
                      { id: 'spread', label: 'Maior Contraste' },
                      { id: 'CAF_true', label: 'CAF_true' },
                      { id: 'Ewing_sarcoma_High', label: 'Ewing High' },
                      { id: 'pathway', label: 'A–Z' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={sortBy === opt.id}
                      onClick={() => setSortBy(opt.id)}
                      className="seg-btn"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scale Bar & Live Probe */}
            <div className="folio-box flex flex-wrap items-center justify-between gap-4 py-3">
              <div className="font-mono text-xs">
                {hovered ? (
                  <>
                    <strong>{selectedCohort}</strong> · Via <strong>{hovered.pathway}</strong> · Classe{' '}
                    <strong>{hovered.cls}</strong> · Atividade média:{' '}
                    <strong>
                      {hovered.value !== null ? formatNumberPt(hovered.value, 2) : 'N/A (sem células suficientes)'}
                    </strong>
                  </>
                ) : (
                  <span className="text-[var(--ink-2)]">
                    Passe o cursor sobre qualquer célula do heatmap para ler o escore exato da via PROGENy ({selectedCohort}).
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 font-mono text-xs num">
                <span>−{formatNumberPt(maxAbs, 1)}</span>
                <span
                  className="inline-block w-36 h-3 border border-[var(--ink)]"
                  style={{
                    background:
                      'linear-gradient(90deg, var(--violet) 0%, var(--paper-raised) 50%, var(--vermilion) 100%)',
                  }}
                />
                <span>+{formatNumberPt(maxAbs, 1)}</span>
              </div>
            </div>

            {/* Interactive Heatmap Matrix */}
            <div className="table-scroll">
              <table className="w-full border-separate border-spacing-[2px] text-xs">
                <thead>
                  <tr>
                    <th className="text-left py-2 px-3 font-mono text-[11px] text-[var(--ink-3)] border-b border-[var(--ink)]">
                      Via PROGENy ({activeRows.length})
                    </th>
                    {PROGENY_CELL_CLASSES.map((cls) => (
                      <th
                        key={cls}
                        className="text-center py-2 px-3 font-mono text-[11px] font-medium text-[var(--ink)] border-b border-[var(--ink)] whitespace-nowrap"
                      >
                        {cls}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeRows.map((row) => (
                    <tr key={`${row.cohort}-${row.pathway}`}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[var(--ink)] border-b border-[var(--rule)] whitespace-nowrap">
                        {row.pathway}
                      </td>
                      {PROGENY_CELL_CLASSES.map((cls) => {
                        const val = row.scores[cls] ?? null;
                        const { bg, fg } = getDivergingStyle(val, maxAbs);
                        return (
                          <td
                            key={cls}
                            onMouseEnter={() => setHovered({ pathway: row.pathway, cls, value: val })}
                            onMouseLeave={() => setHovered(null)}
                            style={{
                              backgroundColor: bg,
                              color: fg,
                              border: '1px solid var(--rule)',
                              cursor: 'crosshair',
                            }}
                            className="py-2.5 px-3 text-center font-mono num font-medium"
                          >
                            {val !== null ? formatNumberPt(val, 2) : 'N/A'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="fig-caption">
              <div className="fig-meta">
                <p className="fig-text">
                  Coorte {selectedCohort}: valores negativos em Série A (violeta/azul do tema) e valores positivos em Série B (vermelhão do tema). Células N/A refletem ausência de compartimento anotado (T_cell em PROGENy ou Endothelial em Visium HD 8 µm).
                </p>
                <p className="mono-meta">
                  Fonte: ewing_inventory_dashboard_data.json · 04_progeny_14pathways_mean_all6cohorts.csv
                </p>
              </div>
              <button type="button" onClick={handleExport} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                Exportar CSV ({selectedCohort})
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
