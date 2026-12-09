import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ExtendedAtlasPayload } from '../types/extended';
import { formatNumberPt } from '../utils/csvExport';

interface Wave4ViewProps {
  wave4: NonNullable<ExtendedAtlasPayload['wave4']>;
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

const MYELOID_COHORTS = ['PRJNA1054289', 'PRJNA1088440', 'integrated', 'GSE243347', 'SCPCP000015'];
const SUBTYPE_COLORS: Record<string, string> = {
  TAM_C1Q_High: 'var(--vermilion)',
  TAM_SPP1_Profibrotic: 'var(--magenta)',
  M1_Inflammatory: 'var(--violet)',
  Monocyte_CD14_FCN1: 'var(--violet-600)',
  cDC_AntigenPresenting: 'var(--ink-2)',
  Proliferating_TAM: 'var(--rule-strong)',
};

const SIG_LABELS: Record<string, string> = {
  Sig_TAM_C1Q_LRP1_Axis: 'TAM C1Q → LRP1 (Eixo 5/5)',
  Sig_TAM_SPP1_Profib: 'TAM SPP1 Profibrótico',
  Gene_CD276: 'CD276 (B7-H3)',
  Gene_NT5E: 'NT5E (CD73)',
  Sig_Tumor_CAF_noAmbient: 'Tumor_CAF_like (7g Limpo)',
  Sig_MSC_noAmbient_Core: 'MSC Core (GSE130020)',
  Sig_Fusion_Hybrid_Wrenn: 'Fusion_Hybrid (Wrenn 2026)',
  Sig_MHC1_AntigenPres: 'MHC-I / Apresentação',
  Gene_IL1RAP: 'IL1RAP (Alvo Superfície)',
  Gene_STEAP1: 'STEAP1 (Alvo Superfície)',
  Gene_TGFB2: 'TGFB2 (Eixo TGF-β)',
  Gene_LINGO1: 'LINGO1 (Alvo #1 · 5,73×)',
  Gene_SLFN11: 'SLFN11 (Quimiossensib.)',
  Sig_BioTIP_CTS_Anchors: 'BioTIP CTS Anchors (7g)',
};

export const Wave4View: React.FC<Wave4ViewProps> = ({ wave4, onExportCsv }) => {
  const [endpoint, setEndpoint] = useState<'OS' | 'EFS'>('OS');
  const [myeloidCohort, setMyeloidCohort] = useState<string>('PRJNA1088440');
  const [benchCohort, setBenchCohort] = useState<string>('GSE243347');

  const metaFiltered = useMemo(() => {
    return wave4.survival_meta
      .filter((r) => r.endpoint === endpoint)
      .sort((a, b) => (b.HR_RE ?? 1) - (a.HR_RE ?? 1));
  }, [wave4.survival_meta, endpoint]);

  const hybridSummaryByCohort = useMemo(() => {
    const cohorts = ['PRJNA1054289', 'PRJNA1088440', 'integrated', 'GSE243347', 'SCPCP000015', 'GSE322640'];
    return cohorts.map((c) => {
      const hyb = wave4.hybrid_quadrants.find((r) => r.cohort === c && r.quadrant === 'Fusion_Hybrid');
      const hi = wave4.hybrid_quadrants.find((r) => r.cohort === c && r.quadrant === 'EWS_High');
      const conv = wave4.hybrid_convergence.find((r) => r.cohort === c && r.metric === 'Convergence_Overall');
      return { cohort: c, hyb, hi, conv };
    });
  }, [wave4.hybrid_quadrants, wave4.hybrid_convergence]);

  const numbatHybridProof = useMemo(
    () => wave4.hybrid_convergence.filter((r) => r.metric.includes('Numbat')),
    [wave4.hybrid_convergence]
  );

  const myeloidFiltered = useMemo(
    () =>
      wave4.myeloid_subtypes
        .filter((r) => r.cohort === myeloidCohort)
        .sort((a, b) => (b.pct_of_myeloid ?? 0) - (a.pct_of_myeloid ?? 0)),
    [wave4.myeloid_subtypes, myeloidCohort]
  );

  const myeloidStacked = useMemo(() => {
    return MYELOID_COHORTS.map((c) => {
      const sub = wave4.myeloid_subtypes.filter((r) => r.cohort === c);
      const getPct = (st: string) => sub.find((r) => r.myeloid_subtype === st)?.pct_of_myeloid ?? 0;
      const tamTotal = +(getPct('TAM_C1Q_High') + getPct('TAM_SPP1_Profibrotic')).toFixed(1);
      return { cohort: c, rows: sub, tamTotal };
    });
  }, [wave4.myeloid_subtypes]);

  const slingshotSummary = useMemo(() => {
    return MYELOID_COHORTS.map((c) => {
      const rows = wave4.benchmark_slingshot.filter((r) => r.cohort === c);
      const rhos = rows
        .map((r) => r.spearman_Slingshot_vs_12b)
        .filter((v): v is number => v !== null)
        .sort((a, b) => a - b);
      const med =
        rhos.length === 0
          ? null
          : rhos.length % 2 === 1
          ? rhos[Math.floor(rhos.length / 2)]
          : (rhos[rhos.length / 2 - 1] + rhos[rhos.length / 2]) / 2;
      return {
        cohort: c,
        nPatients: rows.length,
        medRho: med,
        minRho: rhos[0] ?? null,
        maxRho: rhos[rhos.length - 1] ?? null,
      };
    });
  }, [wave4.benchmark_slingshot]);

  const ssgseaCohortRows = useMemo(
    () =>
      wave4.ssgsea_hallmarks
        .filter((r) => r.cohort === benchCohort && r.delta_TumCAF_minus_High !== null)
        .sort((a, b) => (b.delta_TumCAF_minus_High ?? 0) - (a.delta_TumCAF_minus_High ?? 0)),
    [wave4.ssgsea_hallmarks, benchCohort]
  );

  const maxAbsDelta = useMemo(() => {
    const m = Math.max(...ssgseaCohortRows.map((r) => Math.abs(r.delta_TumCAF_minus_High ?? 0)), 0.01);
    return m;
  }, [ssgseaCohortRows]);

  const handleExportSurvival = () => {
    onExportCsv(
      `wave4_13c_bulk_survival_meta_${endpoint}.csv`,
      ['Endpoint', 'Assinatura', 'k_coortes', 'n_total', 'Eventos', 'HR_RE', 'CI95_lo', 'CI95_hi', 'p_RE', 'I2_pct', 'n_HR_gt1'],
      metaFiltered.map((r) => [
        r.endpoint,
        r.signature,
        r.k_cohorts,
        r.total_n,
        r.total_events,
        r.HR_RE,
        r.CI95_lo,
        r.CI95_hi,
        r.p_RE,
        r.I2_pct,
        r.n_HR_gt1,
      ])
    );
  };

  // Forest plot scale (log HR from 0.45 to 2.0)
  const hrToX = (hr: number) => {
    const lo = Math.log(0.45);
    const hi = Math.log(2.0);
    const clamped = Math.min(2.0, Math.max(0.45, hr));
    return ((Math.log(clamped) - lo) / (hi - lo)) * 100;
  };
  const xOne = hrToX(1.0);

  return (
    <section id="s09" className="spread spread--spined" aria-labelledby="h-s09">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Full-width Header */}
          <div className="page-full space-y-5 pb-6 border-b border-[var(--rule)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">
                  09 · ONDA 4 — SOBREVIDA BULK (13c), HÍBRIDAS WRENN 2026 (13b), MIELOIDES (13a) &amp; BENCHMARK (13d)
                </p>
                <h2 id="h-s09" className="headline-h2">
                  Validação clínica em 174 pacientes humanos, células híbridas malignas e eixo TAM C1Q/SPP1
                </h2>
                <p className="body-single mt-2 max-w-4xl">
                  Pré-registrada em <code>preregistration_wave4_20261208.md</code> (18/18 etapas, 58 artefatos),
                  a Onda 4 conecta o atlas single-cell/espacial diretamente à sobrevida clínica em 3 coortes humanas
                  BULK independentes (<code>GSE17679</code>, <code>GSE63157</code>, <code>ICGC BOCA-FR</code>),
                  valida as células híbridas <code>Fusion_Hybrid</code> (Wrenn &amp; Lawlor <em>Sci Adv</em> 2026)
                  com prova genética <code>Numbat</code> e subtipa a origem celular dos TAMs <code>C1Q+/SPP1+</code>.
                </p>
              </div>
              <button type="button" className="fig-table-btn self-start lg:self-end" onClick={handleExportSurvival}>
                <Download className="w-3.5 h-3.5 inline mr-1.5" />
                CSV Meta-Análise {endpoint} (13c)
              </button>
            </div>

            {/* 4 Hero Wave 4 KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">13c · Pior Sobrevida Global (OS)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--vermilion)' }}>
                  HR = 1,279
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>TAM_C1Q_LRP1</code> · <code>p = 0,0485</code> · <strong>I² = 0%</strong> (3/3 coortes &gt; 1)
                </div>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">13c · Protetores OS / EFS (I² = 0%)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--violet)' }}>
                  0,71 · 0,72 · 0,77
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>BioTIP</code> (p=0,0013), <code>SLFN11</code> (p=0,0051) e <code>LINGO1</code> (p=0,0375)
                </div>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">13b · Fusion_Hybrid (6/6 Coortes)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--ink)' }}>
                  24,9% – 34,0%
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>Numbat p_cnv = 0,9994–1,0000</code> · <code>TGFBR2↑</code> 6/6 · <code>SLFN11</code> preservado
                </div>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">13d · Benchmark Slingshot &amp; ssGSEA</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--ink)' }}>
                  ρ = 0,653 – 0,657
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>GSE243347</code> &amp; <code>SCPCP000015</code> · <code>EMT</code> #1 em 5/5 coortes
                </div>
              </div>
            </div>
          </div>

          {/* LEFT PAGE: 13c Bulk Survival Forest Plot + 13a Myeloid Subtypes */}
          <div className="page-left space-y-6">
            {/* 13c Forest Plot */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    13c · Meta-Análise Clínica BULK (DerSimonian-Laird RE)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                    {endpoint === 'OS'
                      ? 'Sobrevida Global (OS): GSE17679 primário (n=32) + GSE63157 (n=85) + ICGC BOCA-FR (n=57) = 174 pacientes / 70 óbitos'
                      : 'Sobrevida Livre de Eventos (EFS): GSE63157 (n=85) + ICGC BOCA-FR (n=57) = 142 pacientes / 68 eventos'}
                  </p>
                </div>
                <div className="seg-group" role="group" aria-label="Selecionar endpoint clínico">
                  <button
                    type="button"
                    className={`seg-btn ${endpoint === 'OS' ? 'is-active' : ''}`}
                    onClick={() => setEndpoint('OS')}
                  >
                    OS (n=174)
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${endpoint === 'EFS' ? 'is-active' : ''}`}
                    onClick={() => setEndpoint('EFS')}
                  >
                    EFS (n=142)
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-2" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="grid grid-cols-12 text-[10px] font-mono uppercase pb-1.5 border-b border-[var(--rule)]" style={{ color: 'var(--ink-2)' }}>
                  <div className="col-span-4">Assinatura / Gene</div>
                  <div className="col-span-4 text-center">Hazard Ratio (IC 95%, linha = 1,0)</div>
                  <div className="col-span-2 text-right">HR [IC]</div>
                  <div className="col-span-2 text-right">p · I²</div>
                </div>
                {metaFiltered.map((row) => {
                  const hr = row.HR_RE ?? 1;
                  const lo = row.CI95_lo ?? hr;
                  const hi = row.CI95_hi ?? hr;
                  const sig = (row.p_RE ?? 1) < 0.05;
                  const isRisk = hr > 1;
                  const color = sig ? (isRisk ? 'var(--vermilion)' : 'var(--violet)') : 'var(--ink-2)';
                  const xLo = hrToX(lo);
                  const xHi = hrToX(hi);
                  const xPt = hrToX(hr);
                  return (
                    <div
                      key={`${row.endpoint}-${row.signature}`}
                      className="grid grid-cols-12 items-center py-1 text-[11px] border-b border-[var(--rule)] last:border-b-0"
                      style={{
                        background: sig ? (isRisk ? 'rgba(220,38,38,0.05)' : 'rgba(109,40,217,0.05)') : 'transparent',
                      }}
                    >
                      <div className="col-span-4 pr-2 leading-tight">
                        <span className={sig ? 'font-bold' : ''} style={{ color: sig ? 'var(--ink)' : 'var(--ink-2)' }}>
                          {SIG_LABELS[row.signature] ?? row.signature}
                        </span>
                        <span className="block font-mono text-[9px]" style={{ color: 'var(--ink-2)' }}>
                          {row.n_HR_gt1}/{row.k_cohorts} coortes HR&gt;1
                        </span>
                      </div>
                      <div className="col-span-4 px-1">
                        <div className="relative h-5 w-full">
                          <div
                            className="absolute top-0 bottom-0 w-px"
                            style={{ left: `${xOne}%`, background: 'var(--ink)', opacity: 0.45 }}
                          />
                          <div
                            className="absolute top-1/2 -translate-y-1/2 h-[2px]"
                            style={{
                              left: `${xLo}%`,
                              width: `${Math.max(1, xHi - xLo)}%`,
                              background: color,
                            }}
                          />
                          <div
                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full"
                            style={{
                              left: `${xPt}%`,
                              width: sig ? 9 : 6,
                              height: sig ? 9 : 6,
                              background: color,
                            }}
                          />
                        </div>
                      </div>
                      <div className="col-span-2 text-right font-mono text-[10px]">
                        <span className={sig ? 'font-bold' : ''} style={{ color }}>
                          {formatNumberPt(hr, 3)}
                        </span>
                        <span className="block text-[9px]" style={{ color: 'var(--ink-2)' }}>
                          [{formatNumberPt(lo, 2)}–{formatNumberPt(hi, 2)}]
                        </span>
                      </div>
                      <div className="col-span-2 text-right font-mono text-[10px]">
                        <span className={sig ? 'font-bold' : ''} style={{ color }}>
                          {row.p_RE !== null ? (row.p_RE < 0.01 ? row.p_RE.toFixed(4) : row.p_RE.toFixed(3)) : '—'}
                        </span>
                        <span className="block text-[9px]" style={{ color: 'var(--ink-2)' }}>
                          I²={formatNumberPt(row.I2_pct ?? 0, 0)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 13a Myeloid Subtypes */}
            <div className="space-y-3 pt-2 border-t border-[var(--rule)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    13a · Subtipagem Dedicada de Mieloides / TAMs (5 Coortes sc/snRNA)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                    Origem celular do eixo prognóstico <code>C1QA/B/C → LRP1</code> e <code>SPP1</code>: TAMs imunossupressores
                    somam 35,7%–45,2% nos tumores clássicos (incluindo snRNA congelado <code>SCPCP000015</code>).
                  </p>
                </div>
              </div>

              {/* Stacked overview bars across 5 cohorts */}
              <div className="p-3.5 space-y-2.5" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                {myeloidStacked.map((item) => (
                  <button
                    key={item.cohort}
                    type="button"
                    onClick={() => setMyeloidCohort(item.cohort)}
                    className="block w-full text-left cursor-pointer border-0 bg-transparent p-0"
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span
                        className={`font-mono ${myeloidCohort === item.cohort ? 'font-bold underline' : ''}`}
                        style={{ color: 'var(--ink)' }}
                      >
                        {item.cohort}
                      </span>
                      <span className="font-mono text-[10px]" style={{ color: 'var(--vermilion)' }}>
                        TAM C1Q + SPP1 = {formatNumberPt(item.tamTotal, 1)}%
                      </span>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden" style={{ border: '1px solid var(--rule)' }}>
                      {Object.keys(SUBTYPE_COLORS).map((st) => {
                        const pct = item.rows.find((r) => r.myeloid_subtype === st)?.pct_of_myeloid ?? 0;
                        if (pct <= 0) return null;
                        return (
                          <div
                            key={st}
                            title={`${st}: ${pct}%`}
                            style={{ width: `${pct}%`, background: SUBTYPE_COLORS[st] }}
                          />
                        );
                      })}
                    </div>
                  </button>
                ))}
                <div className="flex flex-wrap gap-3 pt-1.5 text-[10px] font-mono">
                  {Object.entries(SUBTYPE_COLORS).map(([k, col]) => (
                    <span key={k} className="inline-flex items-center gap-1" style={{ color: 'var(--ink-2)' }}>
                      <span className="inline-block w-2.5 h-2.5" style={{ background: col }} />
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              {/* Selected Cohort Myeloid Table */}
              <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                <table className="folio-table w-full text-[11px]">
                  <thead>
                    <tr>
                      <th>Subtipo ({myeloidCohort})</th>
                      <th className="text-right">n (%)</th>
                      <th className="text-right">C1QA+</th>
                      <th className="text-right">SPP1+</th>
                      <th className="text-right">CD163+</th>
                      <th className="text-right">IL1B</th>
                      <th className="text-right">HLA-DRA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myeloidFiltered.map((r) => (
                      <tr key={`${r.cohort}-${r.myeloid_subtype}`}>
                        <td className="font-mono font-semibold">{r.myeloid_subtype}</td>
                        <td className="text-right font-mono">
                          {r.n_cells} ({formatNumberPt(r.pct_of_myeloid ?? 0, 1)}%)
                        </td>
                        <td className="text-right font-mono">{r.pct_C1QA !== null ? `${formatNumberPt(r.pct_C1QA, 1)}%` : '—'}</td>
                        <td className="text-right font-mono">{r.pct_SPP1 !== null ? `${formatNumberPt(r.pct_SPP1, 1)}%` : '—'}</td>
                        <td className="text-right font-mono">{r.pct_CD163 !== null ? `${formatNumberPt(r.pct_CD163, 1)}%` : '—'}</td>
                        <td className="text-right font-mono">{r.mean_IL1B !== null ? formatNumberPt(r.mean_IL1B, 2) : '—'}</td>
                        <td className="text-right font-mono">{r.mean_HLA_DRA !== null ? formatNumberPt(r.mean_HLA_DRA, 2) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT PAGE: 13b Hybrid Cells (Wrenn 2026) + 13d Slingshot/ssGSEA Benchmark */}
          <div className="page-right space-y-6">
            {/* 13b Hybrid Cells across all 6 cohorts */}
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                  13b · Células Híbridas <code>Fusion_Hybrid</code> (Wrenn &amp; Lawlor <em>Sci Adv</em> 2026)
                </h3>
                <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                  Modo <code>Wrenn_noAmbient</code> (sem 9 genes ECM; <code>TGFBR2/TGFB2/NT5E</code> estritamente
                  out-of-score). <strong>Jaccard(Std, noAmbient) = 1,000</strong> em 6/6 coortes;{' '}
                  <strong>86,1%–98,2%</strong> de <code>Tumor_CAF_like</code> cai em Híbridas + Reprimidas.
                </p>
              </div>

              <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                <table className="folio-table w-full text-[11px]">
                  <thead>
                    <tr>
                      <th>Coorte</th>
                      <th className="text-right">Híbridas (%)</th>
                      <th className="text-right">nUMI r</th>
                      <th className="text-right">TGFBR2 (H vs Hi)</th>
                      <th className="text-right">SLFN11 (H vs Hi)</th>
                      <th className="text-right">LINGO1+</th>
                      <th className="text-right">IL1RAP+</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hybridSummaryByCohort.map(({ cohort, hyb, hi, conv }) => (
                      <tr key={cohort}>
                        <td className="font-mono font-semibold">
                          {cohort}
                          {conv?.pct_TumCAF_inside_HybOrRep != null && (
                            <span className="block text-[9px] font-normal" style={{ color: 'var(--ink-2)' }}>
                              {formatNumberPt(conv.pct_TumCAF_inside_HybOrRep, 1)}% TumCAF
                            </span>
                          )}
                        </td>
                        <td className="text-right font-mono font-bold" style={{ color: 'var(--violet)' }}>
                          {formatNumberPt(hyb?.pct_tumor ?? 0, 1)}%
                        </td>
                        <td className="text-right font-mono">{formatNumberPt(hyb?.nUMI_ratio_vs_EWSHigh ?? 1, 2)}×</td>
                        <td className="text-right font-mono">
                          <strong>{formatNumberPt(hyb?.mean_TGFBR2 ?? 0, 3)}</strong> / {formatNumberPt(hi?.mean_TGFBR2 ?? 0, 3)}
                        </td>
                        <td className="text-right font-mono">
                          <strong>{formatNumberPt(hyb?.mean_SLFN11 ?? 0, 3)}</strong> / {formatNumberPt(hi?.mean_SLFN11 ?? 0, 3)}
                        </td>
                        <td className="text-right font-mono">{formatNumberPt(hyb?.pct_LINGO1 ?? 0, 1)}%</td>
                        <td className="text-right font-mono">{formatNumberPt(hyb?.pct_IL1RAP ?? 0, 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Genetic Numbat Proof Box */}
              {numbatHybridProof.length > 0 && (
                <div className="p-3.5 space-y-1.5" style={{ background: 'var(--paper-raised)', borderLeft: '3px solid var(--violet)', borderTop: '1px solid var(--rule)', borderRight: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)' }}>
                  <div className="mono-meta font-bold uppercase" style={{ color: 'var(--violet)' }}>
                    Prova Genética Numbat (Célula-a-Célula dentro de Fusion_Hybrid)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    {numbatHybridProof
                      .filter((r) => r.cohort === 'PRJNA1088440')
                      .map((r) => (
                        <div key={`${r.cohort}-${r.sample_id}`} className="font-mono">
                          <strong>{r.sample_id}</strong> (n={r.numbat_n_hybrid}): med <code>p_cnv</code> ={' '}
                          <strong style={{ color: 'var(--violet)' }}>{formatNumberPt(r.numbat_med_p_cnv_hybrid ?? 0, 4)}</strong>{' '}
                          ({formatNumberPt(r.numbat_pct_p_cnv_gt05 ?? 0, 1)}% ≥ 0,5)
                        </div>
                      ))}
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--ink-2)' }}>
                    Descarta artefato de doublet: <code>Fusion_Hybrid</code> carrega o genoma aneuploide completo do tumor,
                    preserva <code>SLFN11</code> (6/6) e mantém cobertura do alvo bivalente <code>LINGO1 + IL1RAP</code>.
                  </p>
                </div>
              )}
            </div>

            {/* 13d Parallel Benchmark: Slingshot + ssGSEA */}
            <div className="space-y-3 pt-2 border-t border-[var(--rule)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    13d · Benchmark Ortogonal: <code>Slingshot</code>-MST &amp; <code>ssGSEA</code> (12 Hallmarks)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                    Validação independente da pseudotime <code>12b</code> e do eixo <code>EMT + TGF-β</code> vs ciclo celular.
                  </p>
                </div>
                <select
                  aria-label="Coorte benchmark ssGSEA"
                  value={benchCohort}
                  onChange={(e) => setBenchCohort(e.target.value)}
                  className="folio-input py-1 text-xs font-mono"
                >
                  {MYELOID_COHORTS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Slingshot concordance summary pills */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {slingshotSummary.map((s) => (
                  <button
                    key={s.cohort}
                    type="button"
                    onClick={() => setBenchCohort(s.cohort)}
                    className="p-2 text-left cursor-pointer"
                    style={{
                      background: benchCohort === s.cohort ? 'var(--ink)' : 'var(--paper-raised)',
                      color: benchCohort === s.cohort ? 'var(--white)' : 'var(--ink)',
                      border: '1px solid var(--rule)',
                    }}
                  >
                    <div className="font-mono text-[10px] truncate">{s.cohort}</div>
                    <div className="font-mono text-sm font-bold">
                      ρ = {s.medRho !== null ? formatNumberPt(s.medRho, 3) : '—'}
                    </div>
                    <div className="font-mono text-[9px] opacity-80">n={s.nPatients} pac.</div>
                  </button>
                ))}
              </div>

              {/* Diverging bars for ssGSEA Hallmarks */}
              <div className="p-3.5 space-y-1.5" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="flex items-center justify-between text-[10px] font-mono pb-1 border-b border-[var(--rule)]" style={{ color: 'var(--ink-2)' }}>
                  <span>Hallmark MSigDB ({benchCohort})</span>
                  <span>← EWS_High | Tumor_CAF_like →</span>
                </div>
                {ssgseaCohortRows.map((row) => {
                  const d = row.delta_TumCAF_minus_High ?? 0;
                  const pct = Math.min(48, (Math.abs(d) / maxAbsDelta) * 48);
                  const isPos = d >= 0;
                  return (
                    <div key={row.hallmark} className="grid grid-cols-12 items-center text-[10px] font-mono gap-1">
                      <div className="col-span-5 truncate" title={row.hallmark} style={{ color: 'var(--ink)' }}>
                        {row.hallmark.replace(/_/g, ' ')}
                      </div>
                      <div className="col-span-5 relative h-3.5 bg-transparent">
                        <div
                          className="absolute top-0 bottom-0 left-1/2 w-px"
                          style={{ background: 'var(--ink)', opacity: 0.35 }}
                        />
                        <div
                          className="absolute top-0.5 bottom-0.5"
                          style={{
                            left: isPos ? '50%' : `${50 - pct}%`,
                            width: `${pct}%`,
                            background: isPos ? 'var(--vermilion)' : 'var(--violet)',
                          }}
                        />
                      </div>
                      <div
                        className="col-span-2 text-right font-semibold"
                        style={{ color: isPos ? 'var(--vermilion)' : 'var(--violet)' }}
                      >
                        {d >= 0 ? '+' : ''}
                        {d.toFixed(4)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

