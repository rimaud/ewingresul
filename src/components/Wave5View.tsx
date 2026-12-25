import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ExtendedAtlasPayload } from '../types/extended';
import { formatNumberPt } from '../utils/csvExport';

interface Wave5ViewProps {
  wave5: NonNullable<ExtendedAtlasPayload['wave5']>;
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | null | undefined>>
  ) => void;
}

export const Wave5View: React.FC<Wave5ViewProps> = ({ wave5, onExportCsv }) => {
  const [bulkTab, setBulkTab] = useState<'deconv' | 'multivar'>('deconv');
  const [bulkEndpoint, setBulkEndpoint] = useState<'OS' | 'EFS'>('OS');
  const [safetyTab, setSafetyTab] = useState<'bivalent' | 'single'>('bivalent');

  const mvRows = useMemo(
    () =>
      wave5.bulk_multivar_meta
        .filter((r) => r.endpoint === bulkEndpoint && r.model === 'Multivariate')
        .sort((a, b) => (b.HR_RE ?? 1) - (a.HR_RE ?? 1)),
    [wave5.bulk_multivar_meta, bulkEndpoint]
  );

  const deconvRows = useMemo(
    () =>
      wave5.bulk_deconv_meta
        .filter((r) => r.endpoint === bulkEndpoint && r.model === 'Multivariate')
        .sort((a, b) => (b.HR_RE ?? 1) - (a.HR_RE ?? 1)),
    [wave5.bulk_deconv_meta, bulkEndpoint]
  );

  const postDistRows = useMemo(
    () => wave5.hybrid_spatial_dist.filter((r) => r.timepoint === 'Post'),
    [wave5.hybrid_spatial_dist]
  );

  const bivTop = useMemo(
    () =>
      [...wave5.bivalent_and_or]
        .filter((r) => r.med_tumor_cov_gt05 !== null)
        .sort((a, b) => (a.AND_max_AllNormal_nTPM ?? 999) - (b.AND_max_AllNormal_nTPM ?? 999))
        .slice(0, 14),
    [wave5.bivalent_and_or]
  );

  const handleExportWave5 = () => {
    onExportCsv(
      `wave5_14b_deconv_multivar_${bulkEndpoint}.csv`,
      ['Endpoint', 'Modelo', 'Fracao', 'k_coortes', 'n', 'Eventos', 'HR_RE', 'CI95_lo', 'CI95_hi', 'p_RE', 'I2_pct', 'n_HR_gt1'],
      deconvRows.map((r) => [
        r.endpoint,
        r.model,
        r.fraction,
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

  return (
    <section id="s10" className="spread spread--spined" aria-labelledby="h-s10">
      <div className="spread-container">
        <div className="spread-grid">
          {/* Full-width Header */}
          <div className="page-full space-y-5 pb-6 border-b border-[var(--rule)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="kicker">
                  10 · ONDA 5 — HÍBRIDAS ESPACIAIS (14a), COX MULTIVARIADO/NNLS (14b), SEGURANÇA HPA+GTEx (14c) &amp; RNA VELOCITY (14d)
                </p>
                <h2 id="h-s10" className="headline-h2">
                  Blindagem translacional, validação física nos BAMs e referência RCTD limpa sem bexiga
                </h2>
                <p className="body-single mt-2 max-w-4xl">
                  Rodada sobre as <strong>5 coortes humanas Ewing confirmadas</strong> (<code>PRJNA1088440</code>,{' '}
                  <code>GSE277083</code>, <code>GSE243347</code>, <code>SCPCP000015</code>, <code>GSE322640</code>)
                  após exclusão de <code>PRJNA1054289</code> por QC biológico (<code>ES_Epi_identity_verdict.md</code>)
                  e reconstrução da referência limpa <code>reference_10x_clean.rds</code> (10.048 células, 12 classes).
                </p>
              </div>
              <button type="button" className="fig-table-btn self-start lg:self-end" onClick={handleExportWave5}>
                <Download className="w-3.5 h-3.5 inline mr-1.5" />
                CSV NNLS Multivariado {bulkEndpoint} (14b)
              </button>
            </div>

            {/* 4 Hero Wave 5 KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">14a · Interface Espacial (GSE322640)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--vermilion)' }}>
                  10 / 10 lâminas
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>Fusion_Hybrid</code> mais perto de <code>TAM_C1Q</code> (<code>p=0,005</code> P013/P029/P032); <code>SPP1×CD44</code> 10,8× em P013 Pós
                </div>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">14b · Deconvolução NNLS (OS Multiv.)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--vermilion)' }}>
                  HR 1,33 · 1,31
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>Frac_CAF_true</code> (p=0,0129) e <code>Frac_TAM_SPP1</code> (p=0,0244, I²=0%) vs <code>BioTIP</code> HR=0,647 (p=0,0003)
                </div>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">14c · Segurança Lógica AND (HPA/GTEx)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--violet)' }}>
                  6,3 – 7,7 nTPM
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>LINGO1+IL1RAP</code> (max 6,3) e <code>LINGO1+STEAP1</code> (max 7,7) zeram SNC e fígado simultaneamente
                </div>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta uppercase">14d · RNA Velocity Físico (BAMs)</div>
                <div className="text-2xl font-bold mt-1" style={{ color: 'var(--ink)' }}>
                  ρ = 0,983 / 0,800
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-2)' }}>
                  <code>GSM8148860</code> (off-diag 0,943, bidir 0,42) e <code>GSM9079331</code> (bidir 0,54) confirmam <code>12b</code>
                </div>
              </div>
            </div>
          </div>

          {/* LEFT PAGE: 14b Multivariate + NNLS Deconv & 14a Hybrid Spatial Interface */}
          <div className="page-left space-y-6">
            {/* 14b Bulk Multivariate & NNLS Deconvolution */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    14b · Sobrevida BULK Multivariada &amp; Deconvolução NNLS (3 Coortes, n=174 OS / 142 EFS)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                    Ajustado por idade, sexo, estágio metastático (<code>ICGC BOCA-FR</code>), extremidade e pureza &gt;70% (<code>GSE63157</code>).
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <div className="seg-group" role="group" aria-label="Modo 14b">
                    <button
                      type="button"
                      className={`seg-btn ${bulkTab === 'deconv' ? 'is-active' : ''}`}
                      onClick={() => setBulkTab('deconv')}
                    >
                      Frações NNLS
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${bulkTab === 'multivar' ? 'is-active' : ''}`}
                      onClick={() => setBulkTab('multivar')}
                    >
                      Assinaturas Multiv.
                    </button>
                  </div>
                  <div className="seg-group" role="group" aria-label="Endpoint 14b">
                    <button
                      type="button"
                      className={`seg-btn ${bulkEndpoint === 'OS' ? 'is-active' : ''}`}
                      onClick={() => setBulkEndpoint('OS')}
                    >
                      OS
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${bulkEndpoint === 'EFS' ? 'is-active' : ''}`}
                      onClick={() => setBulkEndpoint('EFS')}
                    >
                      EFS
                    </button>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                <table className="folio-table w-full text-[11px]">
                  <thead>
                    <tr>
                      <th>{bulkTab === 'deconv' ? 'Fração NNLS (Multivariado)' : 'Assinatura / Gene (Multivariado)'}</th>
                      <th className="text-right">HR [IC 95%]</th>
                      <th className="text-right">p (RE)</th>
                      <th className="text-right">I²</th>
                      <th className="text-right">HR&gt;1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(bulkTab === 'deconv' ? deconvRows : mvRows).map((r) => {
                      const label = 'fraction' in r ? r.fraction : r.signature;
                      const sig = (r.p_RE ?? 1) < 0.05;
                      const isRisk = (r.HR_RE ?? 1) > 1;
                      const col = sig ? (isRisk ? 'var(--vermilion)' : 'var(--violet)') : 'var(--ink)';
                      return (
                        <tr key={`${r.endpoint}-${label}`}>
                          <td className={`font-mono ${sig ? 'font-bold' : ''}`}>{label}</td>
                          <td className="text-right font-mono" style={{ color: col }}>
                            <strong>{formatNumberPt(r.HR_RE ?? 1, 3)}</strong> [{formatNumberPt(r.CI95_lo ?? 1, 2)}–{formatNumberPt(r.CI95_hi ?? 1, 2)}]
                          </td>
                          <td className="text-right font-mono" style={{ color: col }}>
                            {r.p_RE !== null ? (r.p_RE < 0.01 ? r.p_RE.toFixed(4) : r.p_RE.toFixed(3)) : '—'}
                          </td>
                          <td className="text-right font-mono">{formatNumberPt(r.I2_pct ?? 0, 1)}%</td>
                          <td className="text-right font-mono">
                            {r.n_HR_gt1}/{r.k_cohorts}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 14a Hybrid Spatial Distance Table */}
            <div className="space-y-3 pt-2 border-t border-[var(--rule)]">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                  14a · Distância Física <code>Fusion_Hybrid</code> vs <code>EWS_High</code> Pós-Trabectedin (<code>GSE322640</code>)
                </h3>
                <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                  Nova referência limpa <code>RCTD</code> (<code>r=0,96</code>, bins <code>w_Tumor≥0,7</code> de 27%–91% por lâmina); p-valor por permutação espacial de blocos 3×3 (<code>B=200</code>).
                </p>
              </div>
              <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                <table className="folio-table w-full text-[11px]">
                  <thead>
                    <tr>
                      <th>Paciente (Pós)</th>
                      <th className="text-right">Bins w≥0,7</th>
                      <th className="text-right">Dist CAF (H vs Hi)</th>
                      <th className="text-right">p CAF</th>
                      <th className="text-right">Dist TAM (H vs Hi)</th>
                      <th className="text-right">p TAM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {postDistRows.map((r) => (
                      <tr key={r.sample_id}>
                        <td className="font-mono font-semibold">{r.patient_id} Pós</td>
                        <td className="text-right font-mono">{formatNumberPt(r.n_tumor_w70 ?? 0, 0)}</td>
                        <td className="text-right font-mono">
                          <strong>{formatNumberPt(r.med_dist_CAF_Hybrid_um ?? 0, 1)}</strong> vs {formatNumberPt(r.med_dist_CAF_High_um ?? 0, 1)} µm
                        </td>
                        <td
                          className="text-right font-mono"
                          style={{ color: (r.block_perm_p_CAF ?? 1) < 0.05 ? 'var(--vermilion)' : 'var(--ink-2)' }}
                        >
                          {r.block_perm_p_CAF !== null ? r.block_perm_p_CAF.toFixed(3) : '—'}
                        </td>
                        <td className="text-right font-mono">
                          <strong>{formatNumberPt(r.med_dist_TAM_Hybrid_um ?? 0, 1)}</strong> vs {formatNumberPt(r.med_dist_TAM_High_um ?? 0, 1)} µm
                        </td>
                        <td
                          className="text-right font-mono"
                          style={{ color: (r.block_perm_p_TAM ?? 1) < 0.05 ? 'var(--vermilion)' : 'var(--ink-2)' }}
                        >
                          {r.block_perm_p_TAM !== null ? r.block_perm_p_TAM.toFixed(3) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT PAGE: 14c HPA+GTEx Normal Tissue Safety + 14d RNA Velocity + Clean RCTD Reference */}
          <div className="page-right space-y-6">
            {/* 14c Target Safety HPA + GTEx */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    14c · Segurança Translacional em Órgãos Normais (HPA 50 tecidos + GTEx 37)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                    Lógica <strong>AND</strong> (<code>min(A,B)</code>) elimina toxicidade de SNC (<code>LINGO1</code>) e fígado (<code>IL1RAP</code>/<code>STEAP1</code>).
                  </p>
                </div>
                <div className="seg-group" role="group" aria-label="Modo 14c">
                  <button
                    type="button"
                    className={`seg-btn ${safetyTab === 'bivalent' ? 'is-active' : ''}`}
                    onClick={() => setSafetyTab('bivalent')}
                  >
                    Bivalente AND
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${safetyTab === 'single' ? 'is-active' : ''}`}
                    onClick={() => setSafetyTab('single')}
                  >
                    Single Ranking
                  </button>
                </div>
              </div>

              {safetyTab === 'bivalent' ? (
                <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                  <table className="folio-table w-full text-[11px]">
                    <thead>
                      <tr>
                        <th>Par Bivalente</th>
                        <th className="text-right">Cov &gt;0,5</th>
                        <th className="text-right">AND SNC</th>
                        <th className="text-right">AND Perif.</th>
                        <th className="text-right">AND Max 50t</th>
                        <th className="text-right">OR Max Perif.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bivTop.map((r) => {
                        const isTop = r.pair === 'LINGO1+IL1RAP' || r.pair === 'LINGO1+STEAP1';
                        return (
                          <tr
                            key={r.pair}
                            style={{ background: isTop ? 'rgba(109,40,217,0.06)' : 'transparent' }}
                          >
                            <td className={`font-mono ${isTop ? 'font-bold' : ''}`}>{r.pair}</td>
                            <td className="text-right font-mono font-semibold">
                              {r.med_tumor_cov_gt05 !== null ? `${formatNumberPt(r.med_tumor_cov_gt05, 1)}%` : '—'}
                            </td>
                            <td className="text-right font-mono">{formatNumberPt(r.AND_max_CNS_nTPM ?? 0, 1)}</td>
                            <td className="text-right font-mono">{formatNumberPt(r.AND_max_VitalPeriph_nTPM ?? 0, 1)}</td>
                            <td className="text-right font-mono font-bold" style={{ color: 'var(--violet)' }}>
                              {formatNumberPt(r.AND_max_AllNormal_nTPM ?? 0, 1)}
                            </td>
                            <td className="text-right font-mono" style={{ color: 'var(--ink-2)' }}>
                              {formatNumberPt(r.OR_max_VitalPeriph_nTPM ?? 0, 1)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                  <table className="folio-table w-full text-[11px]">
                    <thead>
                      <tr>
                        <th>Alvo</th>
                        <th className="text-right">Janela TME</th>
                        <th className="text-right">Cov &gt;0,5</th>
                        <th className="text-right">Max SNC</th>
                        <th className="text-right">Max Perif.</th>
                        <th className="text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wave5.target_safety_ranking.map((r) => (
                        <tr key={r.gene}>
                          <td className="font-mono font-bold">{r.gene}</td>
                          <td className="text-right font-mono">
                            {r.intratumor_ratio !== null ? `${formatNumberPt(r.intratumor_ratio, 2)}×` : '—'}
                          </td>
                          <td className="text-right font-mono">
                            {r.med_tumor_cov_gt05 !== null ? `${formatNumberPt(r.med_tumor_cov_gt05, 1)}%` : '—'}
                          </td>
                          <td className="text-right font-mono">{formatNumberPt(r.max_CNS_nTPM ?? 0, 1)}</td>
                          <td className="text-right font-mono">
                            {formatNumberPt(r.max_VitalPeriph_nTPM ?? 0, 1)} ({r.top_VitalPeriph})
                          </td>
                          <td className="text-right font-mono font-bold" style={{ color: 'var(--violet)' }}>
                            {formatNumberPt(r.safety_composite_score ?? 0, 3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 14d RNA Velocity Physical Proof */}
            <div className="space-y-3 pt-2 border-t border-[var(--rule)]">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                  14d · RNA Velocity Físico (Spliced <code>RE=E</code> vs Unspliced <code>RE=N</code> nos BAMs CellRanger)
                </h3>
                <p className="text-xs" style={{ color: 'var(--ink-2)' }}>
                  Prova física direta (sem <code>GSM7980897</code>) validando plasticidade bidirecional e a matriz Markov <code>12b</code>.
                </p>
              </div>
              <div className="overflow-x-auto" style={{ border: '1px solid var(--rule)' }}>
                <table className="folio-table w-full text-[11px]">
                  <thead>
                    <tr>
                      <th>Amostra</th>
                      <th className="text-right">n / Genes</th>
                      <th className="text-right">% Unspl.</th>
                      <th className="text-right">High→CAF / CAF→High</th>
                      <th className="text-right">Bidir.</th>
                      <th className="text-right">ρ vs 12b</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wave5.rna_velocity.map((r) => (
                      <tr key={r.sample_id}>
                        <td className="font-mono font-bold">{r.sample_id}</td>
                        <td className="text-right font-mono">
                          {r.n_tumor_cells} / {r.n_velocity_genes}
                        </td>
                        <td className="text-right font-mono">{formatNumberPt(r.pct_unspliced_global ?? 0, 1)}%</td>
                        <td className="text-right font-mono">
                          {formatNumberPt(r.p_High_to_TumCAF ?? 0, 3)} / {formatNumberPt(r.p_TumCAF_to_High ?? 0, 3)}
                        </td>
                        <td className="text-right font-mono font-semibold">{formatNumberPt(r.bidirectionality_ratio ?? 0, 3)}</td>
                        <td className="text-right font-mono font-bold" style={{ color: 'var(--violet)' }}>
                          {formatNumberPt(r.spearman_vs_Markov12b_all ?? 0, 3)}
                          {r.spearman_vs_Markov12b_offdiag !== null && (
                            <span className="block text-[9px] font-normal" style={{ color: 'var(--ink-2)' }}>
                              off-diag {formatNumberPt(r.spearman_vs_Markov12b_offdiag, 3)}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Clean RCTD Reference Summary */}
            {wave5.rctd_clean_ref.length > 0 && (
              <div className="p-3.5 space-y-2" style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}>
                <div className="mono-meta font-bold uppercase" style={{ color: 'var(--ink)' }}>
                  Referência RCTD Limpa (<code>reference_10x_clean.rds</code> — 10.048 células · 12 classes · 0 bexiga)
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                  {wave5.rctd_clean_ref.map((c) => (
                    <span
                      key={c.RCTD_Class}
                      className="px-2 py-0.5"
                      style={{ background: 'var(--paper)', border: '1px solid var(--rule)' }}
                    >
                      <strong>{c.RCTD_Class}</strong>: {c.total}
                    </span>
                  ))}
                </div>
                <p className="text-[11px]" style={{ color: 'var(--ink-2)' }}>
                  Construída juntando contagens brutas de <code>PRJNA1088440</code> + <code>GSE277083</code> (sem integração
                  artificial, teto de 3.000 células/classe). Nota: sem <code>Smooth_muscle</code> (~1,6% dos spots Visium
                  mapeiam em <code>Pericyte_vSMC</code>); <code>STEAP1</code> no cl18 de <code>GSE277083</code> (99 CAFs)
                  é expressão endógena real de Matrix CAF (<code>DCN/LUM 100%</code>, <code>NKX2-2 3%</code>).
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

