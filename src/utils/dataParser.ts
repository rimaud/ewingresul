import type {
  AtlasDataset,
  BioTipAnchorRecord,
  CohortRecord,
  DatasetKey,
  ImportSummary,
  LRReproducibleRecord,
  ProgenyRow,
  SpatialColocalizationRecord,
  SpatialMistyRecord,
  SpatialNicheRecord,
  SurfaceCoverageRecord,
  TCellPatientRecord,
  TherapeuticWindowRecord,
  WindowCategory,
} from '../types/atlas';
import { PROGENY_CELL_CLASSES } from '../types/atlas';

function toNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string') {
    const cleaned = val
      .trim()
      .replace(/%/g, '')
      .replace(/x$/i, '')
      .replace(/×$/i, '')
      .replace(/\s+/g, '');
    if (!cleaned || cleaned === 'NA' || cleaned === 'NaN' || cleaned === 'null' || cleaned === '-') {
      return null;
    }
    const normalized =
      cleaned.includes(',') && !cleaned.includes('.')
        ? cleaned.replace(',', '.')
        : cleaned.replace(/,/g, '');
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toStringVal(val: unknown, fallback = ''): string {
  if (val === null || val === undefined) return fallback;
  return String(val).trim();
}

function pickField(obj: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(obj);
  const lowerMap = new Map<string, string>();
  for (const k of keys) {
    lowerMap.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), k);
  }
  for (const c of candidates) {
    if (c in obj && obj[c] !== undefined && obj[c] !== '') return obj[c];
    const norm = c.toLowerCase().replace(/[^a-z0-9]/g, '');
    const matched = lowerMap.get(norm);
    if (matched && obj[matched] !== undefined && obj[matched] !== '') {
      return obj[matched];
    }
  }
  return undefined;
}

function classifyWindow(ratio: number | null, gene: string): WindowCategory {
  if (ratio !== null) {
    if (ratio >= 3.0) return 'favorable';
    if (ratio >= 1.0) return 'moderate';
    return 'off_tumor_alert';
  }
  const upper = gene.toUpperCase();
  if (upper === 'LINGO1' || upper === 'STEAP1') return 'favorable';
  if (upper === 'IL1RAP') return 'moderate';
  return 'off_tumor_alert';
}

export function parseCsvText(text: string): Record<string, string>[] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmpty.length < 2) return [];

  const headers = nonEmpty[0].map((h) => h.trim());
  return nonEmpty.slice(1).map((r) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = (r[idx] ?? '').trim();
    });
    return record;
  });
}

function normalizeCohorts(rawList: unknown[]): CohortRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const id = toStringVal(
        pickField(item, ['cohort_id', 'cohort', 'group', 'group_id', 'id', 'dataset', 'name']),
        `Coorte_${idx + 1}`
      );
      const accession = toStringVal(pickField(item, ['accession', 'study', 'reference'])) || undefined;
      const modality = toStringVal(
        pickField(item, ['modality', 'assay', 'modalidade']),
        'Não especificado'
      );
      const platform = toStringVal(pickField(item, ['platform', 'technology'])) || undefined;
      const cellsBins = toNumber(
        pickField(item, [
          'n_cells_or_bins',
          'n_cells_bins',
          'cells_bins',
          'n_cells',
          'cells',
          'bins',
          'n_bins',
          'total_cells',
        ])
      );
      const patientsOrSamples = toNumber(
        pickField(item, ['n_samples', 'samples', 'n_patients', 'patients'])
      );
      const nTumors = toNumber(pickField(item, ['n_tumors', 'tumors']));
      const wave1Status = toStringVal(
        pickField(item, ['wave1_status', 'wave1', 'onda1', 'status_onda1']),
        'Concluída'
      );
      const wave2Status = toStringVal(
        pickField(item, ['wave2_status', 'wave2', 'onda2', 'status_onda2']),
        'Concluída'
      );
      const rawFindings = pickField(item, [
        'key_finding',
        'key_findings',
        'findings',
        'highlights',
        'summary',
        'achados_chave',
      ]);
      let keyFindings: string[] = [];
      if (Array.isArray(rawFindings)) {
        keyFindings = rawFindings.map((f) => toStringVal(f)).filter(Boolean);
      } else if (typeof rawFindings === 'string' && rawFindings.trim()) {
        keyFindings = rawFindings
          .split(/\s*;\s*|\n+/)
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return {
        id,
        name: id,
        accession,
        modality,
        platform,
        cellsBins,
        patientsOrSamples,
        nTumors,
        wave1Status,
        wave2Status,
        tissueOrigin: accession ? `${accession} · ${platform ?? modality}` : platform ?? 'Tecido humano',
        keyFindings: keyFindings.length > 0 ? keyFindings : ['Registro carregado do inventário mestre.'],
        verifiedOnly: false,
        raw: item,
      };
    });
}

function normalizeTherapeuticWindow(rawList: unknown[]): TherapeuticWindowRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const gene = toStringVal(
        pickField(item, ['gene', 'target', 'symbol', 'marker', 'surface_target'])
      );
      const tumorExpr = toNumber(pickField(item, ['Tumor', 'tumor', 'tumor_mean', 'tumor_expr']));
      const cafTrue = toNumber(pickField(item, ['CAF_true', 'caf_true', 'caf']));
      const myeloid = toNumber(pickField(item, ['Myeloid', 'myeloid']));
      const endothelial = toNumber(pickField(item, ['Endothelial', 'endothelial', 'endo']));
      const tCell = toNumber(pickField(item, ['T_cell', 't_cell', 'tcell']));

      const explicitMaxOff = toNumber(pickField(item, ['MaxOff', 'max_off', 'maxoff', 'max_off_tumor']));
      const compEntries: Array<[string, number | null]> = [
        ['CAF_true', cafTrue],
        ['Myeloid', myeloid],
        ['Endothelial', endothelial],
        ['T_cell', tCell],
      ];
      const validComps = compEntries.filter((e): e is [string, number] => e[1] !== null);
      let maxOffExpr = explicitMaxOff;
      let maxOffCompartment =
        toStringVal(pickField(item, ['max_off_compartment', 'limiting_compartment']), '') || null;

      if (validComps.length > 0) {
        const highest = validComps.reduce((a, b) => (b[1] > a[1] ? b : a));
        if (maxOffExpr === null) maxOffExpr = highest[1];
        if (!maxOffCompartment) maxOffCompartment = highest[0];
      }

      let ratio = toNumber(
        pickField(item, [
          'Ratio_Tumor_MaxOff',
          'ratio_tumor_maxoff',
          'ratio',
          'tumor_maxoff_ratio',
          'therapeutic_window',
        ])
      );
      if (ratio === null && tumorExpr !== null && maxOffExpr !== null && maxOffExpr > 0) {
        ratio = Number((tumorExpr / maxOffExpr).toFixed(2));
      }

      const category = classifyWindow(ratio, gene);
      const defaultNote =
        category === 'favorable'
          ? `Janela favorável (${ratio?.toFixed(2)}×); limitante off-tumor: ${maxOffCompartment ?? '—'} (${maxOffExpr ?? '—'}%).`
          : category === 'moderate'
          ? `Janela intermediária (${ratio?.toFixed(2)}×); off-tumor principal em ${maxOffCompartment ?? '—'} (${maxOffExpr ?? '—'}%).`
          : `Alerta off-tumor (${ratio?.toFixed(2)}×): expressão em ${maxOffCompartment ?? 'estroma/imune'} (${maxOffExpr ?? '—'}%) excede Tumor (${tumorExpr ?? '—'}%).`;

      return {
        gene,
        tumorExpr,
        maxOffExpr,
        maxOffCompartment,
        ratio,
        cafTrue,
        myeloid,
        endothelial,
        tCell,
        category,
        note: toStringVal(pickField(item, ['note', 'comment'])) || defaultNote,
        raw: item,
      };
    })
    .filter((r) => Boolean(r.gene));
}

const KNOWN_COVERAGE_COHORTS = [
  'PRJNA1054289',
  'PRJNA1088440',
  'GSE243347',
  'SCPCP000015',
  'GSE322640',
];

function normalizeSurfaceCoverage(rawList: unknown[]): SurfaceCoverageRecord[] {
  const out: SurfaceCoverageRecord[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const targetCombo = toStringVal(
      pickField(rec, ['target_combo', 'target', 'combo', 'gene', 'panel', 'alvo'])
    );
    if (!targetCombo) continue;

    const targetType = toStringVal(pickField(rec, ['target_type', 'strategy', 'type'])).toLowerCase();
    const isBivalent =
      targetType.includes('bi') ||
      targetType.includes('dual') ||
      targetCombo.includes('+') ||
      targetCombo.includes('/');

    const byCohort: Record<string, number | null> = {};
    for (const c of KNOWN_COVERAGE_COHORTS) {
      const val = toNumber(pickField(rec, [c]));
      if (val !== null) byCohort[c] = val;
    }

    out.push({
      targetCombo,
      strategy: isBivalent ? 'bivalent' : 'single',
      nTumors: toNumber(pickField(rec, ['n_tumors', 'tumors', 'n'])),
      medGt0: toNumber(pickField(rec, ['med_gt0', 'median_gt0', 'coverage_pct', 'coverage'])),
      medGt05: toNumber(pickField(rec, ['med_gt05', 'median_gt05'])),
      minGt0: toNumber(pickField(rec, ['min_gt0', 'min'])),
      byCohort,
      note: toStringVal(pickField(rec, ['note', 'comment'])) || undefined,
      raw: rec,
    });
  }
  return out;
}

function normalizeProgeny(rawData: unknown): ProgenyRow[] {
  const rows: ProgenyRow[] = [];

  const pushMatrixRows = (cohortName: string, entries: unknown[]) => {
    const objEntries = entries.filter(
      (e): e is Record<string, unknown> => Boolean(e && typeof e === 'object')
    );
    if (objEntries.length === 0) return;

    const first = objEntries[0];
    const hasCellTypeCol =
      pickField(first, ['cell_type', 'celltype', 'class', 'compartment', 'cluster']) !== undefined;
    const hasScoreCol =
      pickField(first, ['score', 'activity', 'mean_activity', 'mean', 'value']) !== undefined;

    if (hasCellTypeCol && hasScoreCol) {
      const map = new Map<string, ProgenyRow>();
      for (const item of objEntries) {
        const c = toStringVal(pickField(item, ['cohort', 'group', 'dataset']), cohortName);
        const pathway = toStringVal(pickField(item, ['pathway', 'via', 'name', 'source']));
        const cellType = toStringVal(
          pickField(item, ['cell_type', 'celltype', 'class', 'compartment', 'cluster'])
        );
        const score = toNumber(
          pickField(item, ['score', 'activity', 'mean_activity', 'mean', 'value'])
        );
        if (!pathway || !cellType) continue;
        const key = `${c}::${pathway}`;
        if (!map.has(key)) map.set(key, { cohort: c, pathway, scores: {} });
        map.get(key)!.scores[cellType] = score;
      }
      rows.push(...map.values());
    } else {
      for (const item of objEntries) {
        const c = toStringVal(pickField(item, ['cohort', 'group', 'dataset']), cohortName);
        const pathway = toStringVal(pickField(item, ['pathway', 'via', 'name', 'source', 'index']));
        if (!pathway) continue;
        const scores: Record<string, number | null> = {};
        for (const cls of PROGENY_CELL_CLASSES) {
          scores[cls] = toNumber(item[cls]);
        }
        rows.push({ cohort: c, pathway, scores });
      }
    }
  };

  if (Array.isArray(rawData)) {
    pushMatrixRows('ALL', rawData);
  } else if (rawData && typeof rawData === 'object') {
    for (const [cohortKey, val] of Object.entries(rawData as Record<string, unknown>)) {
      if (Array.isArray(val)) {
        pushMatrixRows(cohortKey, val);
      }
    }
  }
  return rows;
}

function normalizeSpatialNiches(rawList: unknown[]): SpatialNicheRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const niche = toStringVal(
        pickField(item, ['Niche_Label', 'niche_label', 'niche', 'niche_id', 'cluster', 'name'])
      );
      const prePct = toNumber(
        pickField(item, ['med_pct_Pre', 'pre_pct', 'pre', 'med_pct_pre', 'pct_pre'])
      );
      const postPct = toNumber(
        pickField(item, ['med_pct_Post', 'post_pct', 'post', 'med_pct_post', 'pct_post'])
      );

      let foldChange = toNumber(pickField(item, ['fold_change', 'fc', 'post_pre_ratio', 'ratio']));
      if (foldChange === null && prePct !== null && postPct !== null && prePct > 0) {
        foldChange = Number((postPct / prePct).toFixed(2));
      }
      let deltaPp = toNumber(pickField(item, ['med_delta_pct', 'delta_pp', 'delta']));
      if (deltaPp === null && prePct !== null && postPct !== null) {
        deltaPp = Number((postPct - prePct).toFixed(2));
      }

      const deltaClr = toNumber(pickField(item, ['med_delta_clr', 'delta_clr']));
      const nPairs = toNumber(pickField(item, ['n_pairs', 'pairs']));
      const nPatientsUp = toNumber(pickField(item, ['n_patients_up']));
      const nPatientsDn = toNumber(pickField(item, ['n_patients_dn']));
      const pairedTP = toNumber(pickField(item, ['paired_t_p_clr', 'p_value', 'pval']));
      const perPatient = toStringVal(pickField(item, ['per_patient'])) || undefined;

      let direction: 'collapse' | 'expansion' | 'stable' = 'stable';
      if (foldChange !== null) {
        if (foldChange < 0.85) direction = 'collapse';
        else if (foldChange > 1.15) direction = 'expansion';
      } else if (deltaPp !== null) {
        if (deltaPp < -2) direction = 'collapse';
        else if (deltaPp > 2) direction = 'expansion';
      }

      return {
        niche,
        nPairs,
        prePct,
        postPct,
        foldChange,
        deltaPp,
        deltaClr,
        nPatientsUp,
        nPatientsDn,
        pairedTP,
        perPatient,
        direction,
        note: toStringVal(pickField(item, ['note', 'summary'])) || undefined,
        raw: item,
      };
    })
    .filter((r) => Boolean(r.niche));
}

function normalizeSpatial50um(rawList: unknown[]): SpatialColocalizationRecord[] {
  const objList = rawList.filter(
    (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object')
  );
  if (objList.length === 0) return [];

  // Detect Pre/Post sample-per-row schema (exact schema in ewing_inventory_dashboard_data.json)
  const hasTimepoint = objList.some((r) => pickField(r, ['timepoint', 'condition', 'arm']) !== undefined);
  if (hasTimepoint) {
    const byPatient = new Map<
      string,
      { pre?: Record<string, unknown>; post?: Record<string, unknown> }
    >();
    for (const row of objList) {
      const patient = toStringVal(pickField(row, ['patient_id', 'patient', 'case']));
      const tp = toStringVal(pickField(row, ['timepoint', 'condition', 'arm'])).toLowerCase();
      if (!patient) continue;
      if (!byPatient.has(patient)) byPatient.set(patient, {});
      const entry = byPatient.get(patient)!;
      if (tp.startsWith('pre')) entry.pre = row;
      else if (tp.startsWith('post') || tp.startsWith('pos')) entry.post = row;
    }

    const out: SpatialColocalizationRecord[] = [];
    for (const [patient, pair] of byPatient.entries()) {
      const prePct = pair.pre
        ? toNumber(pickField(pair.pre, ['pct_tumor_within_50um_CAF', 'caf_pct']))
        : null;
      const postPct = pair.post
        ? toNumber(pickField(pair.post, ['pct_tumor_within_50um_CAF', 'caf_pct']))
        : null;
      const myeloidPrePct = pair.pre
        ? toNumber(pickField(pair.pre, ['pct_tumor_within_50um_Myeloid']))
        : null;
      const myeloidPostPct = pair.post
        ? toNumber(pickField(pair.post, ['pct_tumor_within_50um_Myeloid']))
        : null;

      out.push({
        patient,
        compartment: 'CAF_true',
        prePct,
        postPct,
        foldChange: prePct && postPct !== null ? Number((postPct / prePct).toFixed(2)) : null,
        deltaPp: prePct !== null && postPct !== null ? Number((postPct - prePct).toFixed(2)) : null,
        myeloidPrePct,
        myeloidPostPct,
        nTumorBinsPre: pair.pre ? toNumber(pickField(pair.pre, ['n_tumor50'])) : null,
        nTumorBinsPost: pair.post ? toNumber(pickField(pair.post, ['n_tumor50'])) : null,
        mhc1NearMyeloidPre: pair.pre ? toNumber(pickField(pair.pre, ['mean_MHC1_near50_Myeloid'])) : null,
        mhc1NearMyeloidPost: pair.post ? toNumber(pickField(pair.post, ['mean_MHC1_near50_Myeloid'])) : null,
        raw: pair.post ?? pair.pre,
      });
    }
    return out;
  }

  // Fallback paired-per-row schema
  return objList
    .map((item) => {
      const patient = toStringVal(pickField(item, ['patient_id', 'patient', 'case']));
      const prePct = toNumber(pickField(item, ['pre_pct', 'pre']));
      const postPct = toNumber(pickField(item, ['post_pct', 'post']));
      return {
        patient,
        compartment: toStringVal(pickField(item, ['compartment', 'neighbor']), 'CAF_true'),
        prePct,
        postPct,
        foldChange: prePct && postPct !== null ? Number((postPct / prePct).toFixed(2)) : null,
        deltaPp: prePct !== null && postPct !== null ? Number((postPct - prePct).toFixed(2)) : null,
        myeloidPrePct: null,
        myeloidPostPct: null,
        nTumorBinsPre: null,
        nTumorBinsPost: null,
        mhc1NearMyeloidPre: null,
        mhc1NearMyeloidPost: null,
        raw: item,
      };
    })
    .filter((r) => Boolean(r.patient));
}

function normalizeSpatialMisty(rawList: unknown[]): SpatialMistyRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const signature = toStringVal(pickField(item, ['target', 'signature', 'program', 'pathway']));
      const preValue = toNumber(pickField(item, ['med_gain_jux_Pre', 'pre_gain', 'pre']));
      const postValue = toNumber(pickField(item, ['med_gain_jux_Post', 'post_gain', 'post']));
      let gainFold = toNumber(pickField(item, ['fold_change', 'gain_fold', 'fc']));
      if (gainFold === null && preValue !== null && postValue !== null && preValue > 0) {
        gainFold = Number((postValue / preValue).toFixed(2));
      }
      return {
        signature,
        view: toStringVal(pickField(item, ['view', 'spatial_view']), 'juxta_24um'),
        nPairs: toNumber(pickField(item, ['n_pairs'])),
        preValue,
        postValue,
        gainFold,
        nJuxUp: toNumber(pickField(item, ['n_jux_up'])),
        parPreValue: toNumber(pickField(item, ['med_gain_par_Pre'])),
        parPostValue: toNumber(pickField(item, ['med_gain_par_Post'])),
        betaCafPre: toNumber(pickField(item, ['med_beta_juxCAF_Pre'])),
        betaCafPost: toNumber(pickField(item, ['med_beta_juxCAF_Post'])),
        betaTamPre: toNumber(pickField(item, ['med_beta_juxTAM_Pre'])),
        betaTamPost: toNumber(pickField(item, ['med_beta_juxTAM_Post'])),
        note: toStringVal(pickField(item, ['note'])) || undefined,
        raw: item,
      };
    })
    .filter((r) => Boolean(r.signature));
}

function normalizeTCells(rawList: unknown[]): TCellPatientRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const patient = toStringVal(pickField(item, ['sample_id', 'patient', 'patient_id', 'tumor']));
      const cohort = toStringVal(pickField(item, ['cohort', 'cohort_id', 'dataset']), 'Humano');
      const nTCells = toNumber(pickField(item, ['n_T_cells', 'n_tcells', 'n_t', 'n']));

      return {
        patient,
        cohort,
        nTCells,
        CD8: toNumber(pickField(item, ['pct_CD8A_pos', 'CD8', 'cd8_pct'])),
        Cyto: toNumber(pickField(item, ['pct_dom_Cytotoxic', 'Cyto', 'cyto_pct'])),
        Tpex: toNumber(pickField(item, ['pct_dom_Tpex', 'Tpex', 'tpex_pct'])),
        Exh: toNumber(pickField(item, ['pct_dom_Exhausted', 'Exh', 'exh_pct'])),
        Treg: toNumber(pickField(item, ['pct_dom_Treg', 'Treg', 'treg_pct'])),
        foxp3Treg: toNumber(pickField(item, ['pct_FOXP3_Treg'])),
        PD1_pos: toNumber(pickField(item, ['pct_PDCD1_pos', 'PD1+', 'PD1_pos', 'pd1_pct'])),
        tumorMhc1: toNumber(pickField(item, ['tumor_med_MHC1_FFPE'])),
        tumorSlfn11: toNumber(pickField(item, ['tumor_mean_SLFN11'])),
        raw: item,
      };
    })
    .filter((r) => Boolean(r.patient));
}

function normalizeLR(rawList: unknown[]): LRReproducibleRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const rawAxis = toStringVal(pickField(item, ['axis', 'lr_pair', 'pair', 'interaction']));
      let ligand = toStringVal(pickField(item, ['ligand', 'ligand_complex']));
      let receptor = toStringVal(pickField(item, ['receptor', 'receptor_complex']));

      if (rawAxis && (!ligand || !receptor)) {
        const parts = rawAxis.split(/\s*(?:->|→|_to_|\^|::|:|_)\s*/);
        if (parts.length >= 2) {
          ligand = ligand || parts[0];
          receptor = receptor || parts.slice(1).join('_');
        }
      }

      const axis = ligand && receptor ? `${ligand} -> ${receptor}` : rawAxis;
      const cohortsCount = toNumber(pickField(item, ['n_cohorts', 'cohorts_count', 'support']));
      const cohortsTotal = toNumber(pickField(item, ['total_cohorts', 'cohorts_total'])) ?? 5;
      const pathway = toStringVal(pickField(item, ['pathway', 'category', 'module'])) || undefined;
      const sourceClass = toStringVal(pickField(item, ['sender', 'source', 'source_class'])) || undefined;
      const targetClass = toStringVal(pickField(item, ['receiver', 'target', 'target_class'])) || undefined;
      const score = toNumber(pickField(item, ['mean_prob', 'score', 'mean_score', 'lr_score']));
      const cohortsList = toStringVal(pickField(item, ['cohorts', 'cohorts_list'])) || undefined;

      return {
        axis,
        ligand: ligand || axis,
        receptor: receptor || '',
        pathway,
        cohortsCount,
        cohortsTotal,
        sourceClass,
        targetClass,
        score,
        cohortsList,
        raw: item,
      };
    })
    .filter((r) => Boolean(r.axis));
}

function normalizeBioTip(rawList: unknown[]): BioTipAnchorRecord[] {
  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const gene = toStringVal(pickField(item, ['gene', 'symbol', 'anchor', 'cts_gene']));
      const rank = toNumber(pickField(item, ['rank', 'order'])) ?? idx + 1;
      const occurrences = toNumber(
        pickField(item, ['occurrences', 'recurrence', 'n_runs', 'count', 'freq'])
      );
      const nCohorts = toNumber(pickField(item, ['n_cohorts', 'cohorts_count']));
      const cohortsList = toStringVal(pickField(item, ['cohorts', 'cohorts_list'])) || undefined;

      return {
        rank,
        gene,
        occurrences,
        nCohorts,
        cohortsList,
        raw: item,
      };
    })
    .filter((r) => Boolean(r.gene));
}

export function hydrateFromDashboardJson(
  parsed: Record<string, unknown>,
  current: AtlasDataset,
  sourceFileName: string
): { dataset: AtlasDataset; summary: ImportSummary } {
  const next: AtlasDataset = {
    ...current,
    kpis: { ...current.kpis },
    loadedSections: { ...current.loadedSections },
    importedFiles: Array.from(new Set([...current.importedFiles, sourceFileName])),
  };

  const summary: ImportSummary = {
    filesProcessed: [sourceFileName],
    sectionsUpdated: [],
    recordCounts: {},
    warnings: [],
  };

  const markSection = (key: DatasetKey, count: number) => {
    if (count > 0) {
      next.loadedSections[key] = true;
      summary.sectionsUpdated.push(key);
      summary.recordCounts[key] = count;
    }
  };

  const metaObj = (parsed.meta ?? parsed.kpis ?? parsed.summary) as
    | Record<string, unknown>
    | undefined;
  if (metaObj && typeof metaObj === 'object') {
    const hg = toNumber(pickField(metaObj, ['total_cohorts', 'human_groups', 'n_groups']));
    const ic = toNumber(pickField(metaObj, ['total_independent_cohorts', 'independent_cohorts']));
    const cb = toNumber(pickField(metaObj, ['total_cells_bins_unique', 'total_cells_bins']));
    const et = toNumber(pickField(metaObj, ['total_tumors_surface', 'evaluated_tumors']));
    const w2 = toNumber(pickField(metaObj, ['wave2_artifacts', 'n_artifacts']));
    const upd = toStringVal(pickField(metaObj, ['updated']));
    if (hg !== null) next.kpis.humanGroups = hg;
    if (ic !== null) next.kpis.independentCohorts = ic;
    if (cb !== null) next.kpis.totalCellsBins = cb;
    if (et !== null) next.kpis.evaluatedTumorsSurface = et;
    if (w2 !== null) next.kpis.wave2Artifacts = w2;
    if (upd) next.kpis.updated = upd;
  }

  const cohortsRaw = pickField(parsed, ['cohorts', 'cohorts_master']);
  if (Array.isArray(cohortsRaw)) {
    const n = normalizeCohorts(cohortsRaw);
    if (n.length) {
      next.cohorts = n;
      markSection('cohorts', n.length);
    }
  }

  const twRaw = pickField(parsed, ['therapeutic_window', 'surface_targets']);
  if (Array.isArray(twRaw)) {
    const n = normalizeTherapeuticWindow(twRaw);
    if (n.length) {
      next.therapeutic_window = n;
      markSection('therapeutic_window', n.length);
    }
  }

  const scRaw = pickField(parsed, ['surface_coverage', 'coverage_single_bivalent']);
  if (Array.isArray(scRaw)) {
    const n = normalizeSurfaceCoverage(scRaw);
    if (n.length) {
      next.surface_coverage = n;
      markSection('surface_coverage', n.length);
    }
  }

  const progRaw = pickField(parsed, ['progeny_by_cohort', 'progeny']);
  if (progRaw) {
    const n = normalizeProgeny(progRaw);
    if (n.length) {
      next.progeny_by_cohort = n;
      markSection('progeny_by_cohort', n.length);
    }
  }

  const nichesRaw = pickField(parsed, ['spatial_niches', 'niches']);
  if (Array.isArray(nichesRaw)) {
    const n = normalizeSpatialNiches(nichesRaw);
    if (n.length) {
      next.spatial_niches = n;
      markSection('spatial_niches', n.length);
    }
  }

  const colocRaw = pickField(parsed, ['spatial_50um', 'spatial_colocalization']);
  if (Array.isArray(colocRaw)) {
    const n = normalizeSpatial50um(colocRaw);
    if (n.length) {
      next.spatial_50um = n;
      markSection('spatial_50um', n.length);
    }
  }

  const mistyRaw = pickField(parsed, ['spatial_misty', 'misty']);
  if (Array.isArray(mistyRaw)) {
    const n = normalizeSpatialMisty(mistyRaw);
    if (n.length) {
      next.spatial_misty = n;
      markSection('spatial_misty', n.length);
    }
  }

  const tcellsRaw = pickField(parsed, ['tcells', 'tcell_states']);
  if (Array.isArray(tcellsRaw)) {
    const n = normalizeTCells(tcellsRaw);
    if (n.length) {
      next.tcells = n;
      markSection('tcells', n.length);
    }
  }

  const lrRaw = pickField(parsed, ['lr_top', 'lr_reproducible_axes']);
  if (Array.isArray(lrRaw)) {
    const n = normalizeLR(lrRaw);
    if (n.length) {
      next.lr_top = n;
      markSection('lr_top', n.length);
    }
  }

  const biotipRaw = pickField(parsed, ['biotip_anchors', 'biotip']);
  if (Array.isArray(biotipRaw)) {
    const n = normalizeBioTip(biotipRaw);
    if (n.length) {
      next.biotip_anchors = n;
      markSection('biotip_anchors', n.length);
    }
  }

  const loadedCount = Object.values(next.loadedSections).filter(Boolean).length;
  next.sourceLabel = `ewing_inventory_dashboard_data.json (${loadedCount}/10 tabelas reais)`;
  next.lastUpdated = next.kpis.updated ?? new Date().toLocaleDateString('pt-BR');

  return { dataset: next, summary };
}

function detectCsvSection(filename: string, headers: string[]): DatasetKey | null {
  const f = filename.toLowerCase();
  if (f.includes('01_') || f.includes('cohort')) return 'cohorts';
  if (f.includes('02_') || f.includes('therapeutic_window') || f.includes('window')) return 'therapeutic_window';
  if (f.includes('03_') || f.includes('coverage') || f.includes('bivalent')) return 'surface_coverage';
  if (f.includes('04_') || f.includes('progeny')) return 'progeny_by_cohort';
  if (f.includes('05_') || f.includes('niche')) return 'spatial_niches';
  if (f.includes('06_') || f.includes('50um') || f.includes('coloc')) return 'spatial_50um';
  if (f.includes('07_') || f.includes('misty')) return 'spatial_misty';
  if (f.includes('08_') || f.includes('tcell')) return 'tcells';
  if (f.includes('09_') || f.includes('biotip') || f.includes('cts')) return 'biotip_anchors';
  if (f.includes('10_') || f.includes('lr_') || f.includes('reproducible_axes')) return 'lr_top';

  const h = headers.map((s) => s.toLowerCase()).join('|');
  if (h.includes('modality') || h.includes('wave2')) return 'cohorts';
  if (h.includes('maxoff') || h.includes('ratio_tumor_maxoff')) return 'therapeutic_window';
  if (h.includes('target_combo') || h.includes('med_gt0')) return 'surface_coverage';
  if (h.includes('pathway') && h.includes('ewing_sarcoma_high')) return 'progeny_by_cohort';
  if (h.includes('niche_label') || h.includes('med_delta_clr')) return 'spatial_niches';
  if (h.includes('pct_tumor_within_50um_caf')) return 'spatial_50um';
  if (h.includes('med_gain_jux_pre')) return 'spatial_misty';
  if (h.includes('pct_cd8a_pos') || h.includes('pct_dom_tpex')) return 'tcells';
  if (h.includes('mean_prob') && h.includes('sender')) return 'lr_top';
  if (h.includes('occurrences') && h.includes('n_cohorts')) return 'biotip_anchors';
  return null;
}

export async function parseImportedFiles(
  files: File[],
  current: AtlasDataset
): Promise<{ dataset: AtlasDataset; summary: ImportSummary }> {
  let next: AtlasDataset = {
    ...current,
    kpis: { ...current.kpis },
    loadedSections: { ...current.loadedSections },
    importedFiles: [...current.importedFiles],
  };

  const summary: ImportSummary = {
    filesProcessed: [],
    sectionsUpdated: [],
    recordCounts: {},
    warnings: [],
  };

  const markSection = (key: DatasetKey, count: number) => {
    if (count > 0) {
      next.loadedSections[key] = true;
      if (!summary.sectionsUpdated.includes(key)) summary.sectionsUpdated.push(key);
      summary.recordCounts[key] = count;
    }
  };

  for (const file of files) {
    const text = await file.text();
    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith('.json')) {
      try {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        const hydrated = hydrateFromDashboardJson(parsed, next, file.name);
        next = hydrated.dataset;
        summary.filesProcessed.push(...hydrated.summary.filesProcessed);
        hydrated.summary.sectionsUpdated.forEach((s) => {
          if (!summary.sectionsUpdated.includes(s)) summary.sectionsUpdated.push(s);
        });
        Object.assign(summary.recordCounts, hydrated.summary.recordCounts);
      } catch {
        summary.warnings.push(`Não foi possível ler o JSON "${file.name}".`);
      }
    } else if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv')) {
      const rows = parseCsvText(text);
      if (rows.length === 0) {
        summary.warnings.push(`O arquivo "${file.name}" não contém linhas válidas.`);
        continue;
      }
      const section = detectCsvSection(file.name, Object.keys(rows[0]));
      if (!section) {
        summary.warnings.push(`Tabela não reconhecida automaticamente em "${file.name}".`);
        continue;
      }
      summary.filesProcessed.push(file.name);
      switch (section) {
        case 'cohorts': {
          const n = normalizeCohorts(rows);
          if (n.length) { next.cohorts = n; markSection('cohorts', n.length); }
          break;
        }
        case 'therapeutic_window': {
          const n = normalizeTherapeuticWindow(rows);
          if (n.length) { next.therapeutic_window = n; markSection('therapeutic_window', n.length); }
          break;
        }
        case 'surface_coverage': {
          const n = normalizeSurfaceCoverage(rows);
          if (n.length) { next.surface_coverage = n; markSection('surface_coverage', n.length); }
          break;
        }
        case 'progeny_by_cohort': {
          const n = normalizeProgeny(rows);
          if (n.length) { next.progeny_by_cohort = n; markSection('progeny_by_cohort', n.length); }
          break;
        }
        case 'spatial_niches': {
          const n = normalizeSpatialNiches(rows);
          if (n.length) { next.spatial_niches = n; markSection('spatial_niches', n.length); }
          break;
        }
        case 'spatial_50um': {
          const n = normalizeSpatial50um(rows);
          if (n.length) { next.spatial_50um = n; markSection('spatial_50um', n.length); }
          break;
        }
        case 'spatial_misty': {
          const n = normalizeSpatialMisty(rows);
          if (n.length) { next.spatial_misty = n; markSection('spatial_misty', n.length); }
          break;
        }
        case 'tcells': {
          const n = normalizeTCells(rows);
          if (n.length) { next.tcells = n; markSection('tcells', n.length); }
          break;
        }
        case 'lr_top': {
          const n = normalizeLR(rows);
          if (n.length) { next.lr_top = n; markSection('lr_top', n.length); }
          break;
        }
        case 'biotip_anchors': {
          const n = normalizeBioTip(rows);
          if (n.length) { next.biotip_anchors = n; markSection('biotip_anchors', n.length); }
          break;
        }
      }
    } else {
      summary.warnings.push(`Formato não suportado para "${file.name}".`);
    }
  }

  if (summary.filesProcessed.length > 0) {
    next.importedFiles = Array.from(new Set([...next.importedFiles, ...summary.filesProcessed]));
    const loadedCount = Object.values(next.loadedSections).filter(Boolean).length;
    next.sourceLabel = `Dados reais carregados (${loadedCount}/10 tabelas)`;
    next.lastUpdated = new Date().toLocaleDateString('pt-BR');
  }

  return { dataset: next, summary };
}
