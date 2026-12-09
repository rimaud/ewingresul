export interface NumbatPcnvRecord {
  cohort: string;
  sample_id: string;
  class: string;
  n_cells_total: string | number;
  n_cells_with_numbat: string | number;
  median_p_cnv: string | number;
  pct_p_cnv_gt05: string | number;
  pct_p_cnv_gt08: string | number;
}

export interface Slfn11MetaRecord {
  subset: string;
  k: string | number;
  r_RE: string | number;
  ci_lo: string | number;
  ci_hi: string | number;
  p_RE: string | number;
  I2: string | number;
  n_pos: string | number;
  p_sign: string | number;
}

export interface MetaProgramRecord {
  cohort: string;
  MP_id: string;
  MP_label: string;
  n_programs: number | null;
  n_patients: number | null;
  best_ref_match: string;
  best_jaccard: number | null;
  top_genes: string;
}

export interface Gse24PairRecord {
  comparison?: string;
  pair_id?: string;
  gene: string;
  log2FC?: string | number;
  logFC?: string | number;
  cpm_pre?: string | number;
  cpm_post?: string | number;
  [key: string]: unknown;
}

export interface EdgerKeyRecord {
  gene: string;
  logFC: number | null;
  logCPM: number | null;
  FDR: number | null;
  direction: string;
}

export interface BooleanTrajectoryRow {
  niche: string;
  time: string | number;
  P_EWS_High_Core: string | number;
  P_EWS_Hybrid: string | number;
  P_Tumor_CAF_like: string | number;
  P_EWS_Low_Inflamed: string | number;
  P_SLFN11: string | number;
  P_MHC1_B2M: string | number;
  P_Bivalent_LINGO1_or_IL1RAP: string | number;
}

export interface BooleanPerturbationRow {
  perturbation: string;
  background: string;
  n_mut: string | number;
  P_Tumor_CAF_like: string | number;
  P_MHC1_B2M: string | number;
  P_SLFN11: string | number;
  P_Bivalent_LINGO1_or_IL1RAP: string | number;
  dP_Tumor_CAF_like: string | number;
  dP_MHC1_B2M: string | number;
  dP_SLFN11: string | number;
}

export interface BooleanValidationRow {
  readout: string;
  model_baseline: string | number;
  model_post_or_caf: string | number;
  model_delta: string | number;
  gse322640_empirical: string;
  concordance: string;
}

export interface PotencySummaryRow {
  cohort: string;
  n_patients: number;
  pot_EWS_High: number | null;
  pot_EWS_Low: number | null;
  pot_TumCAF: number | null;
  partial_r_EWS: number | null;
  partial_r_CAF: number | null;
  top_pos_genes: string[];
  top_neg_genes: string[];
}

export interface MarkovTransitionRow {
  cohort: string;
  from_state: string;
  to_state: string;
  mean_prob: number;
}

export interface MscClassRow {
  cohort: string;
  cell_class: string;
  n_cells: string | number;
  mean_MSC_Full_z: string | number;
  mean_MSC_noAmb_z: string | number;
  spearman_MSC_centroid_noAmb: string | number;
}

export interface MscSpatialRow {
  sample_id: string;
  patient_id: string;
  timepoint: string;
  n_tumor_bins: string | number;
  mean_MSC_noAmb_z: string | number;
  spearman_MSC_centroid_noAmb: string | number;
}

export interface PlotCatalogItem {
  id: string;
  title: string;
  cohort: string;
  wave: 'Onda 1' | 'Onda 2' | 'Onda 3';
  module: string;
  caption: string;
  path: string;
}

export interface EwsV1ClusterRecord {
  cohort: string;
  cluster: string;
  'Cell.Type': string;
  n: number | null;
  mean_EWS_activity: number | null;
  mean_EWS_up: number | null;
  mean_EWS_dn: number | null;
  mean_CAF: number | null;
  pct_high: number | null;
  pct_low: number | null;
  pct_CAF_like: number | null;
}

export interface InfercnvClusterRecord {
  cohort: string;
  cluster: string;
  rank: number | null;
  cnv_score: number | null;
  scevan_pct_tumor: number | null;
  n_cells: number | null;
  'Cell.Type': string;
}

export interface ExtendedAtlasPayload {
  meta: {
    updated: string;
    waves_completed: string[];
    total_plots: number;
    wave3_artifacts: number;
    msc_reference: string;
  };
  wave1: {
    numbat_pcnv: NumbatPcnvRecord[];
    slfn11_meta: Slfn11MetaRecord[];
    metaprograms: MetaProgramRecord[];
    ews_v1_clusters?: EwsV1ClusterRecord[];
    infercnv_clusters?: InfercnvClusterRecord[];
    gse243347_pairs: Gse24PairRecord[];
    edger_sc_vs_sn_key: EdgerKeyRecord[];
  };
  wave3: {
    boolean_trajectories: BooleanTrajectoryRow[];
    boolean_perturbations: BooleanPerturbationRow[];
    boolean_validation: BooleanValidationRow[];
    potency_summary: PotencySummaryRow[];
    markov_transitions: MarkovTransitionRow[];
    msc_by_class: MscClassRow[];
    msc_spatial_pre_post: MscSpatialRow[];
  };
  plots_catalog: PlotCatalogItem[];
}

