import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import type { AtlasDataset, ImportSummary } from '../types/atlas';
import { parseImportedFiles } from '../utils/dataParser';

export interface FolioThemeSpec {
  id: string;
  name: string;
  subtitle: string;
  bandHex: string;
  isDark?: boolean;
}

export const FOLIO_THEMES: FolioThemeSpec[] = [
  {
    id: 'lavender-press',
    name: 'Lavender Press',
    subtitle: 'Papel lavanda editorial · Faixa violeta (padrão)',
    bandHex: '#6C50F6',
  },
  {
    id: 'newsprint',
    name: 'Newsprint',
    subtitle: 'Papel jornal quente · Tinta cobalto e vermelhão',
    bandHex: '#1A1714',
  },
  {
    id: 'night-edition',
    name: 'Night Edition',
    subtitle: 'Modo escuro alto contraste · Faixa âmbar',
    bandHex: '#F2B84B',
    isDark: true,
  },
  {
    id: 'gazette-mono',
    name: 'Gazette Mono',
    subtitle: 'Monocromático de prensa · Preto puro sobre branco',
    bandHex: '#0A0A0A',
  },
  {
    id: 'swiss-poster',
    name: 'Swiss Poster',
    subtitle: 'Estilo tipográfico suíço · Vermelho e azul Klein',
    bandHex: '#D7141A',
  },
  {
    id: 'forest-ochre',
    name: 'Forest & Ochre',
    subtitle: 'Papel creme botânico · Verde-floresta e ocre',
    bandHex: '#24432E',
  },
  {
    id: 'riso-pastel',
    name: 'Riso Pastel',
    subtitle: 'Risografia editorial · Magenta, azul e turquesa',
    bandHex: '#D6246E',
  },
];

interface FolioThemeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTheme: string;
  onSelectTheme: (themeId: string) => void;
  dataset: AtlasDataset;
  onDatasetUpdated: (next: AtlasDataset) => void;
  onRestoreOfficial: () => Promise<void>;
}

export const FolioThemeDrawer: React.FC<FolioThemeDrawerProps> = ({
  isOpen,
  onClose,
  activeTheme,
  onSelectTheme,
  dataset,
  onDatasetUpdated,
  onRestoreOfficial,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDark = activeTheme === 'night-edition';

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setStatusMsg(null);
    setWarnings([]);
    try {
      const files = Array.from(fileList);
      const result: { dataset: AtlasDataset; summary: ImportSummary } = await parseImportedFiles(
        files,
        dataset
      );
      onDatasetUpdated(result.dataset);
      if (result.summary.sectionsUpdated.length > 0) {
        setStatusMsg(
          `Atualizado: ${result.summary.sectionsUpdated.length} tabela(s) a partir de ${result.summary.filesProcessed.join(', ')}.`
        );
      } else {
        setStatusMsg('Nenhum registro reconhecido nos arquivos enviados.');
      }
      if (result.summary.warnings.length > 0) {
        setWarnings(result.summary.warnings);
      }
    } catch {
      setWarnings(['Erro ao processar os arquivos selecionados.']);
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRestore = async () => {
    setBusy(true);
    setStatusMsg(null);
    setWarnings([]);
    try {
      await onRestoreOfficial();
      setStatusMsg('Conjunto oficial ewing_inventory_dashboard_data.json restaurado.');
    } catch {
      setWarnings(['Não foi possível recarregar o JSON oficial anexado.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="drawer-scrim"
      role="dialog"
      aria-modal="true"
      aria-label="Temas editoriais e fonte de dados"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--ink)' }}
        >
          <div>
            <div className="kicker mb-0.5">SISTEMA DE TEMAS · WCAG 2.2 AA</div>
            <h2 className="h3-sub" style={{ fontSize: 18 }}>
              Temas Folio &amp; Dados
            </h2>
          </div>
          <button
            type="button"
            className="fig-table-btn"
            onClick={onClose}
            aria-label="Fechar painel de temas"
          >
            <X className="w-3.5 h-3.5" />
            Fechar
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Quick Light / Dark switch */}
          <div>
            <div className="kicker">ALTERNÂNCIA RÁPIDA CLARO / ESCURO</div>
            <div className="seg-group w-full">
              <button
                type="button"
                className="seg-btn flex-1 justify-center"
                aria-pressed={!isDark}
                onClick={() => onSelectTheme('lavender-press')}
              >
                Modo Claro (Lavender)
              </button>
              <button
                type="button"
                className="seg-btn flex-1 justify-center"
                aria-pressed={isDark}
                onClick={() => onSelectTheme('night-edition')}
              >
                Modo Escuro (Night)
              </button>
            </div>
          </div>

          {/* 7 Curated Folio Themes */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="kicker mb-0">7 PALETAS EDITORIALMENTE CALIBRADAS</div>
              <span className="mono-meta">AA ≥ 4,5:1</span>
            </div>
            <div className="space-y-2">
              {FOLIO_THEMES.map((t) => {
                const selected = activeTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className="swatch-card"
                    aria-pressed={selected}
                    onClick={() => onSelectTheme(t.id)}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold flex items-center gap-2">
                        <span>{t.name}</span>
                        {selected && (
                          <span
                            className="mono-meta px-1.5 py-0.5"
                            style={{
                              background: 'var(--ink)',
                              color: 'var(--paper)',
                              fontSize: 10,
                            }}
                          >
                            ATIVO
                          </span>
                        )}
                      </div>
                      <div className="mono-meta mt-0.5 truncate">{t.subtitle}</div>
                    </div>

                    <span className="swatch-bars" data-swatch={t.id} aria-hidden="true">
                      <span style={{ background: 'var(--paper)' }} />
                      <span style={{ background: 'var(--band)' }} />
                      <span style={{ background: 'var(--violet)' }} />
                      <span style={{ background: 'var(--vermilion)' }} />
                      <span style={{ background: 'var(--magenta)' }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="rule-light" />

          {/* Optional Data Update / Reload */}
          <div>
            <div className="kicker">FONTE DOS DADOS CIENTÍFICOS</div>
            <div className="folio-box space-y-3">
              <div className="mono-meta">
                Fonte ativa:{' '}
                <strong style={{ color: 'var(--ink)' }}>{dataset.sourceLabel}</strong>
                {dataset.lastUpdated ? ` · Atualizado ${dataset.lastUpdated}` : ''}
              </div>
              <p className="text-[12px]" style={{ color: 'var(--ink-2)' }}>
                O painel carrega automaticamente o JSON consolidado real anexado (
                <code>ewing_inventory_dashboard_data.json</code>). Caso queira testar outra versão
                do JSON ou algum dos 10 CSVs exportados, carregue abaixo.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.csv,.tsv"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="fig-table-btn"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {busy ? 'Carregando…' : 'Importar JSON / CSV'}
                </button>
                <button
                  type="button"
                  className="fig-table-btn"
                  disabled={busy}
                  onClick={handleRestore}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar JSON oficial
                </button>
              </div>

              {statusMsg && (
                <div
                  className="mono-meta p-2"
                  style={{
                    borderLeft: '3px solid var(--sem-green)',
                    background: 'var(--paper)',
                    color: 'var(--ink)',
                  }}
                >
                  {statusMsg}
                </div>
              )}

              {warnings.length > 0 && (
                <div
                  className="mono-meta p-2 space-y-1"
                  style={{
                    borderLeft: '3px solid var(--sem-red)',
                    background: 'var(--paper)',
                    color: 'var(--sem-red-ink)',
                  }}
                >
                  {warnings.map((w, idx) => (
                    <div key={idx}>{w}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
