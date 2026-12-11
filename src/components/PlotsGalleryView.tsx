import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Maximize2, X } from 'lucide-react';
import type { PlotCatalogItem } from '../types/extended';

interface PlotsGalleryViewProps {
  plots: PlotCatalogItem[];
}

const COHORT_TABS = [
  'ALL',
  'Cross-Cohort',
  'PRJNA1088440',
  'GSE277083',
  'GSE243347',
  'SCPCP000015',
  'GSE322640',
];

const WAVE_TABS = ['ALL', 'Onda 1', 'Onda 2', 'Onda 3', 'Onda 4', 'Onda 5'] as const;

export const PlotsGalleryView: React.FC<PlotsGalleryViewProps> = ({ plots }) => {
  const [cohortFilter, setCohortFilter] = useState<string>('ALL');
  const [waveFilter, setWaveFilter] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plots.filter((p) => {
      if (cohortFilter !== 'ALL' && p.cohort !== cohortFilter) return false;
      if (waveFilter !== 'ALL' && p.wave !== waveFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.cohort} ${p.wave} ${p.module} ${p.caption}`.toLowerCase().includes(q);
    });
  }, [plots, cohortFilter, waveFilter, search]);

  useEffect(() => {
    if (activeIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIdx(null);
      if (e.key === 'ArrowRight') setActiveIdx((i) => (i === null ? null : (i + 1) % filtered.length));
      if (e.key === 'ArrowLeft')
        setActiveIdx((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, filtered.length]);

  const activePlot = activeIdx !== null ? filtered[activeIdx] ?? null : null;

  return (
    <section id="s11" className="spread" aria-labelledby="h-s11">
      <div className="spread-container space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--rule)]">
          <div>
            <p className="kicker">11 · GALERIA COMPLETA DE PLOTS DO PIPELINE (ONDAS 1, 2, 3, 4 &amp; 5)</p>
            <h2 id="h-s11" className="headline-h2">
              {plots.length} figuras reais de alta resolução — todas as 5 coortes limpas e módulos
            </h2>
            <p className="body-single mt-2 max-w-3xl">
              Espelho visual completo do inventário Excel/Sheets: UMAPs M4, <code>inferCNV</code>,
              Eixo EWS v1, DotPlots Ewing v2, Meta-Programas <code>starCAT</code>, <code>decoupleR</code>,
              <code>Numbat</code>, painéis H&amp;E Visium HD <code>P013</code> Pré/Pós, eixos L-R, Nichos/MISTy,
              Alvos de Superfície, Células T/BioTIP, Rede Booleana <code>12a</code>, Potência/Markov{' '}
              <code>12b</code>, Projeção MSC <code>12c</code>, Sobrevida BULK <code>13c</code>, Híbridas{' '}
              <code>13b</code>, Mieloides <code>13a</code>, Benchmark <code>13d</code> e Onda 5 (<code>14a</code>–<code>14d</code>). Clique em qualquer figura para zoom.
            </p>
          </div>
          <div className="mono-meta">
            Mostrando <strong>{filtered.length}</strong> de {plots.length} figuras
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="seg-group" role="group" aria-label="Filtrar por onda">
              {WAVE_TABS.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`seg-btn ${waveFilter === w ? 'is-active' : ''}`}
                  onClick={() => {
                    setWaveFilter(w);
                    setActiveIdx(null);
                  }}
                >
                  {w === 'ALL' ? 'Todas ondas' : w}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActiveIdx(null);
              }}
              placeholder="Buscar UMAP, Numbat, H&E, BioTIP, Booleana, MSC..."
              className="folio-input flex-1 min-w-[240px]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {COHORT_TABS.map((c) => {
              const count =
                c === 'ALL' ? plots.length : plots.filter((p) => p.cohort === c).length;
              const isActive = cohortFilter === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCohortFilter(c);
                    setActiveIdx(null);
                  }}
                  className="px-3 py-1.5 font-mono text-[11px] cursor-pointer transition-colors"
                  style={{
                    background: isActive ? 'var(--ink)' : 'var(--paper-raised)',
                    color: isActive ? 'var(--white)' : 'var(--ink)',
                    border: '1px solid var(--rule)',
                  }}
                >
                  {c === 'ALL' ? 'Todos datasets' : c} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid of Figures */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p, idx) => (
            <article
              key={p.id}
              className="flex flex-col overflow-hidden group"
              style={{ background: 'var(--paper-raised)', border: '1px solid var(--rule)' }}
            >
              <button
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="relative block w-full text-left overflow-hidden cursor-zoom-in border-0 p-0"
                style={{ background: '#FFFFFF', aspectRatio: '16 / 10' }}
                aria-label={`Ampliar ${p.title}`}
              >
                <img
                  src={p.path}
                  alt={p.title}
                  loading="lazy"
                  className="w-full h-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <span
                  className="absolute top-2 right-2 p-1.5 opacity-85"
                  style={{ background: 'var(--ink)', color: 'var(--white)' }}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </button>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="px-1.5 py-0.5 font-mono text-[10px] font-bold"
                      style={{
                        background:
                          p.wave === 'Onda 5'
                            ? '#0F766E'
                            : p.wave === 'Onda 4'
                            ? 'var(--magenta)'
                            : p.wave === 'Onda 3'
                            ? 'var(--vermilion)'
                            : p.wave === 'Onda 2'
                            ? 'var(--violet)'
                            : 'var(--ink)',
                        color: 'var(--white)',
                      }}
                    >
                      {p.wave}
                    </span>
                    <span className="mono-meta font-semibold">{p.cohort}</span>
                    <span className="mono-meta">· {p.module}</span>
                  </div>
                  <h3 className="text-[13px] font-bold leading-snug" style={{ color: 'var(--ink)' }}>
                    {p.title}
                  </h3>
                  <p className="text-[12px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                    {p.caption}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid var(--rule)' }}>
                  <button
                    type="button"
                    className="fig-table-btn"
                    onClick={() => setActiveIdx(idx)}
                  >
                    Ampliar figura
                  </button>
                  <a
                    href={p.path}
                    download={`${p.id}.png`}
                    className="mono-meta inline-flex items-center gap-1 hover:underline"
                    style={{ color: 'var(--violet-ink)' }}
                  >
                    <Download className="w-3 h-3" /> PNG
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {activePlot && activeIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          style={{ background: 'rgba(12, 11, 16, 0.88)' }}
          onClick={() => setActiveIdx(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activePlot.title}
        >
          <div
            className="relative max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden"
            style={{ background: 'var(--paper)', border: '1px solid var(--rule)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-3 px-4 py-3"
              style={{ borderBottom: '1px solid var(--rule)', background: 'var(--paper-raised)' }}
            >
              <div className="min-w-0">
                <div className="mono-meta">
                  {activePlot.wave} · {activePlot.cohort} · {activePlot.module} ({activeIdx + 1}/
                  {filtered.length})
                </div>
                <div className="font-bold text-sm truncate" style={{ color: 'var(--ink)' }}>
                  {activePlot.title}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  className="fig-table-btn"
                  onClick={() =>
                    setActiveIdx((activeIdx - 1 + filtered.length) % filtered.length)
                  }
                  aria-label="Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="fig-table-btn"
                  onClick={() => setActiveIdx((activeIdx + 1) % filtered.length)}
                  aria-label="Próxima"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <a
                  href={activePlot.path}
                  download={`${activePlot.id}.png`}
                  className="fig-table-btn inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Baixar
                </a>
                <button
                  type="button"
                  className="fig-table-btn"
                  onClick={() => setActiveIdx(null)}
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 flex items-center justify-center bg-white">
              <img
                src={activePlot.path}
                alt={activePlot.title}
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>

            <div
              className="px-4 py-2.5 text-xs"
              style={{ borderTop: '1px solid var(--rule)', color: 'var(--ink-2)' }}
            >
              {activePlot.caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

