import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ExtendedAtlasPayload } from '../types/extended';
import { formatNumberPt } from '../utils/csvExport';

interface Wave3ViewProps {
  wave3: ExtendedAtlasPayload['wave3'];
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

const STATES = ['Ewing_sarcoma_High', 'Ewing_sarcoma_Low', 'Tumor_CAF_like'];
const STATE_SHORT: Record<string, string> = {
  Ewing_sarcoma_High: 'EWS_High',
  Ewing_sarcoma_Low: 'EWS_Low',
  Tumor_CAF_like: 'TumCAF',
};

export const Wave3View: React.FC<Wave3ViewProps> = ({ wave3, onExportCsv }) => {
  const [selectedNiche, setSelectedNiche] = useState<string>('Post_Trabectedin_24h');
  const [markovCohort, setMarkovCohort] = useState<string>('GSE243347');
  const [mscMetric, setMscMetric] = useState<'rho' | 'z'>('rho');

  const nichesList = useMemo(
    () => Array.from(new Set(wave3.boolean_trajectories.map((r) => r.niche))),
    [wave3.boolean_trajectories]
  );

  const steadyStates = useMemo(
    () => wave3.boolean_trajectories.filter((r) => Number(r.time) === 50),
    [wave3.boolean_trajectories]
  );

  const activeTraj = useMemo(
    () =>
      wave3.boolean_trajectories
        .filter((r) => r.niche === selectedNiche)
        .sort((a, b) => Number(a.time) - Number(b.time)),
    [wave3.boolean_trajectories, selectedNiche]
  );

  const postPerts = useMemo(
    () =>
      wave3.boolean_perturbations
        .filter((p) => p.background === 'Post_Trabectedin_24h' && p.perturbation !== 'WT_PostTrab')
        .sort((a, b) => Number(a.dP_Tumor_CAF_like) - Number(b.dP_Tumor_CAF_like)),
    [wave3.boolean_perturbations]
  );

  const markovMatrix = useMemo(() => {
    const map = new Map<string, number>();
    wave3.markov_transitions
      .filter((r) => r.cohort === markovCohort)
      .forEach((r) => map.set(`${r.from_state}__${r.to_state}`, r.mean_prob));
    return map;
  }, [wave3.markov_transitions, markovCohort]);

  const mscPivot = useMemo(() => {
    const cohorts = ['PRJNA1088440', 'GSE277083', 'GSE243347', 'SCPCP000015', 'GSE322640'];
    return cohorts.map((c) => {
      const sub = wave3.msc_by_class.filter((r) => r.cohort === c);
      const getVal = (cls: string) => {
        const hit = sub.find((r) => r.cell_class === cls);
        if (!hit) return null;
        return Number(mscMetric === 'rho' ? hit.spearman_MSC_centroid_noAmb : hit.mean_MSC_noAmb_z);
      };
      return {
        cohort: c,
        High: getVal('Ewing_sarcoma_High'),
        Low: getVal('Ewing_sarcoma_Low'),
        TumCAF: getVal('Tumor_CAF_like'),
        CAF: getVal('CAF_true'),
      };
    });
  }, [wave3.msc_by_class, mscMetric]);

  const spatialMscPaired = useMemo(() => {
    const pts = Array.from(new Set(wave3.msc_spatial_pre_post.map((r) => r.patient_id))).sort();
    return pts.map((pt) => {
      const pre = wave3.msc_spatial_pre_post.find((r) => r.patient_id === pt && r.timepoint === 'Pre');
      const post = wave3.msc_spatial_pre_post.find((r) => r.patient_id === pt && r.timepoint === 'Post');
      return {
        patient: pt,
        preRho: pre ? Number(pre.spearman_MSC_centroid_noAmb) : null,
        postRho: post ? Number(post.spearman_MSC_centroid_noAmb) : null,
        preZ: pre ? Number(pre.mean_MSC_noAmb_z) : null,
        postZ: post ? Number(post.mean_MSC_noAmb_z) : null,
      };
    });
  }, [wave3.msc_spatial_pre_post]);

  const handleExport = () => {
    onExportCsv(
      'wave3_perturbacoes_booleanas_12a.csv',
      ['Perturbacao', 'Background', 'P_Tumor_CAF_like', 'dP_Tumor_CAF_like', 'P_MHC1', 'P_SLFN11', 'P_Bivalente'],
      wave3.boolean_perturbations.map((p) => [
        p.perturbation,
        p.background,
        p.P_Tumor_CAF_like,
        p.dP_Tumor_CAF_like,
        p.P_MHC1_B2M,
        p.P_SLFN11,
        p.P_Bivalent_LINGO1_or_IL1RAP,
      ])
    );
  };

  return (
    <section id="s08" className="spread spread--spined" aria-labelledby="h-s08">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Full-width Header */}
          <div className="page-full space-y-5 pb-6 border-b border-[var(--rule)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">08 · ONDA 3 — BOOLEANA CTMC (12a), POTÊNCIA/MARKOV (12b) &amp; MSC (12c)</p>
                <h2 id="h-s08" className="headline-h2">
                  Bloqueio duplo CAF+TAM reverte plasticidade; desdiferenciação MSC em 5/5 coortes
                </h2>
              </div>
              <button type="button" className="fig-table-btn" onClick={handleExport}>
                <Download className="w-3.5 h-3.5 inline mr-1.5" />
                Exportar Triagem 12a (CSV)
              </button>
            </div>
            <p className="body-single max-w-4xl">
              A Onda 3 fecha o ciclo mecanístico: na rede Booleana de 23 nós (<code>N = 2.000</code>{' '}
              trajetórias Gillespie), apenas o bloqueio duplo extrínseco{' '}
              <code>DBL_CAF_TAM_Blockade</code> colapsa <code>Tumor_CAF_like</code> (
              <code>0,983 → 0,117</code>, <code>Δ = −0,866</code>) preservando <code>MHC1 = 0,980</code>{' '}
              e <code>SLFN11 = 0,978</code>. Em paralelo, <code>CytoTRACE</code> + Markov confirmam
              plasticidade reversível bidirecional, e a projeção mascarada na referência humana{' '}
              <code>GSE130020</code> (96 MSCs, sem 21 genes ECM ambiente) confirma aproximação de{' '}
              <code>Tumor_CAF_like</code> às MSCs em <strong>5/5 coortes</strong>.
            </p>
          </div>

          {/* Left Page: 12a Boolean CTMC + Perturbations + GSE322640 Validation */}
          <div className="page-left space-y-6 pt-6">
            {/* CTMC Steady-State & Trajectory */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    12a · Dinâmica Booleana CTMC nos 4 Microambientes (t = 0 → 50)
                  </h3>
                  <p className="mono-meta">Clique no microambiente para ver as curvas estocásticas</p>
                </div>
                <select
                  value={selectedNiche}
                  onChange={(e) => setSelectedNiche(e.target.value)}
                  className="folio-select"
                  aria-label="Selecionar microambiente CTMC"
                >
                  {nichesList.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              {/* SVG Trajectory Plot */}
              <div
                className="p-4"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                <svg viewBox="0 0 520 185" className="w-full h-auto">
                  {[0, 0.25, 0.5, 0.75, 1].map((yVal) => {
                    const y = 155 - yVal * 130;
                    return (
                      <g key={yVal}>
                        <line x1={42} y1={y} x2={500} y2={y} stroke="var(--rule)" strokeWidth={0.7} />
                        <text x={36} y={y + 4} textAnchor="end" fontSize={10} fill="var(--ink-3)">
                          {(yVal * 100).toFixed(0)}%
                        </text>
                      </g>
                    );
                  })}
                  {(
                    [
                      { key: 'P_EWS_High_Core', label: 'EWS_High', color: 'var(--violet)' },
                      { key: 'P_Tumor_CAF_like', label: 'TumCAF', color: 'var(--vermilion)' },
                      { key: 'P_MHC1_B2M', label: 'MHC1', color: 'var(--sem-green)' },
                      { key: 'P_SLFN11', label: 'SLFN11', color: 'var(--magenta)' },
                    ] as const
                  ).map((series) => {
                    const pts = activeTraj
                      .map((r) => {
                        const x = 42 + (Number(r.time) / 50) * 458;
                        const y = 155 - Number(r[series.key]) * 130;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <polyline
                        key={series.key}
                        fill="none"
                        stroke={series.color}
                        strokeWidth={2.4}
                        points={pts}
                      />
                    );
                  })}
                  <text x={42} y={175} fontSize={10} fill="var(--ink-3)">t = 0</text>
                  <text x={270} y={175} textAnchor="middle" fontSize={10} fill="var(--ink-3)">t = 25 (Gillespie)</text>
                  <text x={500} y={175} textAnchor="end" fontSize={10} fill="var(--ink-3)">t = 50</text>
                </svg>
                <div className="flex flex-wrap gap-4 mono-meta mt-2">
                  <span style={{ color: 'var(--violet-ink)' }}>■ EWS_High_Core</span>
                  <span style={{ color: 'var(--vermilion-ink)' }}>■ Tumor_CAF_like</span>
                  <span style={{ color: 'var(--sem-green-ink)' }}>■ MHC1_B2M</span>
                  <span style={{ color: 'var(--magenta)' }}>■ SLFN11</span>
                </div>
              </div>

              {/* Steady state mini table */}
              <div className="overflow-x-auto">
                <table className="folio-table">
                  <thead>
                    <tr>
                      <th>Microambiente (t = 50)</th>
                      <th className="num">EWS_High</th>
                      <th className="num">TumCAF</th>
                      <th className="num">MHC1</th>
                      <th className="num">SLFN11</th>
                      <th className="num">Biv.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {steadyStates.map((s) => (
                      <tr
                        key={s.niche}
                        className="cursor-pointer"
                        style={{
                          background: s.niche === selectedNiche ? 'var(--paper-raised)' : undefined,
                        }}
                        onClick={() => setSelectedNiche(s.niche)}
                      >
                        <td className="font-mono text-[11px] font-semibold">{s.niche}</td>
                        <td className="num">{formatNumberPt(Number(s.P_EWS_High_Core) * 100, 1)}%</td>
                        <td className="num font-bold" style={{ color: 'var(--vermilion-ink)' }}>
                          {formatNumberPt(Number(s.P_Tumor_CAF_like) * 100, 1)}%
                        </td>
                        <td className="num">{formatNumberPt(Number(s.P_MHC1_B2M) * 100, 1)}%</td>
                        <td className="num">{formatNumberPt(Number(s.P_SLFN11) * 100, 1)}%</td>
                        <td className="num">{formatNumberPt(Number(s.P_Bivalent_LINGO1_or_IL1RAP) * 100, 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Perturbation Screen */}
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                  12a · Triagem In Silico de Perturbações (Pós-Trabectedin)
                </h3>
                <p className="mono-meta">
                  ΔP(Tumor_CAF_like) e ΔP(SLFN11) vs WT_PostTrab — destaque para o bloqueio duplo CAF+TAM
                </p>
              </div>
              <div
                className="p-4 space-y-2"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                {postPerts.slice(0, 10).map((p) => {
                  const dTum = Number(p.dP_Tumor_CAF_like);
                  const dSlfn = Number(p.dP_SLFN11);
                  const isHero = p.perturbation === 'DBL_CAF_TAM_Blockade';
                  return (
                    <div key={p.perturbation} className="space-y-0.5">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className="font-mono"
                          style={{
                            fontWeight: isHero ? 700 : 500,
                            color: isHero ? 'var(--sem-green-ink)' : 'var(--ink)',
                          }}
                        >
                          {p.perturbation}
                        </span>
                        <span className="font-mono num text-[11px]">
                          TumCAF: <strong style={{ color: dTum < -0.1 ? 'var(--sem-green-ink)' : 'var(--ink)' }}>{dTum >= 0 ? '+' : ''}{formatNumberPt(dTum, 3)}</strong>
                          {' · '}
                          SLFN11: <strong style={{ color: dSlfn > 0.5 ? 'var(--violet-ink)' : 'var(--ink-3)' }}>{dSlfn >= 0 ? '+' : ''}{formatNumberPt(dSlfn, 3)}</strong>
                        </span>
                      </div>
                      <div className="h-2.5 w-full" style={{ background: 'var(--paper)' }}>
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.max(2, Math.abs(dTum) * 100)}%`,
                            background: dTum < -0.1 ? 'var(--sem-green)' : 'var(--neutral-data)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Out-of-sample validation */}
            <div className="space-y-2">
              <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                12a · Validação Out-of-Sample vs GSE322640 Pré → Pós (2/5 Concordantes, 2 Parciais, 1 Discordante; calculada dos dados)
              </h3>
              <div className="overflow-x-auto">
                <table className="folio-table">
                  <thead>
                    <tr>
                      <th>Readout</th>
                      <th className="num">Modelo Δ</th>
                      <th>Empírico GSE322640</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wave3.boolean_validation.map((v) => {
                      const ok = v.concordance.startsWith('CONCORDANTE');
                      return (
                        <tr key={v.readout}>
                          <td className="font-mono text-[11px] font-semibold">{v.readout}</td>
                          <td className="num font-mono text-[11px]">
                            {Number(v.model_delta) >= 0 ? '+' : ''}
                            {formatNumberPt(Number(v.model_delta), 3)}
                          </td>
                          <td className="text-[11px]" style={{ color: 'var(--ink-2)' }}>
                            {v.gse322640_empirical}
                          </td>
                          <td
                            className="font-mono text-[11px] font-bold"
                            style={{ color: ok ? 'var(--sem-green-ink)' : 'var(--sem-amber-ink)' }}
                          >
                            {v.concordance}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Page: 12b Potency & Markov + 12c Frozen MSC GSE130020 */}
          <div className="page-right space-y-6 pt-6">
            {/* 12b Potency & Markov */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    12b · Potência (CytoTRACE) &amp; Transições de Markov (scRNA/snRNA)
                  </h3>
                  <p className="mono-meta">
                    EWS_High &gt; TumCAF &gt; EWS_Low replicado em scRNA e snRNA sob controle CC+nUMI
                  </p>
                </div>
                <select
                  value={markovCohort}
                  onChange={(e) => setMarkovCohort(e.target.value)}
                  className="folio-select"
                  aria-label="Coorte matriz Markov"
                >
                  {wave3.potency_summary.map((p) => (
                    <option key={p.cohort} value={p.cohort}>
                      {p.cohort}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="folio-table">
                  <thead>
                    <tr>
                      <th>Coorte (n pac.)</th>
                      <th className="num">High</th>
                      <th className="num">TumCAF</th>
                      <th className="num">Low</th>
                      <th className="num">r parc. EWS</th>
                      <th>Top +Potência</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wave3.potency_summary.map((p) => (
                      <tr
                        key={p.cohort}
                        className="cursor-pointer"
                        style={{
                          background: p.cohort === markovCohort ? 'var(--paper-raised)' : undefined,
                        }}
                        onClick={() => setMarkovCohort(p.cohort)}
                      >
                        <td className="font-mono text-[11px] font-semibold">
                          {p.cohort} ({p.n_patients})
                        </td>
                        <td className="num font-semibold">
                          {p.pot_EWS_High !== null ? formatNumberPt(p.pot_EWS_High, 3) : '—'}
                        </td>
                        <td className="num">
                          {p.pot_TumCAF !== null ? formatNumberPt(p.pot_TumCAF, 3) : '—'}
                        </td>
                        <td className="num">
                          {p.pot_EWS_Low !== null ? formatNumberPt(p.pot_EWS_Low, 3) : '—'}
                        </td>
                        <td
                          className="num font-bold"
                          style={{
                            color:
                              (p.partial_r_EWS ?? 0) > 0.1
                                ? 'var(--violet-ink)'
                                : 'var(--ink-3)',
                          }}
                        >
                          {p.partial_r_EWS !== null
                            ? `${p.partial_r_EWS >= 0 ? '+' : ''}${formatNumberPt(p.partial_r_EWS, 3)}`
                            : '—'}
                        </td>
                        <td className="font-mono text-[10px]" style={{ color: 'var(--ink-2)' }}>
                          {p.top_pos_genes.slice(0, 3).join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Markov 3x3 Heatmap */}
              <div
                className="p-4 space-y-2"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                <div className="mono-meta font-semibold" style={{ color: 'var(--ink)' }}>
                  Matriz de Transição de Markov — {markovCohort} (Linha = Origem → Coluna = Destino)
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
                  <div className="p-1.5 mono-meta">De \ Para</div>
                  {STATES.map((s) => (
                    <div key={s} className="p-1.5 text-center font-semibold">
                      {STATE_SHORT[s]}
                    </div>
                  ))}
                  {STATES.map((fs) => (
                    <React.Fragment key={fs}>
                      <div className="p-2 font-semibold flex items-center">{STATE_SHORT[fs]}</div>
                      {STATES.map((ts) => {
                        const val = markovMatrix.get(`${fs}__${ts}`) ?? 0;
                        const alpha = Math.min(0.92, 0.12 + val * 1.15);
                        return (
                          <div
                            key={`${fs}-${ts}`}
                            className="p-2 text-center font-bold num"
                            style={{
                              background: `color-mix(in srgb, var(--violet) ${Math.round(alpha * 100)}%, var(--paper))`,
                              color: val > 0.35 ? 'var(--white)' : 'var(--ink)',
                            }}
                          >
                            {formatNumberPt(val, 2)}
                          </div>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            {/* 12c Frozen Human MSC Reference GSE130020 */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    12c · Projeção MSC Humana Congelada (GSE130020, sem 21 genes ECM)
                  </h3>
                  <p className="mono-meta">
                    Tumor_CAF_like &gt; Ewing_High em 5/5 coortes no Spearman mascarado (17/24 pacientes)
                  </p>
                </div>
                <div className="seg-group" role="group" aria-label="Métrica MSC">
                  <button
                    type="button"
                    className={`seg-btn ${mscMetric === 'rho' ? 'is-active' : ''}`}
                    onClick={() => setMscMetric('rho')}
                  >
                    Spearman Centróide
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${mscMetric === 'z' ? 'is-active' : ''}`}
                    onClick={() => setMscMetric('z')}
                  >
                    MSC_noAmb Z-score
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="folio-table">
                  <thead>
                    <tr>
                      <th>Coorte</th>
                      <th className="num">EWS_High</th>
                      <th className="num">EWS_Low</th>
                      <th className="num">Tumor_CAF_like</th>
                      <th className="num">CAF_true</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mscPivot.map((r) => (
                      <tr key={r.cohort}>
                        <td className="font-mono text-[11px] font-semibold">{r.cohort}</td>
                        <td className="num">{r.High !== null ? formatNumberPt(r.High, 3) : '—'}</td>
                        <td className="num">{r.Low !== null ? formatNumberPt(r.Low, 3) : '—'}</td>
                        <td className="num font-bold" style={{ color: 'var(--vermilion-ink)' }}>
                          {r.TumCAF !== null ? formatNumberPt(r.TumCAF, 3) : '—'}
                        </td>
                        <td className="num font-semibold" style={{ color: 'var(--violet-ink)' }}>
                          {r.CAF !== null ? formatNumberPt(r.CAF, 3) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* GSE322640 Pre -> Post MSC */}
              <div
                className="p-4 space-y-2"
                style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
              >
                <div className="mono-meta font-semibold" style={{ color: 'var(--ink)' }}>
                  GSE322640 Pré → Pós-Trabectedin: Spearman com Centróide MSC Mascarado (4/5 pacientes sobem)
                </div>
                <div className="grid grid-cols-5 gap-2 text-center font-mono text-xs">
                  {spatialMscPaired.map((p) => {
                    const diff = (p.postRho ?? 0) - (p.preRho ?? 0);
                    return (
                      <div
                        key={p.patient}
                        className="p-2"
                        style={{ background: 'var(--paper)', border: '1px solid var(--rule)' }}
                      >
                        <div className="font-bold">{p.patient}</div>
                        <div className="mono-meta text-[10px]">
                          {p.preRho !== null ? formatNumberPt(p.preRho, 3) : '—'} →{' '}
                          {p.postRho !== null ? formatNumberPt(p.postRho, 3) : '—'}
                        </div>
                        <div
                          className="font-bold text-[11px] mt-0.5"
                          style={{ color: diff > 0 ? 'var(--sem-green-ink)' : 'var(--ink-3)' }}
                        >
                          {diff >= 0 ? '+' : ''}
                          {formatNumberPt(diff, 3)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

