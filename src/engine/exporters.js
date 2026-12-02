import { formatBRL } from './auditEngine.js';

const EXPORT_COLUMNS = [
  'nota_fiscal',
  'fornecedor',
  'cnpj',
  'categoria',
  'centro_custo',
  'data_emissao',
  'data_vencimento',
  'quantidade',
  'valor_unitario',
  'desconto',
  'impostos',
  'valor_total',
  'status',
];

function escapeCSVCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCleanCSV(records, baseName = 'base_saneada') {
  const headerLine = EXPORT_COLUMNS.join(';');
  const lines = records.map((row) =>
    EXPORT_COLUMNS.map((col) => escapeCSVCell(row[col])).join(';')
  );
  // UTF-8 BOM for direct opening in Microsoft Excel (pt-BR)
  const csv = '\uFEFF' + [headerLine, ...lines].join('\r\n');
  const cleanName = baseName.replace(/\.[^.]+$/, '') + '_saneada_dataguard.csv';
  triggerDownload(csv, cleanName, 'text/csv;charset=utf-8;');
}

export function exportCleanJSON(records, baseName = 'base_saneada') {
  const sanitized = records.map((row) => {
    const out = {};
    EXPORT_COLUMNS.forEach((col) => {
      out[col] = row[col];
    });
    return out;
  });
  const cleanName = baseName.replace(/\.[^.]+$/, '') + '_saneada_dataguard.json';
  triggerDownload(JSON.stringify(sanitized, null, 2), cleanName, 'application/json;charset=utf-8;');
}

export function exportExecutiveReport(auditBefore, auditAfter, changeLog, datasetName) {
  const now = new Date().toLocaleString('pt-BR');
  const before = auditBefore.summary;
  const after = auditAfter ? auditAfter.summary : before;
  const mitigated = Math.max(0, before.financialRiskBRL - after.financialRiskBRL);

  const lines = [
    '# RELATÓRIO EXECUTIVO DE AUDITORIA & SANEAMENTO — DATAGUARD AI',
    `Data/Hora da Auditoria: ${now}`,
    `Arquivo Analisado: ${datasetName}`,
    '',
    '## 1. INDICADORES CONSOLIDADOS (ANTES -> DEPOIS)',
    `- Total de Registros: ${before.totalRecords} -> ${after.totalRecords}`,
    `- Erros Críticos Detectados: ${before.criticalErrorsCount} -> ${after.criticalErrorsCount}`,
    `- Risco / Divergência Financeira: ${formatBRL(before.financialRiskBRL)} -> ${formatBRL(after.financialRiskBRL)}`,
    `- Economia / Risco Mitigado: ${formatBRL(mitigated)}`,
    `- Score de Qualidade dos Dados (DQ): ${before.qualityScore}% -> ${after.qualityScore}%`,
    '',
    '## 2. DIMENSÕES DE QUALIDADE DE DADOS (PÓS-AUDITORIA)',
    `- Completude: ${after.dimensions.completeness}%`,
    `- Unicidade: ${after.dimensions.uniqueness}%`,
    `- Validade Cadastral & Temporal: ${after.dimensions.validity}%`,
    `- Acurácia Financeira: ${after.dimensions.accuracy}%`,
    '',
    '## 3. TRILHA DE AUDITORIA (CORREÇÕES AUTOMÁTICAS APLICADAS)',
  ];

  if (!changeLog || changeLog.length === 0) {
    lines.push('Nenhuma correção automática executada até o momento.');
  } else {
    changeLog.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. [${item.nota_fiscal}] Campo "${item.field}": ${item.before} -> ${item.after} | ${item.reason}`
      );
    });
  }

  const cleanName = datasetName.replace(/\.[^.]+$/, '') + '_relatorio_auditoria_dataguard.md';
  triggerDownload(lines.join('\n'), cleanName, 'text/markdown;charset=utf-8;');
}
