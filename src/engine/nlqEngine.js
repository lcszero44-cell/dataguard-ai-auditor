import { formatBRL, round2 } from './auditEngine.js';

/**
 * Motor Analítico Local em Linguagem Natural (NLQ) + Integração opcional com Google Gemini API
 */

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function groupSum(rows, field) {
  const map = new Map();
  rows.forEach((r) => {
    const key = r[field] && String(r[field]).trim() ? String(r[field]).trim() : '(Não Informado)';
    const curr = map.get(key) || { name: key, total: 0, count: 0, errors: 0 };
    curr.total = round2(curr.total + (typeof r.valor_total === 'number' ? Math.max(0, r.valor_total) : 0));
    curr.count += 1;
    if (r._hasCritical || r._hasWarning) curr.errors += 1;
    map.set(key, curr);
  });
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

export function runLocalAnalyticsQuery(question, auditResult, remediationResult = null) {
  const q = normalizeText(question);
  const rows = auditResult.rows;
  const s = auditResult.summary;

  if (!rows || rows.length === 0) {
    return {
      engine: 'local',
      headline: 'Nenhuma base carregada para consulta',
      summary: 'Carregue uma planilha CSV/JSON, documento TXT ou clique na Base Suja de Demonstração para executar consultas analíticas.',
      highlights: [],
    };
  }

  // 1. Duplicidades
  if (/(duplic|repetid|dobro)/.test(q)) {
    const dupRows = rows.filter((r) => r._issues.some((i) => i.code === 'DUPLICATE_RECORD'));
    const removed = remediationResult?.removedDuplicates || [];

    if (dupRows.length === 0 && removed.length > 0) {
      const saved = round2(removed.reduce((acc, r) => acc + Math.abs(r.valor_total || 0), 0));
      return {
        engine: 'local',
        headline: `Duplicidades já eliminadas no saneamento (${removed.length} bloqueadas)`,
        summary: `A base atual não possui mais registros duplicados. Durante o saneamento automático, ${removed.length} lançamentos repetidos foram removidos, evitando ${formatBRL(saved)} em pagamentos em dobro.`,
        highlights: [
          { label: 'Duplicatas Ativas', value: '0', tone: 'emerald' },
          { label: 'Removidas no Saneamento', value: String(removed.length), tone: 'blue' },
          { label: 'Economia Direta', value: formatBRL(saved), tone: 'emerald' },
        ],
        tableHeaders: ['Nota Fiscal', 'Fornecedor', 'Valor Bloqueado'],
        tableRows: removed.map((r) => [r.nota_fiscal, r.fornecedor || '(vazio)', formatBRL(r.valor_total)]),
      };
    }

    const totalDup = round2(dupRows.reduce((acc, r) => acc + Math.abs(r.valor_total || 0), 0));
    return {
      engine: 'local',
      headline:
        dupRows.length > 0
          ? `${dupRows.length} lançamentos duplicados detectados (${formatBRL(totalDup)} em risco)`
          : 'Nenhuma nota fiscal duplicada encontrada na base ativa',
      summary:
        dupRows.length > 0
          ? `Foram identificadas notas fiscais com numeração idêntica já registrada na mesma competência. Recomenda-se acionar "Sanear Base Automaticamente" para deduplicação imediata antes da remessa bancária.`
          : 'A chave de unicidade (Nota Fiscal) apresenta 100% de integridade na base analisada.',
      highlights: [
        { label: 'Registros Duplicados', value: String(dupRows.length), tone: dupRows.length ? 'red' : 'emerald' },
        { label: 'Exposição Financeira', value: formatBRL(totalDup), tone: dupRows.length ? 'red' : 'emerald' },
        { label: 'Índice de Unicidade', value: `${s.dimensions.uniqueness}%`, tone: 'blue' },
      ],
      tableHeaders: ['Nota Fiscal', 'Fornecedor', 'Valor em Risco'],
      tableRows: dupRows.map((r) => [r.nota_fiscal, r.fornecedor || '(vazio)', formatBRL(r.valor_total)]),
    };
  }

  // 2. Divergência de cálculo / risco financeiro
  if (/(risco|diverg|calculo|sobrepreco|financeir|impacto|erro critico|prejuizo)/.test(q)) {
    const riskRows = rows
      .filter((r) => r._rowFinancialRisk > 0)
      .sort((a, b) => b._rowFinancialRisk - a._rowFinancialRisk);

    const topRisk = riskRows[0];
    return {
      engine: 'local',
      headline: `Risco financeiro mapeado: ${formatBRL(s.financialRiskBRL)} em ${riskRows.length} registros`,
      summary: topRisk
        ? `A maior exposição isolada está em ${topRisk.nota_fiscal} (${topRisk.fornecedor || 'Fornecedor não informado'}), com impacto de ${formatBRL(topRisk._rowFinancialRisk)}. No total, a auditoria encontrou ${s.criticalErrorsCount} erros críticos sobre um volume de ${formatBRL(s.totalPortfolioBRL)}.`
        : `Nenhuma divergência financeira ativa na base atual (Volume auditado: ${formatBRL(s.totalPortfolioBRL)}).`,
      highlights: [
        { label: 'Risco Total (R$)', value: formatBRL(s.financialRiskBRL), tone: s.financialRiskBRL > 0 ? 'red' : 'emerald' },
        { label: 'Volume Auditado', value: formatBRL(s.totalPortfolioBRL), tone: 'slate' },
        { label: 'Acurácia Financeira', value: `${s.dimensions.accuracy}%`, tone: s.dimensions.accuracy >= 95 ? 'emerald' : 'amber' },
      ],
      tableHeaders: ['Nota Fiscal', 'Fornecedor', 'Diagnóstico Principal', 'Impacto (R$)'],
      tableRows: riskRows.slice(0, 6).map((r) => [
        r.nota_fiscal,
        r.fornecedor || '(vazio)',
        r._issues[0]?.title || 'Divergência',
        formatBRL(r._rowFinancialRisk),
      ]),
    };
  }

  // 3. Fornecedores (ranking / concentração)
  if (/(fornecedor|vendor|empresa|concentra|quem|top)/.test(q)) {
    const byVendor = groupSum(rows, 'fornecedor');
    const leader = byVendor[0];
    const share = s.totalPortfolioBRL > 0 ? ((leader.total / s.totalPortfolioBRL) * 100).toFixed(1) : '0.0';
    return {
      engine: 'local',
      headline: `Maior concentração: ${leader.name} (${formatBRL(leader.total)} — ${share}%)`,
      summary: `Foram mapeados ${byVendor.length} fornecedores distintos. Os top 5 representam a maior fatia do contas a pagar neste lote, sendo fundamental auditar duplicidades nos fornecedores de maior ticket.`,
      highlights: [
        { label: 'Fornecedor Líder', value: formatBRL(leader.total), tone: 'blue' },
        { label: 'Share da Base', value: `${share}%`, tone: 'slate' },
        { label: 'Fornecedores Únicos', value: String(byVendor.length), tone: 'slate' },
      ],
      tableHeaders: ['Fornecedor', 'Lançamentos', 'Linhas c/ Alerta', 'Total (R$)'],
      tableRows: byVendor.slice(0, 6).map((v) => [v.name, String(v.count), String(v.errors), formatBRL(v.total)]),
    };
  }

  // 4. Centro de custo / categoria
  if (/(centro de custo|departamento|area|categoria|gasto por|setor)/.test(q)) {
    const useCategory = /categoria/.test(q);
    const field = useCategory ? 'categoria' : 'centro_custo';
    const label = useCategory ? 'Categoria' : 'Centro de Custo';
    const grouped = groupSum(rows, field);
    return {
      engine: 'local',
      headline: `Distribuição financeira por ${label} (${grouped.length} grupos)`,
      summary: `O maior volume está alocado em "${grouped[0]?.name}" com ${formatBRL(grouped[0]?.total)} distribuídos em ${grouped[0]?.count} notas fiscais.`,
      highlights: [
        { label: `Líder (${label})`, value: grouped[0]?.name || '—', tone: 'blue' },
        { label: 'Valor do Líder', value: formatBRL(grouped[0]?.total || 0), tone: 'slate' },
        { label: 'Volume Total', value: formatBRL(s.totalPortfolioBRL), tone: 'slate' },
      ],
      tableHeaders: [label, 'Notas', 'Alertas', 'Total (R$)'],
      tableRows: grouped.slice(0, 6).map((g) => [g.name, String(g.count), String(g.errors), formatBRL(g.total)]),
    };
  }

  // 5. Datas inválidas ou campos nulos / CNPJ
  if (/(data|vencimento|emissao|nulo|vazio|cnpj|invalido)/.test(q)) {
    const filtered = rows.filter((r) =>
      r._issues.some((i) => ['INVALID_DATE', 'MISSING_FIELD', 'INVALID_DOCUMENT'].includes(i.code))
    );
    return {
      engine: 'local',
      headline: `${filtered.length} registros com inconsistência cadastral ou de data`,
      summary:
        filtered.length > 0
          ? `Foram encontrados registros com datas inexistentes no calendário, vencimento anterior à emissão, campos obrigatórios vazios ou CNPJ fora do padrão fiscal.`
          : 'Todos os registros apresentam datas válidas e campos cadastrais preenchidos.',
      highlights: [
        { label: 'Registros Afetados', value: String(filtered.length), tone: filtered.length ? 'red' : 'emerald' },
        { label: 'Completude', value: `${s.dimensions.completeness}%`, tone: 'blue' },
        { label: 'Validade Cadastral', value: `${s.dimensions.validity}%`, tone: 'blue' },
      ],
      tableHeaders: ['Nota Fiscal', 'Fornecedor', 'Problema Encontrado'],
      tableRows: filtered.slice(0, 6).map((r) => [
        r.nota_fiscal,
        r.fornecedor || '(vazio)',
        r._issues.map((i) => i.title).join(' • '),
      ]),
    };
  }

  // 6. Estatísticas gerais (média, maior, menor)
  if (/(media|ticket|maior|menor|estatistica|soma|quanto)/.test(q)) {
    const validAmounts = rows.filter((r) => typeof r.valor_total === 'number' && r.valor_total > 0);
    const avg = validAmounts.length ? round2(s.totalPortfolioBRL / validAmounts.length) : 0;
    const sorted = [...validAmounts].sort((a, b) => b.valor_total - a.valor_total);
    const maxRow = sorted[0];
    const minRow = sorted[sorted.length - 1];
    return {
      engine: 'local',
      headline: `Estatísticas do lote: Total ${formatBRL(s.totalPortfolioBRL)} | Ticket Médio ${formatBRL(avg)}`,
      summary: maxRow
        ? `O maior lançamento válido é ${maxRow.nota_fiscal} (${maxRow.fornecedor || 'N/A'}) no valor de ${formatBRL(maxRow.valor_total)}, e o menor é ${minRow.nota_fiscal} com ${formatBRL(minRow.valor_total)}.`
        : 'Sem valores positivos suficientes para estatística.',
      highlights: [
        { label: 'Volume Total', value: formatBRL(s.totalPortfolioBRL), tone: 'blue' },
        { label: 'Ticket Médio', value: formatBRL(avg), tone: 'slate' },
        { label: 'Maior Nota', value: maxRow ? formatBRL(maxRow.valor_total) : '—', tone: 'slate' },
      ],
    };
  }

  // 7. Busca direta por número de NF ou nome de fornecedor
  const directMatches = rows.filter(
    (r) =>
      normalizeText(r.nota_fiscal).includes(q) ||
      (q.length >= 3 && normalizeText(r.fornecedor).includes(q)) ||
      (q.length >= 4 && normalizeText(r.categoria).includes(q))
  );

  if (directMatches.length > 0 && directMatches.length < rows.length) {
    const subtotal = round2(directMatches.reduce((a, r) => a + (r.valor_total || 0), 0));
    return {
      engine: 'local',
      headline: `${directMatches.length} registro(s) encontrado(s) para "${question}"`,
      summary: `Total filtrado: ${formatBRL(subtotal)}. ${directMatches.filter((r) => r._hasCritical).length} registro(s) possuem erros críticos pendentes.`,
      highlights: [
        { label: 'Encontrados', value: String(directMatches.length), tone: 'blue' },
        { label: 'Subtotal', value: formatBRL(subtotal), tone: 'slate' },
        { label: 'Com Erro Crítico', value: String(directMatches.filter((r) => r._hasCritical).length), tone: 'red' },
      ],
      tableHeaders: ['Nota Fiscal', 'Fornecedor', 'Valor Total', 'Status Auditoria'],
      tableRows: directMatches.slice(0, 6).map((r) => [
        r.nota_fiscal,
        r.fornecedor || '(vazio)',
        formatBRL(r.valor_total),
        r._isClean ? 'OK' : r._issues.map((i) => i.title).join('; '),
      ]),
    };
  }

  // 8. Resumo Executivo padrão (fallback inteligente)
  const riskPct = s.totalPortfolioBRL > 0 ? ((s.financialRiskBRL / s.totalPortfolioBRL) * 100).toFixed(1) : '0.0';
  return {
    engine: 'local',
    headline: `Diagnóstico Executivo — Score de Qualidade: ${s.qualityScore}%`,
    summary:
      s.criticalErrorsCount > 0
        ? `A base contém ${s.totalRecords} registros totalizando ${formatBRL(s.totalPortfolioBRL)}. Foram detectados ${s.criticalErrorsCount} erros críticos distribuídos em ${s.criticalRecords} linhas, expondo a operação a ${formatBRL(s.financialRiskBRL)} (${riskPct}% do lote) em divergências e duplicidades. Ação recomendada: executar o saneamento automático antes da aprovação financeira.`
        : `A base apresenta excelente integridade (${s.qualityScore}%), com ${s.totalRecords} registros conciliados totalizando ${formatBRL(s.totalPortfolioBRL)} e zero erros críticos financeiros. Pronta para exportação e integração ao ERP.`,
    highlights: [
      { label: 'Score DQ', value: `${s.qualityScore}%`, tone: s.qualityScore >= 90 ? 'emerald' : 'red' },
      { label: 'Erros Críticos', value: String(s.criticalErrorsCount), tone: s.criticalErrorsCount ? 'red' : 'emerald' },
      { label: 'Risco Financeiro', value: formatBRL(s.financialRiskBRL), tone: s.financialRiskBRL > 0 ? 'red' : 'emerald' },
    ],
    tableHeaders: ['Regra de Qualidade', 'Ocorrências', 'Impacto (R$)'],
    tableRows:
      s.ruleBreakdown.length > 0
        ? s.ruleBreakdown.map((r) => [r.label, String(r.count), formatBRL(r.financialImpact)])
        : [['Todas as regras fiscais e cadastrais', '0 falhas', 'R$ 0,00']],
  };
}

/**
 * Consulta avançada usando Google Gemini API (opcional quando o usuário fornece API Key)
 */
export async function runGeminiAnalyticsQuery(question, apiKey, auditResult, remediationResult = null) {
  const localResult = runLocalAnalyticsQuery(question, auditResult, remediationResult);
  if (!apiKey || !apiKey.trim()) return localResult;

  const s = auditResult.summary;
  const sampleIssues = auditResult.rows
    .filter((r) => !r._isClean)
    .slice(0, 12)
    .map((r) => ({
      nf: r.nota_fiscal,
      fornecedor: r.fornecedor,
      valor: r.valor_total,
      erros: r._issues.map((i) => `${i.title}: ${i.detail}`),
    }));

  const byVendor = groupSum(auditResult.rows, 'fornecedor').slice(0, 8);
  const byCC = groupSum(auditResult.rows, 'centro_custo').slice(0, 8);

  const systemPrompt = `Você é o DataGuard AI, um auditor sênior de Data Ops & Controladoria Financeira (Fintech).
Responda em Português do Brasil de forma objetiva, executiva e baseada ESTRITAMENTE nos dados abaixo. Use valores em R$. Máximo 2 parágrafos curtos + 3 recomendações práticas em bullet points.

RESUMO DA BASE ATIVA:
- Registros: ${s.totalRecords} (${s.validRecords} limpos, ${s.errorRecords} com alertas)
- Score de Qualidade: ${s.qualityScore}% (Completude: ${s.dimensions.completeness}%, Unicidade: ${s.dimensions.uniqueness}%, Validade: ${s.dimensions.validity}%, Acurácia: ${s.dimensions.accuracy}%)
- Volume Financeiro Total: ${formatBRL(s.totalPortfolioBRL)}
- Risco / Divergência Financeira: ${formatBRL(s.financialRiskBRL)}
- Erros Críticos: ${s.criticalErrorsCount} | Alertas: ${s.warningErrorsCount}
- Top Fornecedores: ${JSON.stringify(byVendor)}
- Centros de Custo: ${JSON.stringify(byCC)}
- Registros com Problemas: ${JSON.stringify(sampleIssues)}

PERGUNTA DO USUÁRIO: ${question}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 600 },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Resposta vazia do Gemini');

    return {
      ...localResult,
      engine: 'gemini',
      geminiNarrative: text.trim(),
    };
  } catch (err) {
    return {
      ...localResult,
      engine: 'local-fallback',
      fallbackNotice: `Fallback para motor analítico local (Gemini API indisponível: ${err.message}).`,
    };
  }
}
