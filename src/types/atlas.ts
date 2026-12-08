export type SectionId =
  | 'cohorts'
  | 'surface'
  | 'progeny'
  | 'spatial'
  | 'immuno';

export type DatasetKey =
  | 'cohorts'
  | 'therapeutic_window'
  | 'surface_coverage'
  | 'progeny_by_cohort'
  | 'spatial_niches'
  | 'spatial_50um'
  | 'spatial_misty'
  | 'tcells'
  | 'biotip_anchors'
  | 'lr_top';

export interface AtlasKpis {
  humanGroups: number;
  independentCohorts: number;
  totalCellsBins: number;
  evaluatedTumorsSurface: number;
  wave2Artifacts: number;
  updated?: string;
}

export interface CohortRecord {
  id: string;
  name: string;
  accession?: string;
  modality: string;
  platform?: string;
  cellsBins: number | null;
  patientsOrSamples: number | null;
  nTumors: number | null;
  wave1Status: string;
  wave2Status: string;
  keyFindings: string[];
  tissueOrigin?: string;
  verifiedOnly?: boolean;
  raw?: Record<string, unknown>;
}

export type WindowCategory = 'favorable' | 'moderate' | 'off_tumor_alert';

export interface TherapeuticWindowRecord {
  gene: string;
  tumorExpr: number | null;
  maxOffExpr: number | null;
  maxOffCompartment: string | null;
  ratio: number | null;
  cafTrue: number | null;
  myeloid: number | null;
  endothelial: number | null;
  tCell: number | null;
  category: WindowCategory;
  note?: string;
  raw?: Record<string, unknown>;
}

export interface SurfaceCoverageRecord {
  targetCombo: string;
  strategy: 'single' | 'bivalent';
  nTumors: number | null;
  medGt0: number | null;
  medGt05: number | null;
  minGt0: number | null;
  byCohort: Record<string, number | null>;
  note?: string;
  raw?: Record<string, unknown>;
}

export const PROGENY_CELL_CLASSES = [
  'Ewing_sarcoma_High',
  'Tumor_CAF_like',
  'CAF_true',
  'Myeloid',
  'Endothelial',
  'T_cell',
] as const;

export type ProgenyCellClass = (typeof PROGENY_CELL_CLASSES)[number];

export interface ProgenyRow {
  cohort: string;
  pathway: string;
  scores: Record<string, number | null>;
}

export interface SpatialNicheRecord {
  niche: string;
  nPairs: number | null;
  prePct: number | null;
  postPct: number | null;
  foldChange: number | null;
  deltaPp: number | null;
  deltaClr: number | null;
  nPatientsUp: number | null;
  nPatientsDn: number | null;
  pairedTP: number | null;
  perPatient?: string;
  direction: 'collapse' | 'expansion' | 'stable';
  note?: string;
  raw?: Record<string, unknown>;
}

export interface SpatialColocalizationRecord {
  patient: string;
  compartment: string;
  prePct: number | null;
  postPct: number | null;
  foldChange: number | null;
  deltaPp: number | null;
  myeloidPrePct: number | null;
  myeloidPostPct: number | null;
  nTumorBinsPre: number | null;
  nTumorBinsPost: number | null;
  mhc1NearMyeloidPre: number | null;
  mhc1NearMyeloidPost: number | null;
  raw?: Record<string, unknown>;
}

export interface SpatialMistyRecord {
  signature: string;
  view: string;
  nPairs: number | null;
  preValue: number | null;
  postValue: number | null;
  gainFold: number | null;
  nJuxUp: number | null;
  parPreValue: number | null;
  parPostValue: number | null;
  betaCafPre: number | null;
  betaCafPost: number | null;
  betaTamPre: number | null;
  betaTamPost: number | null;
  note?: string;
  raw?: Record<string, unknown>;
}

export interface TCellPatientRecord {
  patient: string;
  cohort: string;
  nTCells: number | null;
  CD8: number | null;
  Cyto: number | null;
  Tpex: number | null;
  Exh: number | null;
  Treg: number | null;
  foxp3Treg: number | null;
  PD1_pos: number | null;
  tumorMhc1: number | null;
  tumorSlfn11: number | null;
  raw?: Record<string, unknown>;
}

export interface LRReproducibleRecord {
  axis: string;
  ligand: string;
  receptor: string;
  pathway?: string;
  cohortsCount: number | null;
  cohortsTotal: number | null;
  sourceClass?: string;
  targetClass?: string;
  score?: number | null;
  cohortsList?: string;
  raw?: Record<string, unknown>;
}

export interface BioTipAnchorRecord {
  rank: number | null;
  gene: string;
  occurrences: number | null;
  nCohorts: number | null;
  cohortsList?: string;
  raw?: Record<string, unknown>;
}

export interface AtlasDataset {
  kpis: AtlasKpis;
  cohorts: CohortRecord[];
  therapeutic_window: TherapeuticWindowRecord[];
  surface_coverage: SurfaceCoverageRecord[];
  progeny_by_cohort: ProgenyRow[];
  spatial_niches: SpatialNicheRecord[];
  spatial_50um: SpatialColocalizationRecord[];
  spatial_misty: SpatialMistyRecord[];
  tcells: TCellPatientRecord[];
  lr_top: LRReproducibleRecord[];
  biotip_anchors: BioTipAnchorRecord[];
  loadedSections: Record<DatasetKey, boolean>;
  sourceLabel: string;
  importedFiles: string[];
  lastUpdated: string | null;
}

export interface ImportSummary {
  filesProcessed: string[];
  sectionsUpdated: DatasetKey[];
  recordCounts: Partial<Record<DatasetKey, number>>;
  warnings: string[];
}
