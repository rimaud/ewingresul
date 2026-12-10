import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type {
  SpatialColocalizationRecord,
  SpatialMistyRecord,
  SpatialNicheRecord,
} from '../types/atlas';
import { formatNumberPt } from '../utils/csvExport';

interface SpatialVisiumViewProps {
  niches: SpatialNicheRecord[];
  coloc50um: SpatialColocalizationRecord[];
  misty: SpatialMistyRecord[];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

export const SpatialVisiumView: React.FC<SpatialVisiumViewProps> = ({
  niches,
  coloc50um,
  misty,
  onExportCsv,
}) => {
  const [nicheFilter, setNicheFilter] = useState<'ALL' | 'collapse' | 'expansion'>('ALL');
  const [colocComp, setColocComp] = useState<'CAF_true' | 'Myeloid'>('CAF_true');
  const [selectedNiche, setSelectedNiche] = useState<string>('N6_Tumor_Core_Pure');

  const filteredNiches = useMemo(() => {
    return [...niches]
      .filter((n) => (nicheFilter === 'ALL' ? true : n.direction === nicheFilter))
      .sort((a, b) => (b.postPct ?? 0) - (a.postPct ?? 0));
  }, [niches, nicheFilter]);

  const activeNicheObj = useMemo(
    () => filteredNiches.find((n) => n.niche === selectedNiche) ?? filteredNiches[0] ?? null,
    [filteredNiches, selectedNiche]
  );

  const handleExport = () => {
    onExportCsv(
      '05_06_07_espacial_visium_hd_sarc037.csv',
      ['Bloco', 'Entidade', 'Pre', 'Pos', 'Fold_ou_Delta', 'Detalhes'],
      [
        ...filteredNiches.map((n) => [
          'Nicho_MultiLamina',
          n.niche,
          n.prePct,
          n.postPct,
          `${n.foldChange ?? ''}x / ${n.deltaPp ?? ''}pp`,
          n.perPatient ?? '',
        ]),
        ...coloc50um.map((c) => [
          `Colocalizacao_50um_${colocComp}`,
          c.patient,
          colocComp === 'CAF_true' ? c.prePct : c.myeloidPrePct,
          colocComp === 'CAF_true' ? c.postPct : c.myeloidPostPct,
          colocComp === 'CAF_true' ? c.foldChange : null,
          `n_tumor50 Pre=${c.nTumorBinsPre ?? ''} Post=${c.nTumorBinsPost ?? ''}`,
        ]),
        ...misty.map((m) => [
          'MISTy_Juxtacrino_24um',
          m.signature,
          m.preValue,
          m.postValue,
          m.gainFold !== null ? `${m.gainFold}x` : '',
          `n_jux_up=${m.nJuxUp ?? ''}/5 | beta_juxCAF ${m.betaCafPre ?? ''}->${m.betaCafPost ?? ''}`,
        ]),
      ]
    );
  };

  return (
    <section id="s05" className="spread spread--spined" aria-labelledby="h-s05">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Top Full-Width Block: 6 Multi-Slide Niches Pre vs Post Trabectedin */}
          <div className="page-full space-y-5 pb-6 border-b border-[var(--rule)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">05 · ESPACIAL VISIUM HD 8 µm · SARC037 (GSE322640)</p>
                <h2 id="h-s05" className="headline-h2">
                  Colapso do núcleo tumoral frio e remodelamento estromal pós-Trabectedin
                </h2>
              </div>

              <div className="seg-group" role="group" aria-label="Filtrar direção dos nichos">
                {(
                  [
                    { id: 'ALL', label: 'Todos 6 Nichos' },
                    { id: 'collapse', label: 'Colapso' },
                    { id: 'expansion', label: 'Expansão' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={nicheFilter === b.id}
                    onClick={() => setNicheFilter(b.id)}
                    className="seg-btn"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Paired Pre vs Post Grouped Horizontal Bar Chart */}
              <div className="xl:col-span-6 table-scroll">
                <div className="flex items-center gap-4 mono-meta mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-3 bg-[var(--neutral-data)] border border-[var(--ink)]" />
                    Pré-Trabectedin (mediana %)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-3 bg-[var(--violet)]" />
                    Pós-Trabectedin (expansão)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-3 bg-[var(--vermilion)]" />
                    Pós-Trabectedin (colapso)
                  </span>
                </div>

                <svg
                  viewBox={`0 0 600 ${Math.max(200, filteredNiches.length * 46 + 34)}`}
                  className="w-full min-w-[480px] h-auto"
                  role="img"
                  aria-label="Nichos espaciais Pré versus Pós-Trabectedin"
                >
                  {[0, 10, 20, 30, 40].map((tick) => {
                    const x = 185 + (tick / 45) * 320;
                    return (
                      <g key={tick}>
                        <line
                          x1={x}
                          y1={6}
                          x2={x}
                          y2={filteredNiches.length * 46 + 6}
                          stroke="var(--rule)"
                          strokeWidth={0.8}
                        />
                        <text
                          x={x}
                          y={filteredNiches.length * 46 + 22}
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

                  {filteredNiches.map((n, idx) => {
                    const y = 10 + idx * 46;
                    const wPre = Math.max(3, ((n.prePct ?? 0) / 45) * 320);
                    const wPost = Math.max(3, ((n.postPct ?? 0) / 45) * 320);
                    const isCollapse = n.direction === 'collapse';
                    return (
                      <g
                        key={n.niche}
                        onClick={() => setSelectedNiche(n.niche)}
                        style={{ cursor: 'pointer' }}
                      >
                        <text
                          x={0}
                          y={y + 18}
                          fill="var(--ink)"
                          fontFamily="var(--font-mono)"
                          fontSize="11.5"
                          fontWeight={selectedNiche === n.niche ? 700 : 500}
                        >
                          {n.niche}
                        </text>
                        <rect
                          x={185}
                          y={y + 2}
                          width={wPre}
                          height={11}
                          fill="var(--neutral-data)"
                          stroke="var(--ink)"
                          strokeWidth={0.6}
                        />
                        <rect
                          x={185}
                          y={y + 16}
                          width={wPost}
                          height={11}
                          fill={isCollapse ? 'var(--vermilion)' : 'var(--violet)'}
                        />
                        <text
                          x={512}
                          y={y + 18}
                          fill={isCollapse ? 'var(--vermilion-ink)' : 'var(--violet-ink)'}
                          fontFamily="var(--font-mono)"
                          fontSize="11.5"
                          fontWeight={600}
                        >
                          {n.foldChange !== null ? `${formatNumberPt(n.foldChange, 1)}×` : '—'}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* 6-Niche Statistical Table */}
              <div className="xl:col-span-6 space-y-3">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Nicho Multi-Lâmina</th>
                        <th className="is-num">Pré %</th>
                        <th className="is-num">Pós %</th>
                        <th className="is-num">Fold</th>
                        <th className="is-num">Δ CLR</th>
                        <th className="is-num">↑ / ↓</th>
                        <th className="is-num">p (t)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNiches.map((n) => (
                        <tr
                          key={n.niche}
                          onClick={() => setSelectedNiche(n.niche)}
                          className={activeNicheObj?.niche === n.niche ? 'is-selected' : ''}
                          style={{ cursor: 'pointer' }}
                        >
                          <td className="font-mono font-medium text-xs">{n.niche}</td>
                          <td className="is-num">{formatNumberPt(n.prePct, 2)}%</td>
                          <td className="is-num font-medium">{formatNumberPt(n.postPct, 2)}%</td>
                          <td
                            className="is-num font-semibold"
                            style={{
                              color:
                                n.direction === 'collapse'
                                  ? 'var(--vermilion-ink)'
                                  : 'var(--violet-ink)',
                            }}
                          >
                            {formatNumberPt(n.foldChange, 2)}×
                          </td>
                          <td className="is-num">{formatNumberPt(n.deltaClr, 2)}</td>
                          <td className="is-num">
                            {n.nPatientsUp ?? '—'}/{n.nPatientsDn ?? '—'}
                          </td>
                          <td className="is-num">{formatNumberPt(n.pairedTP, 3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {activeNicheObj?.perPatient && (
                  <div className="folio-box text-xs space-y-1">
                    <div className="mono-meta">
                      TRAJETÓRIA POR PACIENTE · {activeNicheObj.niche}
                    </div>
                    <p className="font-mono text-[var(--ink)]">{activeNicheObj.perPatient}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Left Page: <=50um Colocalization by Patient */}
          <div className="page-left space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="mono-meta">FIGURA 5.2 · COLOCALIZAÇÃO ≤ 50 µm (5 PARES)</div>
                <h3 className="h3-sub mt-0.5">Exposição Tumoral a {colocComp}</h3>
              </div>
              <div className="seg-group" role="group" aria-label="Selecionar vizinho 50um">
                <button
                  type="button"
                  aria-pressed={colocComp === 'CAF_true'}
                  onClick={() => setColocComp('CAF_true')}
                  className="seg-btn"
                >
                  CAF_true
                </button>
                <button
                  type="button"
                  aria-pressed={colocComp === 'Myeloid'}
                  onClick={() => setColocComp('Myeloid')}
                  className="seg-btn"
                >
                  Myeloid
                </button>
              </div>
            </div>

            <div className="table-scroll">
              <svg
                viewBox={`0 0 580 ${Math.max(190, coloc50um.length * 44 + 34)}`}
                className="w-full min-w-[440px] h-auto"
                role="img"
                aria-label="Colocalização espacial tumoral a 50 micrômetros por paciente"
              >
                {[0, 25, 50, 75, 100].map((tick) => {
                  const x = 68 + (tick / 100) * 350;
                  return (
                    <g key={tick}>
                      <line
                        x1={x}
                        y1={8}
                        x2={x}
                        y2={coloc50um.length * 44 + 8}
                        stroke="var(--rule)"
                        strokeWidth={0.8}
                      />
                      <text
                        x={x}
                        y={coloc50um.length * 44 + 24}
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
                {coloc50um.map((c, idx) => {
                  const y = 24 + idx * 44;
                  const pre = colocComp === 'CAF_true' ? c.prePct ?? 0 : c.myeloidPrePct ?? 0;
                  const post = colocComp === 'CAF_true' ? c.postPct ?? 0 : c.myeloidPostPct ?? 0;
                  const xPre = 68 + (pre / 100) * 350;
                  const xPost = 68 + (post / 100) * 350;
                  const isHero = c.patient === 'P013' || c.patient === 'P015';
                  return (
                    <g key={c.patient}>
                      <text
                        x={0}
                        y={y + 4}
                        fill="var(--ink)"
                        fontFamily="var(--font-mono)"
                        fontSize="12"
                        fontWeight={isHero ? 700 : 500}
                      >
                        {c.patient}
                      </text>
                      <line
                        x1={xPre}
                        y1={y}
                        x2={xPost}
                        y2={y}
                        stroke={post >= pre ? 'var(--violet)' : 'var(--vermilion)'}
                        strokeWidth={isHero ? 3.5 : 2.2}
                      />
                      <circle
                        cx={xPre}
                        cy={y}
                        r={5.5}
                        fill="var(--paper-raised)"
                        stroke="var(--ink)"
                        strokeWidth={1.6}
                      />
                      <circle
                        cx={xPost}
                        cy={y}
                        r={6}
                        fill={post >= pre ? 'var(--violet)' : 'var(--vermilion)'}
                      />
                      <text
                        x={430}
                        y={y + 4}
                        fill="var(--ink)"
                        fontFamily="var(--font-mono)"
                        fontSize="11.5"
                        fontWeight={isHero ? 600 : 400}
                      >
                        {formatNumberPt(pre, 1)}% → {formatNumberPt(post, 1)}%
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="mono-meta">
              ○ Círculo vazado: Pré-Trabectedin · ● Círculo preenchido: Pós-Trabectedin. Destaque CAF_true: P013 (2,3% → 44,8%) e P015 (8,0% → 77,2%).
            </p>
          </div>

          {/* Bottom Right Page: MISTy Multi-View Juxtacrine <=24um */}
          <div className="page-right space-y-4">
            <div>
              <div className="mono-meta">FIGURA 5.3 · MISTy MULTI-VIEW PAREADO (≤ 24 µm)</div>
              <h3 className="h3-sub mt-0.5">Ganho Juxtácrino 1,7× em EWS_Repressed_Mesenchymal</h3>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Assinatura Alvo</th>
                    <th className="is-num">Jux Pré</th>
                    <th className="is-num">Jux Pós</th>
                    <th className="is-num">↑/5</th>
                    <th className="is-num">β juxCAF (Pré→Pós)</th>
                  </tr>
                </thead>
                <tbody>
                  {misty.map((m) => {
                    const isMes = m.signature === 'EWS_Repressed_Mesenchymal';
                    return (
                      <tr key={m.signature} className={isMes ? 'is-selected' : ''}>
                        <td className="font-mono text-xs font-semibold">{m.signature}</td>
                        <td className="is-num">{formatNumberPt(m.preValue, 4)}</td>
                        <td
                          className="is-num font-semibold"
                          style={{ color: isMes ? 'var(--violet-ink)' : 'var(--ink)' }}
                        >
                          {formatNumberPt(m.postValue, 4)}
                          {isMes && m.gainFold ? ` (${formatNumberPt(m.gainFold, 1)}×)` : ''}
                        </td>
                        <td className="is-num">{m.nJuxUp ?? '—'}/5</td>
                        <td className="is-num">
                          {formatNumberPt(m.betaCafPre, 3)} → {formatNumberPt(m.betaCafPost, 3)}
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
                  EWS_Repressed_Mesenchymal sobe de 0,0166 para 0,0287 (~1,7×) no ganho juxtácrino ≤24 µm em 4/5 pares, com aumento de β juxCAF (0,119 → 0,201). Valores com a referência RCTD limpa de 09–10/12/2026.
                </p>
              </div>
              <button type="button" onClick={handleExport} className="fig-table-btn">
                <Download className="w-3.5 h-3.5" />
                CSV Espacial
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
