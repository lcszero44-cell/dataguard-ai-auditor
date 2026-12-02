/**
 * Motor Determinístico de Auditoria Financeira & Data Quality (DQ) + Auto-Saneamento
 */

export const RULE_META = {
  DUPLICATE_RECORD: {
    code: 'DUPLICATE_RECORD',
    label: 'Registro Duplicado',
    shortLabel: 'Duplicidade',
    severity: 'critical',
    dimension: 'uniqueness',
  },
  CALC_DIVERGENCE: {
    code: 'CALC_DIVERGENCE',
    label: 'Divergência de Cálculo',
    shortLabel: 'Cálculo',
    severity: 'critical',
    dimension: 'accuracy',
  },
  NEGATIVE_VALUE: {
    code: 'NEGATIVE_VALUE',
    label: 'Valor Negativo Indevido',
    shortLabel: 'Valor Negativo',
    severity: 'critical',
    dimension: 'accuracy',
  },
  INVALID_DATE: {
    code: 'INVALID_DATE',
    label: 'Data Inválida / Invertida',
    shortLabel: 'Data Inválida',
    severity: 'critical',
    dimension: 'validity',
  },
  MISSING_FIELD: {
    code: 'MISSING_FIELD',
    label: 'Campo Obrigatório Nulo',
    shortLabel: 'Campo Nulo',
    severity: 'critical',
    dimension: 'completeness',
  },
  INVALID_DOCUMENT: {
    code: 'INVALID_DOCUMENT',
    label: 'CNPJ/CPF Inválido ou Sem Máscara',
    shortLabel: 'CNPJ/Doc',
    severity: 'warning',
    dimension: 'validity',
  },
  FORMAT_HYGIENE: {
    code: 'FORMAT_HYGIENE',
    label: 'Padronização de Texto',
    shortLabel: 'Padronização',
    severity: 'warning',
    dimension: 'validity',
  },
};

const CATEGORY_TO_COST_CENTER = {
  'cloud & infra': 'TI - Infraestrutura',
  seguranca: 'TI - Segurança',
  segurança: 'TI - Segurança',
  consultoria: 'Dados & BI',
  marketing: 'Growth & Marketing',
  logistica: 'Supply Chain',
  logística: 'Supply Chain',
  juridico: 'Compliance & Legal',
  jurídico: 'Compliance & Legal',
  'licencas saas': 'TI - Sistemas',
  'licenças saas': 'TI - Sistemas',
  facilities: 'Administrativo',
  'rh & treinamento': 'Pessoas & Cultura',
  'servicos financeiros': 'Financeiro',
  'serviços financeiros': 'Financeiro',
  telecomunicacoes: 'TI - Infraestrutura',
  telecomunicações: 'TI - Infraestrutura',
  'auditoria & contabilidade': 'Controladoria',
  seguros: 'Financeiro',
  suprimentos: 'Administrativo',
};

export function formatBRL(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value));
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function parseStrictDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return { valid: false, reason: 'Data ausente' };
  }
  const s = dateStr.trim();
  let year, month, day;

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const brMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (brMatch) {
    day = Number(brMatch[1]);
    month = Number(brMatch[2]);
    year = Number(brMatch[3]);
  } else {
    return { valid: false, reason: `Formato de data não reconhecido ("${s}")` };
  }

  if (month < 1 || month > 12) {
    return {
      valid: false,
      reason: `Mês ${month} inexistente em "${s}"`,
      parts: { year, month, day },
    };
  }

  const maxDayInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > maxDayInMonth) {
    return {
      valid: false,
      reason: `Dia ${day}/${String(month).padStart(2, '0')} inexistente no calendário ("${s}")`,
      parts: { year, month, day, maxDayInMonth },
    };
  }

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { valid: true, iso, dateObj, needsIsoFormat: Boolean(brMatch) };
}

export function formatCNPJ(digits) {
  const clean = String(digits || '').replace(/\D/g, '');
  if (clean.length === 14) {
    return `${clean.slice(0, 2)}.${clean.slice(2, 5)}.${clean.slice(5, 8)}/${clean.slice(8, 12)}-${clean.slice(12, 14)}`;
  }
  if (clean.length === 11) {
    return `${clean.slice(0, 3)}.${clean.slice(3, 6)}.${clean.slice(6, 9)}-${clean.slice(9, 11)}`;
  }
  return digits;
}

function cleanCompanyName(name) {
  const lowercaseWords = new Set(['de', 'da', 'do', 'das', 'dos', 'e', '&', 'em']);
  const upperSuffixes = new Set(['ltda', 's.a.', 's/a', 'sa', 'me', 'epp', 's.s.', 'ti', 'ai', 'bi', 'erp']);

  return String(name)
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (lower === 'ltda' || lower === 'ltda.') return 'Ltda';
      if (lower === 's.a.' || lower === 's.a' || lower === 'sa') return 'S.A.';
      if (lower === 's.s.' || lower === 's.s') return 'S.S.';
      if (upperSuffixes.has(lower)) return word.toUpperCase();
      if (idx > 0 && lowercaseWords.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function hasDirtyWhitespaceOrCase(str) {
  if (!str) return false;
  if (str !== str.trim()) return true;
  if (/\s{2,}/.test(str)) return true;
  if (str === str.toLowerCase() && /[a-z]/.test(str)) return true;
  return false;
}

export function auditDataset(records) {
  const seenKeys = new Map();
  const auditedRows = [];

  let criticalErrorsCount = 0;
  let warningErrorsCount = 0;
  let financialRiskBRL = 0;
  let totalPortfolioBRL = 0;

  let completenessChecks = 0;
  let completenessPassed = 0;
  let uniquenessPassed = 0;
  let validityChecks = 0;
  let validityPassed = 0;
  let accuracyChecks = 0;
  let accuracyPassed = 0;

  const ruleSummary = {};
  Object.keys(RULE_META).forEach((code) => {
    ruleSummary[code] = { ...RULE_META[code], count: 0, financialImpact: 0 };
  });

  records.forEach((rec, idx) => {
    const issues = [];
    const amount = typeof rec.valor_total === 'number' ? rec.valor_total : 0;
    if (amount > 0) totalPortfolioBRL += amount;

    // 1. Duplicidade (Uniqueness)
    const nfKey = String(rec.nota_fiscal || '').trim().toUpperCase();
    const isDuplicate = nfKey && seenKeys.has(nfKey);
    if (isDuplicate) {
      const firstRowNum = seenKeys.get(nfKey);
      const impact = Math.abs(amount);
      issues.push({
        code: 'DUPLICATE_RECORD',
        severity: 'critical',
        field: 'nota_fiscal',
        title: 'Nota Fiscal duplicada',
        detail: `${nfKey} já lançada na linha #${firstRowNum}. Risco direto de pagamento em duplicidade (${formatBRL(impact)}).`,
        financialImpact: impact,
      });
      financialRiskBRL += impact;
      ruleSummary.DUPLICATE_RECORD.count += 1;
      ruleSummary.DUPLICATE_RECORD.financialImpact += impact;
    } else {
      if (nfKey) seenKeys.set(nfKey, idx + 1);
      uniquenessPassed += 1;
    }

    // 2. Campos obrigatórios nulos (Completeness)
    const requiredFields = [
      { key: 'nota_fiscal', label: 'Nota Fiscal' },
      { key: 'fornecedor', label: 'Fornecedor' },
      { key: 'cnpj', label: 'CNPJ' },
      { key: 'centro_custo', label: 'Centro de Custo' },
      { key: 'data_emissao', label: 'Data de Emissão' },
      { key: 'valor_total', label: 'Valor Total' },
    ];

    requiredFields.forEach(({ key, label }) => {
      completenessChecks += 1;
      const val = rec[key];
      const isEmpty =
        val === null ||
        val === undefined ||
        (typeof val === 'string' && val.trim() === '');

      if (isEmpty) {
        issues.push({
          code: 'MISSING_FIELD',
          severity: 'critical',
          field: key,
          title: `Campo nulo: ${label}`,
          detail: `O campo obrigatório "${label}" está vazio e impede a contabilização fiscal automática.`,
          financialImpact: 0,
        });
        ruleSummary.MISSING_FIELD.count += 1;
      } else {
        completenessPassed += 1;
      }
    });

    // 3. Acurácia Financeira (Valor negativo & divergência de cálculo)
    accuracyChecks += 1;
    let accuracyRowOk = true;

    if (typeof rec.valor_total === 'number' && rec.valor_total < 0) {
      const expectedPositive =
        rec.quantidade !== null && rec.valor_unitario !== null
          ? round2(rec.quantidade * rec.valor_unitario - (rec.desconto || 0) + (rec.impostos || 0))
          : Math.abs(rec.valor_total);
      const impact = Math.abs(expectedPositive - rec.valor_total);
      issues.push({
        code: 'NEGATIVE_VALUE',
        severity: 'critical',
        field: 'valor_total',
        title: 'Valor total negativo',
        detail: `Registrado ${formatBRL(rec.valor_total)}; esperado ${formatBRL(expectedPositive)} (inversão de sinal contábil).`,
        financialImpact: impact,
        expectedValue: expectedPositive,
      });
      financialRiskBRL += impact;
      ruleSummary.NEGATIVE_VALUE.count += 1;
      ruleSummary.NEGATIVE_VALUE.financialImpact += impact;
      accuracyRowOk = false;
    } else if (
      typeof rec.quantidade === 'number' &&
      typeof rec.valor_unitario === 'number' &&
      typeof rec.valor_total === 'number'
    ) {
      const expected = round2(
        rec.quantidade * rec.valor_unitario - (rec.desconto || 0) + (rec.impostos || 0)
      );
      const diff = round2(rec.valor_total - expected);
      if (Math.abs(diff) > 0.05) {
        const absDiff = Math.abs(diff);
        const direction = diff > 0 ? 'a maior (sobrepreço)' : 'a menor';
        issues.push({
          code: 'CALC_DIVERGENCE',
          severity: 'critical',
          field: 'valor_total',
          title: 'Divergência de cálculo fiscal',
          detail: `Esperado ${formatBRL(expected)} (${rec.quantidade} × ${formatBRL(rec.valor_unitario)} - desc. + imp.), mas consta ${formatBRL(rec.valor_total)} (Δ ${diff > 0 ? '+' : ''}${formatBRL(diff)} ${direction}).`,
          financialImpact: absDiff,
          expectedValue: expected,
        });
        financialRiskBRL += absDiff;
        ruleSummary.CALC_DIVERGENCE.count += 1;
        ruleSummary.CALC_DIVERGENCE.financialImpact += absDiff;
        accuracyRowOk = false;
      }
    }

    if (accuracyRowOk) accuracyPassed += 1;

    // 4. Validade de Datas
    validityChecks += 1;
    let dateValid = true;
    const emissaoParsed = parseStrictDate(rec.data_emissao);
    if (rec.data_emissao && !emissaoParsed.valid) {
      issues.push({
        code: 'INVALID_DATE',
        severity: 'critical',
        field: 'data_emissao',
        title: 'Data de emissão inválida',
        detail: `${emissaoParsed.reason}.`,
        financialImpact: 0,
      });
      ruleSummary.INVALID_DATE.count += 1;
      dateValid = false;
    }

    if (rec.data_vencimento) {
      const vencParsed = parseStrictDate(rec.data_vencimento);
      if (!vencParsed.valid) {
        issues.push({
          code: 'INVALID_DATE',
          severity: 'critical',
          field: 'data_vencimento',
          title: 'Data de vencimento inválida',
          detail: `${vencParsed.reason}.`,
          financialImpact: 0,
        });
        ruleSummary.INVALID_DATE.count += 1;
        dateValid = false;
      } else if (emissaoParsed.valid && vencParsed.dateObj < emissaoParsed.dateObj) {
        issues.push({
          code: 'INVALID_DATE',
          severity: 'critical',
          field: 'data_vencimento',
          title: 'Vencimento anterior à emissão',
          detail: `Vencimento (${vencParsed.iso}) ocorre antes da emissão (${emissaoParsed.iso}).`,
          financialImpact: 0,
        });
        ruleSummary.INVALID_DATE.count += 1;
        dateValid = false;
      }
    }
    if (dateValid) validityPassed += 1;

    // 5. Validade de CNPJ/CPF
    validityChecks += 1;
    let docValid = true;
    if (rec.cnpj && rec.cnpj.trim() !== '' && rec.cnpj !== 'PENDENTE_AUDITORIA') {
      const digits = rec.cnpj.replace(/\D/g, '');
      if (digits.length !== 14 && digits.length !== 11) {
        issues.push({
          code: 'INVALID_DOCUMENT',
          severity: 'critical',
          field: 'cnpj',
          title: 'CNPJ/CPF com dígitos inválidos',
          detail: `"${rec.cnpj}" possui ${digits.length} dígitos (esperado 14 para CNPJ ou 11 para CPF).`,
          financialImpact: 0,
        });
        ruleSummary.INVALID_DOCUMENT.count += 1;
        docValid = false;
      } else if (digits.length === 14 && !/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(rec.cnpj.trim())) {
        issues.push({
          code: 'INVALID_DOCUMENT',
          severity: 'warning',
          field: 'cnpj',
          title: 'CNPJ sem máscara padrão',
          detail: `"${rec.cnpj}" não segue o padrão XX.XXX.XXX/XXXX-XX.`,
          financialImpact: 0,
        });
        ruleSummary.INVALID_DOCUMENT.count += 1;
        docValid = false;
      }
    } else if (rec.cnpj === 'PENDENTE_AUDITORIA') {
      // Governance marker after remediation: still flagged as warning for compliance review, not critical
      issues.push({
        code: 'INVALID_DOCUMENT',
        severity: 'warning',
        field: 'cnpj',
        title: 'CNPJ marcado para revisão fiscal',
        detail: 'Registro saneado, porém exige envio do cartão CNPJ pelo fornecedor antes do pagamento.',
        financialImpact: 0,
      });
      ruleSummary.INVALID_DOCUMENT.count += 1;
    }
    if (docValid) validityPassed += 1;

    // 6. Higiene / Formatação de Texto
    if (rec.fornecedor && hasDirtyWhitespaceOrCase(rec.fornecedor)) {
      issues.push({
        code: 'FORMAT_HYGIENE',
        severity: 'warning',
        field: 'fornecedor',
        title: 'Razão social não padronizada',
        detail: `Espaços excedentes ou capitalização irregular em "${rec.fornecedor}".`,
        financialImpact: 0,
      });
      ruleSummary.FORMAT_HYGIENE.count += 1;
    }

    const rowCritical = issues.filter((i) => i.severity === 'critical').length;
    const rowWarning = issues.filter((i) => i.severity === 'warning').length;
    criticalErrorsCount += rowCritical;
    warningErrorsCount += rowWarning;

    auditedRows.push({
      ...rec,
      _issues: issues,
      _hasCritical: rowCritical > 0,
      _hasWarning: rowWarning > 0 && rowCritical === 0,
      _isClean: issues.length === 0,
      _rowFinancialRisk: round2(issues.reduce((acc, i) => acc + (i.financialImpact || 0), 0)),
    });
  });

  const totalRecords = records.length;
  const errorRecords = auditedRows.filter((r) => r._hasCritical || r._hasWarning).length;
  const criticalRecords = auditedRows.filter((r) => r._hasCritical).length;
  const validRecords = totalRecords - errorRecords;

  const completeness = completenessChecks ? (completenessPassed / completenessChecks) * 100 : 100;
  const uniqueness = totalRecords ? (uniquenessPassed / totalRecords) * 100 : 100;
  const validity = validityChecks ? (validityPassed / validityChecks) * 100 : 100;
  const accuracy = accuracyChecks ? (accuracyPassed / accuracyChecks) * 100 : 100;

  // Weighted Data Quality Score (0-100)
  const rawScore =
    totalRecords === 0
      ? 0
      : completeness * 0.25 + uniqueness * 0.25 + validity * 0.2 + accuracy * 0.3;

  // Penalize slightly for critical issue density so dirty data reflects true executive risk
  const issueDensityPenalty = totalRecords
    ? Math.min(28, (criticalErrorsCount / totalRecords) * 26)
    : 0;

  const qualityScore = Math.max(0, Math.min(100, Math.round(rawScore - issueDensityPenalty)));

  return {
    rows: auditedRows,
    summary: {
      totalRecords,
      validRecords,
      errorRecords,
      criticalRecords,
      criticalErrorsCount,
      warningErrorsCount,
      totalIssuesCount: criticalErrorsCount + warningErrorsCount,
      financialRiskBRL: round2(financialRiskBRL),
      totalPortfolioBRL: round2(totalPortfolioBRL),
      qualityScore,
      dimensions: {
        completeness: Math.round(completeness),
        uniqueness: Math.round(uniqueness),
        validity: Math.round(validity),
        accuracy: Math.round(accuracy),
      },
      ruleBreakdown: Object.values(ruleSummary).filter((r) => r.count > 0),
    },
  };
}

/**
 * Executa o saneamento automático determinístico de toda a base com trilha de auditoria (changelog)
 */
export function remediateDataset(records) {
  const beforeAudit = auditDataset(records);

  // Build CNPJ -> Supplier lookup table from valid rows to infer missing supplier names
  const cnpjToSupplier = new Map();
  records.forEach((r) => {
    const digits = String(r.cnpj || '').replace(/\D/g, '');
    if (digits.length === 14 && r.fornecedor && r.fornecedor.trim()) {
      cnpjToSupplier.set(digits, cleanCompanyName(r.fornecedor));
    }
  });

  const seenNF = new Set();
  const cleanRecords = [];
  const removedDuplicates = [];
  const changeLog = [];

  records.forEach((orig) => {
    const nfKey = String(orig.nota_fiscal || '').trim().toUpperCase();

    // 1. Remove duplicates
    if (nfKey && seenNF.has(nfKey)) {
      removedDuplicates.push(orig);
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: orig.nota_fiscal,
        type: 'REMOVAL',
        rule: 'DUPLICATE_RECORD',
        field: 'nota_fiscal',
        before: `Duplicata (${formatBRL(orig.valor_total)})`,
        after: 'Registro removido',
        impactBRL: Math.abs(orig.valor_total || 0),
        reason: `Eliminada duplicidade de ${nfKey}, evitando pagamento em dobro.`,
      });
      return;
    }
    if (nfKey) seenNF.add(nfKey);

    const fixed = { ...orig, _fixesApplied: [] };

    // 2. Fix missing / dirty supplier name
    const digits = String(fixed.cnpj || '').replace(/\D/g, '');
    if (!fixed.fornecedor || !fixed.fornecedor.trim()) {
      const inferred = digits.length === 14 ? cnpjToSupplier.get(digits) : null;
      const newVal = inferred || 'Fornecedor Não Identificado (Revisar)';
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'IMPUTE',
        rule: 'MISSING_FIELD',
        field: 'fornecedor',
        before: '(vazio)',
        after: newVal,
        impactBRL: 0,
        reason: inferred
          ? `Fornecedor recuperado automaticamente via cruzamento de CNPJ (${formatCNPJ(digits)}).`
          : 'Preenchido com marcador de governança para conferência cadastral.',
      });
      fixed.fornecedor = newVal;
      fixed._fixesApplied.push('Fornecedor recuperado');
    } else if (hasDirtyWhitespaceOrCase(fixed.fornecedor)) {
      const standardized = cleanCompanyName(fixed.fornecedor);
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'NORMALIZE',
        rule: 'FORMAT_HYGIENE',
        field: 'fornecedor',
        before: fixed.fornecedor,
        after: standardized,
        impactBRL: 0,
        reason: 'Removidos espaços extras e aplicada capitalização corporativa padrão.',
      });
      fixed.fornecedor = standardized;
      fixed._fixesApplied.push('Nome padronizado');
    }

    // 3. Fix CNPJ formatting or mark invalid/missing CNPJ
    if (!fixed.cnpj || !fixed.cnpj.trim()) {
      fixed.cnpj = 'PENDENTE_AUDITORIA';
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'GOVERNANCE',
        rule: 'MISSING_FIELD',
        field: 'cnpj',
        before: '(vazio)',
        after: 'PENDENTE_AUDITORIA',
        impactBRL: 0,
        reason: 'CNPJ ausente sinalizado com trava de compliance antes da liquidação.',
      });
      fixed._fixesApplied.push('Trava de CNPJ');
    } else {
      const cnpjDigits = fixed.cnpj.replace(/\D/g, '');
      if (cnpjDigits.length === 14) {
        const formatted = formatCNPJ(cnpjDigits);
        if (formatted !== fixed.cnpj.trim()) {
          changeLog.push({
            id: `LOG-${changeLog.length + 1}`,
            nota_fiscal: fixed.nota_fiscal,
            type: 'NORMALIZE',
            rule: 'INVALID_DOCUMENT',
            field: 'cnpj',
            before: fixed.cnpj,
            after: formatted,
            impactBRL: 0,
            reason: 'Aplicada máscara fiscal oficial XX.XXX.XXX/XXXX-XX.',
          });
          fixed.cnpj = formatted;
          fixed._fixesApplied.push('CNPJ formatado');
        }
      } else if (cnpjDigits.length !== 11) {
        changeLog.push({
          id: `LOG-${changeLog.length + 1}`,
          nota_fiscal: fixed.nota_fiscal,
          type: 'GOVERNANCE',
          rule: 'INVALID_DOCUMENT',
          field: 'cnpj',
          before: fixed.cnpj,
          after: 'PENDENTE_AUDITORIA',
          impactBRL: 0,
          reason: `CNPJ truncado (${cnpjDigits.length} dígitos) bloqueado com trava de governança.`,
        });
        fixed.cnpj = 'PENDENTE_AUDITORIA';
        fixed._fixesApplied.push('CNPJ bloqueado p/ revisão');
      }
    }

    // 4. Fill missing Cost Center using category mapping
    if (!fixed.centro_custo || !fixed.centro_custo.trim()) {
      const catKey = String(fixed.categoria || '').trim().toLowerCase();
      const mappedCC = CATEGORY_TO_COST_CENTER[catKey] || 'Controladoria - Rateio Geral';
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'IMPUTE',
        rule: 'MISSING_FIELD',
        field: 'centro_custo',
        before: '(vazio)',
        after: mappedCC,
        impactBRL: 0,
        reason: `Centro de custo atribuído automaticamente via matriz contábil da categoria "${fixed.categoria}".`,
      });
      fixed.centro_custo = mappedCC;
      fixed._fixesApplied.push('Centro de custo mapeado');
    }

    // 5. Fix invalid dates & inverted due dates
    const emissaoCheck = parseStrictDate(fixed.data_emissao);
    if (!emissaoCheck.valid) {
      let repairedIso = '2026-10-30';
      if (emissaoCheck.parts) {
        const safeMonth = Math.max(1, Math.min(12, emissaoCheck.parts.month));
        const maxDay = new Date(emissaoCheck.parts.year, safeMonth, 0).getDate();
        const safeDay = Math.max(1, Math.min(maxDay, emissaoCheck.parts.day));
        repairedIso = `${emissaoCheck.parts.year}-${String(safeMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
      }
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'FIX_DATE',
        rule: 'INVALID_DATE',
        field: 'data_emissao',
        before: fixed.data_emissao || '(vazio)',
        after: repairedIso,
        impactBRL: 0,
        reason: `Data inválida ajustada para data útil válida mais próxima no padrão ISO (${repairedIso}).`,
      });
      fixed.data_emissao = repairedIso;
      fixed._fixesApplied.push('Data de emissão corrigida');
    } else if (emissaoCheck.needsIsoFormat) {
      fixed.data_emissao = emissaoCheck.iso;
    }

    const validEmissao = parseStrictDate(fixed.data_emissao);
    const vencCheck = parseStrictDate(fixed.data_vencimento);
    if (!vencCheck.valid || (validEmissao.valid && vencCheck.dateObj < validEmissao.dateObj)) {
      const baseDate = validEmissao.valid ? new Date(validEmissao.dateObj) : new Date(Date.UTC(2026, 9, 30));
      baseDate.setUTCDate(baseDate.getUTCDate() + 30);
      const repairedVenc = baseDate.toISOString().slice(0, 10);
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'FIX_DATE',
        rule: 'INVALID_DATE',
        field: 'data_vencimento',
        before: fixed.data_vencimento || '(vazio)',
        after: repairedVenc,
        impactBRL: 0,
        reason: `Vencimento incoerente/anterior à emissão recalculado para política padrão D+30 (${repairedVenc}).`,
      });
      fixed.data_vencimento = repairedVenc;
      fixed._fixesApplied.push('Vencimento ajustado (D+30)');
    } else if (vencCheck.needsIsoFormat) {
      fixed.data_vencimento = vencCheck.iso;
    }

    // 6. Fix calculation discrepancies & negative totals
    if (
      typeof fixed.quantidade === 'number' &&
      typeof fixed.valor_unitario === 'number'
    ) {
      const expected = round2(
        fixed.quantidade * fixed.valor_unitario - (fixed.desconto || 0) + (fixed.impostos || 0)
      );
      if (fixed.valor_total === null || Math.abs(fixed.valor_total - expected) > 0.05) {
        const diff = Math.abs(expected - (fixed.valor_total || 0));
        changeLog.push({
          id: `LOG-${changeLog.length + 1}`,
          nota_fiscal: fixed.nota_fiscal,
          type: 'FIX_CALC',
          rule: fixed.valor_total < 0 ? 'NEGATIVE_VALUE' : 'CALC_DIVERGENCE',
          field: 'valor_total',
          before: formatBRL(fixed.valor_total),
          after: formatBRL(expected),
          impactBRL: round2(diff),
          reason: `Valor total recalculado pela fórmula fiscal (${fixed.quantidade} × ${formatBRL(fixed.valor_unitario)} - desc. + imp.).`,
        });
        fixed.valor_total = expected;
        fixed._fixesApplied.push('Cálculo conciliado');
      }
    } else if (typeof fixed.valor_total === 'number' && fixed.valor_total < 0) {
      const corrected = Math.abs(fixed.valor_total);
      changeLog.push({
        id: `LOG-${changeLog.length + 1}`,
        nota_fiscal: fixed.nota_fiscal,
        type: 'FIX_CALC',
        rule: 'NEGATIVE_VALUE',
        field: 'valor_total',
        before: formatBRL(fixed.valor_total),
        after: formatBRL(corrected),
        impactBRL: round2(corrected * 2),
        reason: 'Sinal negativo indevido normalizado para valor positivo.',
      });
      fixed.valor_total = corrected;
      fixed._fixesApplied.push('Sinal corrigido');
    }

    if (fixed._fixesApplied.length > 0) {
      fixed.status = 'Saneado (Auditoria OK)';
    }

    cleanRecords.push(fixed);
  });

  const afterAudit = auditDataset(cleanRecords);

  return {
    cleanRecords,
    removedDuplicates,
    changeLog,
    beforeAudit,
    afterAudit,
    mitigatedRiskBRL: round2(
      Math.max(0, beforeAudit.summary.financialRiskBRL - afterAudit.summary.financialRiskBRL)
    ),
  };
}
