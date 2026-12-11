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
  wave: 'Onda 1' | 'Onda 2' | 'Onda 3' | 'Onda 4' | 'Onda 5';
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

export interface MyeloidSubtypeRecord {
  cohort: string;
  myeloid_subtype: string;
  n_cells: number | null;
  pct_of_myeloid: number | null;
  pct_C1QA: number | null;
  pct_SPP1: number | null;
  pct_APOE: number | null;
  mean_TREM2: number | null;
  pct_CD163: number | null;
  mean_IL1B: number | null;
  mean_S100A8: number | null;
  mean_HLA_DRA: number | null;
}

export interface HybridQuadrantRecord {
  cohort: string;
  mode: string;
  quadrant: string;
  n_cells: number | null;
  pct_tumor: number | null;
  med_nUMI: number | null;
  nUMI_ratio_vs_EWSHigh: number | null;
  pct_overlap_Tumor_CAF_like: number | null;
  mean_TGFBR2: number | null;
  mean_TGFB2: number | null;
  pct_NT5E: number | null;
  mean_SLFN11: number | null;
  pct_LINGO1: number | null;
  pct_STEAP1: number | null;
  pct_IL1RAP: number | null;
  mean_B2M: number | null;
}

export interface HybridConvergenceRecord {
  cohort: string;
  metric: string;
  sample_id: string;
  jaccard_Std_vs_noAmb: number | null;
  jaccard_HybNoAmb_vs_TumCAF: number | null;
  pct_TumCAF_inside_HybOrRep: number | null;
  numbat_n_hybrid: number | null;
  numbat_med_p_cnv_hybrid: number | null;
  numbat_pct_p_cnv_gt05: number | null;
}

export interface HybridSpatialRecord {
  unit_id: string;
  n_tumor: number | null;
  pct_Fusion_Hybrid_noAmb: number | null;
  nUMI_ratio_Hyb_vs_High: number | null;
  mean_TGFBR2_Hyb: number | null;
  mean_TGFBR2_High: number | null;
  pct_LINGO1_Hyb: number | null;
  pct_IL1RAP_Hyb: number | null;
}

export interface BulkSurvivalMetaRecord {
  endpoint: 'OS' | 'EFS' | string;
  signature: string;
  k_cohorts: number | null;
  cohorts: string;
  total_n: number | null;
  total_events: number | null;
  HR_RE: number | null;
  CI95_lo: number | null;
  CI95_hi: number | null;
  p_RE: number | null;
  I2_pct: number | null;
  n_HR_gt1: number | null;
}

export interface BulkSurvivalCoxRecord {
  cohort: string;
  in_meta: boolean;
  endpoint: string;
  signature: string;
  n_samples: number | null;
  n_events: number | null;
  HR: number | null;
  CI95_lo: number | null;
  CI95_hi: number | null;
  p_cox: number | null;
}

export interface BenchmarkSlingshotRecord {
  cohort: string;
  patient_id: string;
  n_cells: number | null;
  mst_lineage: string;
  root_state: string;
  spearman_Slingshot_vs_12b: number | null;
  spearman_Slingshot_vs_CAFlikeness: number | null;
}

export interface SsgseaHallmarkRecord {
  cohort: string;
  hallmark: string;
  mean_EWS_High: number | null;
  mean_EWS_Low: number | null;
  mean_TumCAF: number | null;
  delta_TumCAF_minus_High: number | null;
}

export interface Wave5HybridDistRecord {
  sample_id: string;
  patient_id: string;
  timepoint: string;
  n_tumor_w70: number | null;
  n_Hybrid: number | null;
  med_dist_CAF_Hybrid_um: number | null;
  med_dist_CAF_High_um: number | null;
  delta_CAF_um: number | null;
  block_perm_p_CAF: number | null;
  med_dist_TAM_Hybrid_um: number | null;
  med_dist_TAM_High_um: number | null;
  delta_TAM_um: number | null;
  block_perm_p_TAM: number | null;
  pct_Hybrid_near_CAF_50um: number | null;
  pct_High_near_CAF_50um: number | null;
  pct_Hybrid_near_TAM_50um: number | null;
  pct_High_near_TAM_50um: number | null;
}

export interface Wave5HybridAxesRecord {
  sample_id: string;
  patient_id: string;
  timepoint: string;
  quadrant: string;
  n_bins: number | null;
  pct_in_interface_50um: number | null;
  juxta_C1Q_x_LRP1_24um: number | null;
  juxta_SPP1_x_CD44_24um: number | null;
  juxta_TGFB2_x_TGFBR2_24um: number | null;
  mean_LINGO1: number | null;
  mean_SLFN11: number | null;
}

export interface Wave5BulkMultivarRecord {
  endpoint: string;
  model: string;
  signature: string;
  k_cohorts: number | null;
  total_n: number | null;
  total_events: number | null;
  HR_RE: number | null;
  CI95_lo: number | null;
  CI95_hi: number | null;
  p_RE: number | null;
  I2_pct: number | null;
  n_HR_gt1: number | null;
}

export interface Wave5BulkDeconvRecord {
  endpoint: string;
  model: string;
  fraction: string;
  k_cohorts: number | null;
  total_n: number | null;
  total_events: number | null;
  HR_RE: number | null;
  CI95_lo: number | null;
  CI95_hi: number | null;
  p_RE: number | null;
  I2_pct: number | null;
  n_HR_gt1: number | null;
}

export interface Wave5TargetSafetyRecord {
  gene: string;
  max_CNS_nTPM: number | null;
  top_CNS_tissue: string;
  max_VitalPeriph_nTPM: number | null;
  top_VitalPeriph: string;
  gtex_max_VitalPeriph_nTPM: number | null;
  intratumor_ratio: number | null;
  med_tumor_cov_gt05: number | null;
  cns_warning: string;
  peripheral_safety_tier: string;
  safety_composite_score: number | null;
}

export interface Wave5BivalentSafetyRecord {
  pair: string;
  med_tumor_cov_gt0: number | null;
  med_tumor_cov_gt05: number | null;
  min_tumor_cov_gt0: number | null;
  AND_max_CNS_nTPM: number | null;
  AND_max_VitalPeriph_nTPM: number | null;
  AND_top_VitalPeriph: string;
  AND_max_AllNormal_nTPM: number | null;
  OR_max_CNS_nTPM: number | null;
  OR_max_VitalPeriph_nTPM: number | null;
}

export interface Wave5VelocityRecord {
  cohort: string;
  sample_id: string;
  n_tumor_cells: number | null;
  n_velocity_genes: number | null;
  pct_unspliced_global: number | null;
  p_High_to_TumCAF: number | null;
  p_TumCAF_to_High: number | null;
  p_Low_to_TumCAF: number | null;
  p_TumCAF_to_Low: number | null;
  bidirectionality_ratio: number | null;
  spearman_vs_Markov12b_all: number | null;
  spearman_vs_Markov12b_offdiag: number | null;
}

export interface RctdCleanRefRecord {
  RCTD_Class: string;
  GSE277083: number | null;
  PRJNA1088440: number | null;
  total: number | null;
}

export interface ExtendedAtlasPayload {
  meta: {
    updated: string;
    waves_completed: string[];
    total_plots: number;
    wave3_artifacts: number;
    wave4_artifacts?: number;
    wave5_artifacts?: number;
    msc_reference: string;
    bulk_survival_cohorts?: string;
    rctd_reference?: string;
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
  wave4?: {
    myeloid_subtypes: MyeloidSubtypeRecord[];
    hybrid_quadrants: HybridQuadrantRecord[];
    hybrid_convergence: HybridConvergenceRecord[];
    hybrid_spatial_pre_post: HybridSpatialRecord[];
    survival_meta: BulkSurvivalMetaRecord[];
    survival_cox: BulkSurvivalCoxRecord[];
    benchmark_slingshot: BenchmarkSlingshotRecord[];
    ssgsea_hallmarks: SsgseaHallmarkRecord[];
  };
  wave5?: {
    hybrid_spatial_dist: Wave5HybridDistRecord[];
    hybrid_spatial_axes: Wave5HybridAxesRecord[];
    bulk_multivar_meta: Wave5BulkMultivarRecord[];
    bulk_deconv_meta: Wave5BulkDeconvRecord[];
    target_safety_ranking: Wave5TargetSafetyRecord[];
    bivalent_and_or: Wave5BivalentSafetyRecord[];
    rna_velocity: Wave5VelocityRecord[];
    rctd_clean_ref: RctdCleanRefRecord[];
  };
  plots_catalog: PlotCatalogItem[];
}

