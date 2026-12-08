import type { AtlasDataset, DatasetKey } from '../types/atlas';

export const COHORT_MODALITIES = [
  'scRNA_10x_3p',
  'scRNA_10x_5p',
  'scRNA_integrated',
  'scRNA_CELseq2',
  'snRNA_10x',
  'Visium_HD_8um',
] as const;

export const EMPTY_LOADED_SECTIONS: Record<DatasetKey, boolean> = {
  cohorts: false,
  therapeutic_window: false,
  surface_coverage: false,
  progeny_by_cohort: false,
  spatial_niches: false,
  spatial_50um: false,
  spatial_misty: false,
  tcells: false,
  biotip_anchors: false,
  lr_top: false,
};

export function createEmptyAtlasDataset(): AtlasDataset {
  return {
    kpis: {
      humanGroups: 6,
      independentCohorts: 5,
      totalCellsBins: 283163,
      evaluatedTumorsSurface: 32,
      wave2Artifacts: 58,
      updated: '2026-12-07',
    },
    cohorts: [],
    therapeutic_window: [],
    surface_coverage: [],
    progeny_by_cohort: [],
    spatial_niches: [],
    spatial_50um: [],
    spatial_misty: [],
    tcells: [],
    lr_top: [],
    biotip_anchors: [],
    loadedSections: { ...EMPTY_LOADED_SECTIONS },
    sourceLabel: 'Carregando ewing_inventory_dashboard_data.json...',
    importedFiles: [],
    lastUpdated: null,
  };
}
