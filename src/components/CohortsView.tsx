import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { CohortRecord } from '../types/atlas';
import { COHORT_MODALITIES } from '../data/verifiedBaseline';
import { formatNumberPt } from '../utils/csvExport';

interface CohortsViewProps {
  cohorts: CohortRecord[];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

export const CohortsView: React.FC<CohortsViewProps> = ({ cohorts, onExportCsv }) => {
  const [search, setSearch] = useState('');
  const [modalityFilter, setModalityFilter] = useState<string>('ALL');
  const [waveFilter, setWaveFilter] = useState<'ALL' | 'NUMBAT' | 'SCEVAN' | 'SPATIAL'>('ALL');
  const [scaleMode, setScaleMode] = useState<'linear' | 'log'>('log');
  const [selectedId, setSelectedId] = useState<string>('PRJNA1054289');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cohorts.filter((c) => {
      if (modalityFilter !== 'ALL' && c.modality !== modalityFilter) return false;
      const statusText = `${c.wave1Status} ${c.wave2Status}`.toLowerCase();
      if (waveFilter === 'NUMBAT' && !statusText.includes('numbat')) return false;
      if (waveFilter === 'SCEVAN' && !statusText.includes('scevan')) return false;
      if (waveFilter === 'SPATIAL' && !statusText.includes('spatial')) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        (c.accession ?? '').toLowerCase().includes(q) ||
        c.modality.toLowerCase().includes(q) ||
        (c.platform ?? '').toLowerCase().includes(q) ||
        c.keyFindings.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [cohorts, search, modalityFilter, waveFilter]);

  const selectedCohort = useMemo(
    () => filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? cohorts[0] ?? null,
    [filtered, selectedId, cohorts]
  );

  const maxCells = useMemo(
    () => Math.max(1, ...filtered.map((c) => c.cellsBins ?? 0)),
    [filtered]
  );
  const maxLog = useMemo(() => Math.log10(Math.max(10, maxCells)), [maxCells]);

  const handleExport = () => {
    onExportCsv(
      '01_cohorts_master_inventory_filtrado.csv',
      [
        'cohort_id',
        'accession',
        'modality',
        'n_samples',
        'n_tumors',
        'n_cells_or_bins',
        'platform',
        'wave1_status',
        'wave2_status',
        'key_finding',
      ],
      filtered.map((c) => [
        c.id,
        c.accession ?? '',
        c.modality,
        c.patientsOrSamples,
        c.nTumors,
        c.cellsBins,
        c.platform ?? '',
        c.wave1Status,
        c.wave2Status,
        c.keyFindings.join('; '),
      ])
    );
  };

  return (
    <section id="s02" className="spread spread--spined" aria-labelledby="h-s02">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Left Page: Headline, Filters, Balanced Detail Inspector */}
          <div className="page-left space-y-5">
            <div>
              <p className="kicker">02 · INVENTÁRIO DE COORTES</p>
              <h2 id="h-s02" className="headline-h2">
                Seis grupos humanos, cinco coortes independentes
              </h2>
            </div>

            <p className="body-single">
              Todas as 6 entradas são 100% tecidos humanos com Ondas 1 e 2 concluídas, combinando
              scRNA-seq 10x (3&prime; e 5&prime;), RPCA integrado, CEL-seq2 FACS, snRNA-seq congelado
              sem dissociação enzimática e Visium HD FFPE 8 µm (SARC037).
            </p>

            {/* Filters */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar coorte, accession, plataforma ou achado..."
                  aria-label="Buscar coorte ou achado"
                  className="folio-input flex-1 min-w-[220px]"
                />
                <select
                  value={modalityFilter}
                  onChange={(e) => setModalityFilter(e.target.value)}
                  aria-label="Filtrar por modalidade"
                  className="folio-select"
                >
                  <option value="ALL">Todas modalidades ({cohorts.length})</option>
                  {COHORT_MODALITIES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="seg-group" role="group" aria-label="Filtro de status Onda 1 e 2">
                {(
                  [
                    { id: 'ALL', label: 'Todos (Onda 1+2)' },
                    { id: 'NUMBAT', label: 'Numbat CNV' },
                    { id: 'SCEVAN', label: 'SCEVAN CNV' },
                    { id: 'SPATIAL', label: 'Spatial v2.2' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    aria-pressed={waveFilter === btn.id}
                    onClick={() => setWaveFilter(btn.id)}
                    className="seg-btn"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Group Editorial Detail Inspector */}
            {selectedCohort && (
              <div className="folio-box--ink space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                  <div>
                    <div className="mono-meta">
                      GRUPO SELECIONADO · {selectedCohort.modality}
                    </div>
                    <h3 className="h3-sub font-mono mt-1">{selectedCohort.id}</h3>
                  </div>
                  <span className="mono-meta text-[var(--violet-ink)] font-medium">
                    {selectedCohort.accession ?? 'Humano'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="mono-meta">Células / Bins</div>
                    <div className="text-xl font-mono font-medium num mt-0.5">
                      {formatNumberPt(selectedCohort.cellsBins)}
                    </div>
                  </div>
                  <div>
                    <div className="mono-meta">Amostras</div>
                    <div className="text-xl font-mono font-medium num mt-0.5">
                      {formatNumberPt(selectedCohort.patientsOrSamples)}
                    </div>
                  </div>
                  <div>
                    <div className="mono-meta">Tumores</div>
                    <div className="text-xl font-mono font-medium num mt-0.5">
                      {formatNumberPt(selectedCohort.nTumors)}
                    </div>
                  </div>
                </div>

                <div className="text-xs space-y-1 pt-2 border-t border-[var(--rule)]">
                  <div>
                    <span className="text-[var(--ink-3)]">Plataforma: </span>
                    <span className="font-mono text-[var(--ink)]">{selectedCohort.platform}</span>
                  </div>
                  <div>
                    <span className="text-[var(--ink-3)]">Onda 1: </span>
                    <span className="font-mono text-[var(--ink)]">{selectedCohort.wave1Status}</span>
                  </div>
                  <div>
                    <span className="text-[var(--ink-3)]">Onda 2: </span>
                    <span className="font-mono text-[var(--ink)]">{selectedCohort.wave2Status}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--rule)]">
                  <div className="mono-meta mb-2">ACHADOS-CHAVE</div>
                  <ul className="space-y-1.5 text-sm text-[var(--ink)]">
                    {selectedCohort.keyFindings.map((finding, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-xs text-[var(--violet-ink)] mt-0.5">
                          0{idx + 1}.
                        </span>
                        <span>{finding}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Right Page: SVG Bar Chart + Master Table */}
          <div className="page-right space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="mono-meta">FIGURA 2.1 · VOLUME POR GRUPO</div>
                <h3 className="h3-sub mt-0.5">Células / Bins por Coorte</h3>
              </div>
              <div className="seg-group" role="group" aria-label="Escala do gráfico de barras">
                <button
                  type="button"
                  aria-pressed={scaleMode === 'log'}
                  onClick={() => setScaleMode('log')}
                  className="seg-btn"
                >
                  Log₁₀
                </button>
                <button
                  type="button"
                  aria-pressed={scaleMode === 'linear'}
                  onClick={() => setScaleMode('linear')}
                  className="seg-btn"
                >
                  Linear
                </button>
              </div>
            </div>

            <svg
              viewBox={`0 0 600 ${Math.max(170, filtered.length * 38 + 20)}`}
              className="w-full h-auto"
              role="img"
              aria-label="Gráfico de barras de células ou bins por grupo humano"
            >
              {filtered.map((c, idx) => {
                const y = 8 + idx * 38;
                const val = c.cellsBins ?? 0;
                const ratio =
                  scaleMode === 'log'
                    ? val > 0
                      ? Math.log10(val) / maxLog
                      : 0
                    : val / maxCells;
                const w = Math.max(4, ratio * 330);
                const isSel = selectedCohort?.id === c.id;
                return (
                  <g
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <text
                      x={0}
                      y={y + 16}
                      fill="var(--ink)"
                      fontFamily="var(--font-mono)"
                      fontSize="12"
                      fontWeight={isSel ? 600 : 400}
                    >
                      {c.id}
                    </text>
                    <rect
                      x={130}
                      y={y + 3}
                      width={335}
                      height={18}
                      fill="var(--neutral-data)"
                      opacity={0.45}
                    />
                    <rect
                      x={130}
                      y={y + 3}
                      width={w}
                      height={18}
                      fill={
                        c.modality === 'Visium_HD_8um'
                          ? 'var(--vermilion)'
                          : isSel
                          ? 'var(--violet-600)'
                          : 'var(--violet)'
                      }
                    />
                    <text
                      x={474}
                      y={y + 16}
                      fill="var(--ink)"
                      fontFamily="var(--font-mono)"
                      fontSize="12"
                      fontWeight={500}
                    >
                      {formatNumberPt(c.cellsBins)}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Folio Data Table */}
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Coorte</th>
                    <th>Modalidade</th>
                    <th className="is-num">Amostras</th>
                    <th className="is-num">Tumores</th>
                    <th className="is-num">Células / Bins</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-[var(--ink-3)] py-6">
                        Nenhuma coorte corresponde aos filtros.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className={selectedCohort?.id === c.id ? 'is-selected' : ''}
                        style={{ cursor: 'pointer' }}
                      >
                        <td className="font-mono font-medium">
                          <div>{c.id}</div>
                          <div className="mono-meta">{c.accession}</div>
                        </td>
                        <td className="font-mono text-xs">{c.modality}</td>
                        <td className="is-num">{formatNumberPt(c.patientsOrSamples)}</td>
                        <td className="is-num">{formatNumberPt(c.nTumors)}</td>
                        <td className="is-num font-medium">{formatNumberPt(c.cellsBins)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="fig-caption">
              <div className="fig-meta">
                <p className="fig-text">
                  Clique em qualquer linha ou barra para alternar o painel de achados-chave à esquerda.
                </p>
                <p className="mono-meta">
                  Fonte: ewing_inventory_dashboard_data.json · 01_cohorts_master_inventory.csv
                </p>
              </div>
              <button type="button" onClick={handleExport} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                Exportar CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
