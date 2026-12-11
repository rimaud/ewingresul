import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, Download, Moon, Sun } from 'lucide-react';
import type { AtlasDataset } from './types/atlas';
import { createEmptyAtlasDataset } from './data/verifiedBaseline';
import { hydrateFromDashboardJson } from './utils/dataParser';
import { exportRowsToCsv, formatNumberPt } from './utils/csvExport';
import { CohortsView } from './components/CohortsView';
import { SurfaceTargetsView } from './components/SurfaceTargetsView';
import { ProgenyView } from './components/ProgenyView';
import { SpatialVisiumView } from './components/SpatialVisiumView';
import { ImmunoBioTipView } from './components/ImmunoBioTipView';
import { Wave1InventoryView } from './components/Wave1InventoryView';
import { Wave3View } from './components/Wave3View';
import { Wave4View } from './components/Wave4View';
import { Wave5View } from './components/Wave5View';
import { PlotsGalleryView } from './components/PlotsGalleryView';
import { FOLIO_THEMES, FolioThemeDrawer } from './components/FolioThemeDrawer';
import type { ExtendedAtlasPayload } from './types/extended';

const OFFICIAL_JSON_URL = '/assets/aistudio/ewing_inventory_dashboard_data_a834c389.json';
const EXTENDED_JSON_URL = '/assets/aistudio/ewing_extended_inventory_v3.json';
const THEME_STORAGE_KEY = 'folio.theme.v1';

interface SpreadMeta {
  id: string;
  num: string;
  shortLabel: string;
  runningTitle: string;
}

const SPREADS: SpreadMeta[] = [
  { id: 's01', num: '01', shortLabel: 'Capa', runningTitle: 'Capa & Inventário Geral' },
  { id: 's02', num: '02', shortLabel: 'Coortes', runningTitle: '02 · Inventário de Coortes Humanas' },
  {
    id: 's03',
    num: '03',
    shortLabel: 'Superfície',
    runningTitle: '03 · Alvos de Superfície & Janela Terapêutica',
  },
  { id: 's04', num: '04', shortLabel: 'PROGENy', runningTitle: '04 · Vias de Sinalização PROGENy (14 Vias)' },
  {
    id: 's05',
    num: '05',
    shortLabel: 'Espacial',
    runningTitle: '05 · Espacial Visium HD · SARC037',
  },
  {
    id: 's06',
    num: '06',
    shortLabel: 'Imuno/BioTIP',
    runningTitle: '06 · Imunologia T, Comunicação L-R & BioTIP Onda 3',
  },
  {
    id: 's07',
    num: '07',
    shortLabel: 'Onda 1/Audit',
    runningTitle: '07 · Auditorias Onda 1 (Numbat, SLFN11, edgeR & MPs)',
  },
  {
    id: 's08',
    num: '08',
    shortLabel: 'Onda 3',
    runningTitle: '08 · Onda 3 (Booleana CTMC, Potência/Markov & MSC)',
  },
  {
    id: 's09',
    num: '09',
    shortLabel: 'Onda 4',
    runningTitle: '09 · Onda 4 (Sobrevida BULK, Híbridas Wrenn 2026, Mieloides & Benchmark)',
  },
  {
    id: 's10',
    num: '10',
    shortLabel: 'Onda 5',
    runningTitle: '10 · Onda 5 (Híbridas Espaciais, Multivariado/NNLS, Segurança HPA+GTEx & Velocity)',
  },
  {
    id: 's11',
    num: '11',
    shortLabel: 'Plots (77)',
    runningTitle: '11 · Galeria Completa de Plots do Pipeline (Ondas 1–5)',
  },
];

const MATRIX_COLORS = [
  'var(--violet)',
  'var(--vermilion)',
  'var(--magenta)',
  'var(--violet-600)',
  'var(--ink)',
];

function getInitialTheme(): string {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && FOLIO_THEMES.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore storage access issues
  }
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr && FOLIO_THEMES.some((t) => t.id === attr)) return attr;
  return 'lavender-press';
}

export function App() {
  const [dataset, setDataset] = useState<AtlasDataset>(() => createEmptyAtlasDataset());
  const [extendedData, setExtendedData] = useState<ExtendedAtlasPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [themeId, setThemeId] = useState<string>(() => getInitialTheme());
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const [activeSpreadIdx, setActiveSpreadIdx] = useState<number>(0);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [hoveredMatrixCohort, setHoveredMatrixCohort] = useState<string | null>(null);

  const loadOfficialJson = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [res, extRes] = await Promise.all([
        fetch(OFFICIAL_JSON_URL, { cache: 'no-store' }),
        fetch(EXTENDED_JSON_URL, { cache: 'no-store' }).catch(() => null),
      ]);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as Record<string, unknown>;
      const { dataset: hydrated } = hydrateFromDashboardJson(
        json,
        createEmptyAtlasDataset(),
        'ewing_inventory_dashboard_data.json'
      );
      setDataset(hydrated);
      if (extRes && extRes.ok) {
        const extJson = (await extRes.json()) as ExtendedAtlasPayload;
        setExtendedData(extJson);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      setLoadError(`Não foi possível carregar o JSON oficial do atlas (${msg}).`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOfficialJson();
  }, [loadOfficialJson]);

  // Apply Folio theme attribute, localStorage persistence, and <meta name="theme-color">
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeId);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
    const spec = FOLIO_THEMES.find((t) => t.id === themeId);
    if (spec) {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', spec.bandHex);
    }
  }, [themeId]);

  // Track scroll progress bar and active spread via IntersectionObserver
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const sections = SPREADS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const idx = SPREADS.findIndex((s) => s.id === visible[0].target.id);
          if (idx >= 0) setActiveSpreadIdx(idx);
        }
      },
      {
        rootMargin: '-48px 0px -45% 0px',
        threshold: [0.05, 0.2, 0.4, 0.6],
      }
    );
    sections.forEach((sec) => observer.observe(sec));

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      observer.disconnect();
    };
  }, [loading]);

  const jumpToSpread = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isDark = themeId === 'night-edition';
  const toggleLightDark = () => {
    setThemeId((prev) => (prev === 'night-edition' ? 'lavender-press' : 'night-edition'));
  };

  // Compute Folio signature 100-square unit matrix from the 5 independent human cohorts (excluding integrated union)
  const matrixData = useMemo(() => {
    const independent = dataset.cohorts
      .filter((c) => c.id !== 'integrated' && (c.cellsBins ?? 0) > 0)
      .sort((a, b) => (b.cellsBins ?? 0) - (a.cellsBins ?? 0));

    const total = independent.reduce((acc, c) => acc + (c.cellsBins ?? 0), 0);
    if (total === 0 || independent.length === 0) {
      return { slices: [], cells: [] as Array<{ cohortId: string; color: string; label: string }> };
    }

    // Largest-remainder allocation to sum exactly to 100 squares (each non-zero cohort gets at least 1)
    const exact = independent.map((c) => ((c.cellsBins ?? 0) / total) * 100);
    const floored = exact.map((v) => Math.max(1, Math.floor(v)));
    let diff = 100 - floored.reduce((a, b) => a + b, 0);
    const remainders = exact
      .map((v, i) => ({ i, rem: v - Math.floor(v) }))
      .sort((a, b) => b.rem - a.rem);

    let rIdx = 0;
    while (diff > 0 && rIdx < remainders.length) {
      floored[remainders[rIdx].i] += 1;
      diff--;
      rIdx++;
    }
    let dIdx = remainders.length - 1;
    while (diff < 0 && dIdx >= 0) {
      if (floored[remainders[dIdx].i] > 1) {
        floored[remainders[dIdx].i] -= 1;
        diff++;
      }
      dIdx--;
    }

    const slices = independent.map((c, idx) => ({
      id: c.id,
      modality: c.modality,
      cellsBins: c.cellsBins ?? 0,
      pct: ((c.cellsBins ?? 0) / total) * 100,
      squares: floored[idx],
      color: MATRIX_COLORS[idx % MATRIX_COLORS.length],
    }));

    const cells: Array<{ cohortId: string; color: string; label: string }> = [];
    for (const s of slices) {
      for (let i = 0; i < s.squares; i++) {
        cells.push({
          cohortId: s.id,
          color: s.color,
          label: `${s.id} (${s.modality}): ${formatNumberPt(s.cellsBins)} (${formatNumberPt(s.pct, 1)}%)`,
        });
      }
    }
    return { slices, cells };
  }, [dataset.cohorts]);

  const handleExportMasterCsv = () => {
    exportRowsToCsv(
      'ewing_atlas_inventario_coortes_mestre.csv',
      [
        'Grupo',
        'Modalidade',
        'Celulas_Bins',
        'Amostras',
        'Tumores',
        'Onda_1',
        'Onda_2',
        'Achados_Chave',
      ],
      dataset.cohorts.map((c) => [
        c.id,
        c.modality,
        c.cellsBins,
        c.patientsOrSamples,
        c.nTumors,
        c.wave1Status,
        c.wave2Status,
        c.keyFindings.join(' | '),
      ])
    );
  };

  const currentSpread = SPREADS[activeSpreadIdx] ?? SPREADS[0];

  return (
    <div style={{ background: 'var(--paper)', color: 'var(--ink)', minHeight: '100vh' }}>
      {/* Folio 40px Fixed Top Editorial Band */}
      <header className="band" role="banner">
        <div className="band-inner">
          <div className="band-left">
            <span className="band-folio" aria-label={`Seção ${currentSpread.num} de 11`}>
              {currentSpread.num} / 11
            </span>
            <span className="logotype logotype--band">
              <span className="logotype-brand">Ewing Atlas</span>
              <span className="logotype-rule" aria-hidden="true" />
              <span className="logotype-title">Single-Cell &amp; Espacial</span>
              <span className="logotype-year">2026</span>
            </span>
            <span className="band-sep" aria-hidden="true" />
            <span className="band-running">{currentSpread.runningTitle}</span>
          </div>

          <div className="band-right">
            <nav className="pager-nav" aria-label="Navegação entre seções do painel">
              <span className="pager-label">Seção</span>
              <ol className="pager-list">
                <div
                  className="pager-circle"
                  aria-hidden="true"
                  style={{ transform: `translateX(${activeSpreadIdx * 24}px)` }}
                />
                {SPREADS.map((sp, idx) => (
                  <li key={sp.id}>
                    <button
                      type="button"
                      className="pager-link"
                      aria-current={activeSpreadIdx === idx ? 'true' : undefined}
                      title={sp.runningTitle}
                      onClick={() => jumpToSpread(sp.id)}
                    >
                      {sp.num}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>

            <span className="band-sep" aria-hidden="true" />

            <button
              type="button"
              className="band-btn"
              onClick={toggleLightDark}
              title={isDark ? 'Alternar para modo claro (Lavender Press)' : 'Alternar para modo escuro (Night Edition)'}
            >
              {isDark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              <span>{isDark ? 'Claro' : 'Escuro'}</span>
            </button>

            <button
              type="button"
              className="band-btn"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <span className="band-btn-glyph" aria-hidden="true" />
              <span>Temas</span>
            </button>
          </div>
        </div>

        <div
          className="scroll-progress"
          aria-hidden="true"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </header>

      {/* Main Editorial Spreads */}
      <main id="main-content">
        {/* SPREAD 01 — Cover / Hero */}
        <section id="s01" className="spread spread--spined" aria-labelledby="h-cover">
          <div className="spread-container">
            <div className="spread-grid">
              {/* Hero Masthead */}
              <div className="hero-masthead">
                <div className="logotype logotype--hero">
                  <span className="logotype-brand">Ewing Atlas</span>
                  <span className="logotype-rule" aria-hidden="true" />
                  <span className="logotype-title">Inventário Científico</span>
                  <span className="logotype-year">2026</span>
                </div>
                <div className="mono-meta flex flex-wrap items-center gap-3">
                  <span>100% tecidos humanos</span>
                  <span>·</span>
                  <span>Ondas 1 e 2 concluídas</span>
                  {dataset.kpis.updated && (
                    <>
                      <span>·</span>
                      <span>Atualizado {dataset.kpis.updated}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Left Page: Display Headline, Lede & Chapter Jump */}
              <div className="page-left">
                <div className="kicker">01 · PAINEL MESTRE · ONDAS 1–2 CONSOLIDADAS</div>
                <h1 id="h-cover" className="headline-display">
                  Ewing Sarcoma Human Single-Cell &amp; Spatial Atlas
                </h1>
                <p className="lede mt-5">
                  Inventário integrado de <strong>5 coortes humanas independentes</strong> (sem bexiga e sem
                  objeto integrado desde a correção de 09–10/12/2026) somando{' '}
                  <strong className="num">{formatNumberPt(dataset.kpis.totalCellsBins)}</strong>{' '}
                  células e bins únicos, alvos de superfície single/bivalente em{' '}
                  <strong className="num">{dataset.kpis.evaluatedTumorsSurface}</strong> tumores,
                  vias PROGENy, Visium HD pareado SARC037, imunologia T, eixos L-R reprodutíveis e
                  âncoras CTS BioTIP para a Onda 3.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  <div className="seg-group" aria-label="Acesso direto às 5 visões">
                    {SPREADS.slice(1).map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        className="seg-btn"
                        onClick={() => jumpToSpread(sp.id)}
                      >
                        <span className="mono-meta" style={{ color: 'inherit' }}>
                          {sp.num}
                        </span>
                        <span>{sp.shortLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="fig-table-btn"
                    onClick={handleExportMasterCsv}
                    disabled={dataset.cohorts.length === 0}
                  >
                    <Download className="w-3.5 h-3.5" />
                    Exportar inventário mestre (CSV)
                  </button>
                  <button
                    type="button"
                    className="fig-table-btn"
                    onClick={() => setDrawerOpen(true)}
                  >
                    7 temas WCAG AA &amp; dados
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Page: Folio Signature 100-Square Proportional Unit Matrix */}
              <div className="page-right">
                <div className="flex items-baseline justify-between mb-2">
                  <div className="kicker mb-0">
                    MATRIZ PROPORCIONAL · 1 QUADRADO ≈ 1% DOS 280.700 CÉLULAS/BINS ÚNICOS
                  </div>
                  <span className="mono-meta">5 coortes indep.</span>
                </div>

                <div className="folio-box">
                  {loading ? (
                    <div className="py-16 text-center mono-meta">
                      Carregando dados reais de ewing_inventory_dashboard_data.json…
                    </div>
                  ) : loadError ? (
                    <div className="py-10 space-y-3">
                      <div className="mono-meta" style={{ color: 'var(--sem-red-ink)' }}>
                        {loadError}
                      </div>
                      <button type="button" className="fig-table-btn" onClick={loadOfficialJson}>
                        Tentar novamente
                      </button>
                    </div>
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 320 198"
                        className="w-full h-auto block"
                        role="img"
                        aria-label="Matriz proporcional de 100 quadrados mostrando a participação de cada uma das 5 coortes humanas independentes nos 280.700 células e bins únicos"
                      >
                        {matrixData.cells.map((cell, idx) => {
                          const col = idx % 10;
                          const row = Math.floor(idx / 10);
                          const x = col * 32 + 1;
                          const y = row * 19.6 + 1;
                          const dimmed =
                            hoveredMatrixCohort !== null && hoveredMatrixCohort !== cell.cohortId;
                          return (
                            <rect
                              key={idx}
                              x={x}
                              y={y}
                              width={29}
                              height={16.6}
                              fill={cell.color}
                              opacity={dimmed ? 0.22 : 1}
                              style={{
                                transition: 'opacity 140ms ease',
                                cursor: 'pointer',
                              }}
                              onMouseEnter={() => setHoveredMatrixCohort(cell.cohortId)}
                              onMouseLeave={() => setHoveredMatrixCohort(null)}
                              onClick={() => jumpToSpread('s02')}
                            >
                              <title>{cell.label}</title>
                            </rect>
                          );
                        })}
                      </svg>

                      {/* Matrix Legend */}
                      <div
                        className="mt-4 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5"
                        style={{ borderTop: '1px solid var(--rule)' }}
                      >
                        {matrixData.slices.map((s) => {
                          const isHovered = hoveredMatrixCohort === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseEnter={() => setHoveredMatrixCohort(s.id)}
                              onMouseLeave={() => setHoveredMatrixCohort(null)}
                              onClick={() => jumpToSpread('s02')}
                              className="flex items-center justify-between text-left py-1 px-1.5 cursor-pointer bg-transparent border-0"
                              style={{
                                background: isHovered ? 'var(--paper)' : 'transparent',
                                color: 'var(--ink)',
                              }}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className="inline-block w-2.5 h-2.5 flex-shrink-0"
                                  style={{ background: s.color }}
                                />
                                <span className="font-mono text-[12px] font-medium truncate">
                                  {s.id}
                                </span>
                                <span className="mono-meta truncate hidden sm:inline">
                                  {s.modality}
                                </span>
                              </span>
                              <span className="mono-meta num flex-shrink-0 ml-2" style={{ color: 'var(--ink)' }}>
                                {formatNumberPt(s.cellsBins)}{' '}
                                <span style={{ color: 'var(--ink-3)' }}>
                                  ({formatNumberPt(s.pct, 1)}%)
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Full-width 4-Column Folio KPI Strip */}
              <div className="hero-kpi-strip" role="region" aria-label="Indicadores principais do atlas">
                <div className="kpi-cell">
                  <span className="kpi-num">{formatNumberPt(dataset.kpis.humanGroups)}</span>
                  <span className="kpi-cap">Grupos humanos no inventário</span>
                  <span className="kpi-delta">
                    {formatNumberPt(dataset.kpis.independentCohorts)} coortes independentes · 0 integração artificial
                  </span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-num">{formatNumberPt(dataset.kpis.totalCellsBins)}</span>
                  <span className="kpi-cap">Células / bins espaciais únicos</span>
                  <span className="kpi-delta">100% tecidos humanos · sem duplicidade</span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-num">
                    {formatNumberPt(dataset.kpis.evaluatedTumorsSurface)}
                  </span>
                  <span className="kpi-cap">Tumores avaliados (superfície)</span>
                  <span className="kpi-delta">8 alvos single · 28 pares bivalentes</span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-num">
                    {formatNumberPt(
                      dataset.kpis.wave2Artifacts +
                        (extendedData?.meta.wave3_artifacts ?? 31) +
                        (extendedData?.meta.wave4_artifacts ?? 58) +
                        (extendedData?.meta.wave5_artifacts ?? 21)
                    )}
                  </span>
                  <span className="kpi-cap">Artefatos Ondas 2–5 + {extendedData?.meta.total_plots ?? 77} plots HD</span>
                  <span className="kpi-delta">Visium HD · Booleana · BULK NNLS · HPA/GTEx · RNA Velocity</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SPREAD 02 — Inventário de Coortes */}
        <CohortsView cohorts={dataset.cohorts} onExportCsv={exportRowsToCsv} />

        {/* SPREAD 03 — Alvos de Superfície & Janela Terapêutica */}
        <SurfaceTargetsView
          therapeuticWindow={dataset.therapeutic_window}
          surfaceCoverage={dataset.surface_coverage}
          onExportCsv={exportRowsToCsv}
        />

        {/* SPREAD 04 — Vias PROGENy (14 Vias) */}
        <ProgenyView
          progenyRows={dataset.progeny_by_cohort}
          cohorts={dataset.cohorts}
          onExportCsv={exportRowsToCsv}
        />

        {/* SPREAD 05 — Espacial Visium HD SARC037 */}
        <SpatialVisiumView
          niches={dataset.spatial_niches}
          coloc50um={dataset.spatial_50um}
          misty={dataset.spatial_misty}
          onExportCsv={exportRowsToCsv}
        />

        {/* SPREAD 06 — Imunologia T, Comunicação L-R & BioTIP Onda 3 */}
        <ImmunoBioTipView
          tcells={dataset.tcells}
          lrAxes={dataset.lr_top}
          biotipAnchors={dataset.biotip_anchors}
          onExportCsv={exportRowsToCsv}
        />

        {/* SPREAD 07 — Onda 1 & Auditorias (Numbat, SLFN11, edgeR sc/sn & MPs) */}
        {extendedData && (
          <Wave1InventoryView wave1={extendedData.wave1} onExportCsv={exportRowsToCsv} />
        )}

        {/* SPREAD 08 — Onda 3 (Rede Booleana CTMC, Potência/Markov & MSC Congelada) */}
        {extendedData && (
          <Wave3View wave3={extendedData.wave3} onExportCsv={exportRowsToCsv} />
        )}

        {/* SPREAD 09 — Onda 4 (Sobrevida BULK, Híbridas Wrenn 2026, Mieloides & Benchmark) */}
        {extendedData?.wave4 && (
          <Wave4View wave4={extendedData.wave4} onExportCsv={exportRowsToCsv} />
        )}

        {/* SPREAD 10 — Onda 5 (Híbridas Espaciais, Multivariado/NNLS, Segurança HPA+GTEx & Velocity) */}
        {extendedData?.wave5 && (
          <Wave5View wave5={extendedData.wave5} onExportCsv={exportRowsToCsv} />
        )}

        {/* SPREAD 11 — Galeria Completa de Plots do Pipeline (77 figuras HD) */}
        {extendedData && <PlotsGalleryView plots={extendedData.plots_catalog} />}
      </main>

      {/* Quiet Folio Colophon Footer */}
      <footer className="py-10" style={{ borderTop: '1px solid var(--ink)' }}>
        <div className="spread-container flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="logotype" style={{ fontSize: 15, color: 'var(--ink)' }}>
              <span className="logotype-brand">Ewing Atlas</span>
              <span className="logotype-rule" aria-hidden="true" />
              <span className="logotype-title">Human Single-Cell &amp; Spatial Atlas</span>
            </div>
            <div className="mono-meta mt-1">
              Dados exclusivos do pipeline unificado <code>Singlecell</code> · Ondas 1–5
              concluídas (5 coortes Ewing limpas) · {extendedData?.meta.total_plots ?? 77} figuras HD · 100% tecidos humanos · 7 temas WCAG 2.2 AA
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="fig-table-btn" onClick={() => setDrawerOpen(true)}>
              Temas &amp; dados
            </button>
            <button type="button" className="fig-table-btn" onClick={() => jumpToSpread('s01')}>
              Voltar ao topo (01)
            </button>
          </div>
        </div>
      </footer>

      {/* Folio Theme & Data Drawer */}
      <FolioThemeDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeTheme={themeId}
        onSelectTheme={(id) => setThemeId(id)}
        dataset={dataset}
        onDatasetUpdated={(next) => setDataset(next)}
        onRestoreOfficial={loadOfficialJson}
      />
    </div>
  );
}

export default App;
