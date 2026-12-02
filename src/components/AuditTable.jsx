import { useMemo, useState } from 'react';
import {
  Wand2,
  Download,
  Search,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  FileJson,
  FileText,
} from 'lucide-react';
import { formatBRL, round2 } from '../engine/auditEngine';

export default function AuditTable({
  auditResult,
  isRemediated,
  onRemediate,
  onRevertRaw,
  onExportCSV,
  onExportJSON,
  onExportReport,
}) {
  const [filterMode, setFilterMode] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRowId, setExpandedRowId] = useState(null);

  const rows = auditResult.rows;
  const s = auditResult.summary;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterMode === 'critical' && !row._hasCritical) return false;
      if (filterMode === 'duplicate' && !row._issues.some((i) => i.code === 'DUPLICATE_RECORD')) return false;
      if (
        filterMode === 'calc' &&
        !row._issues.some((i) => i.code === 'CALC_DIVERGENCE' || i.code === 'NEGATIVE_VALUE')
      )
        return false;
      if (
        filterMode === 'data' &&
        !row._issues.some((i) => ['INVALID_DATE', 'MISSING_FIELD', 'INVALID_DOCUMENT'].includes(i.code))
      )
        return false;
      if (filterMode === 'clean' && !row._isClean) return false;

      if (q) {
        const hay = `${row.nota_fiscal} ${row.fornecedor} ${row.cnpj} ${row.centro_custo} ${row.categoria}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filterMode, searchQuery]);

  const filterButtons = [
    { id: 'all', label: 'Todos', count: rows.length },
    { id: 'critical', label: 'Com Erros Críticos', count: s.criticalRecords, danger: s.criticalRecords > 0 },
    {
      id: 'duplicate',
      label: 'Duplicados',
      count: rows.filter((r) => r._issues.some((i) => i.code === 'DUPLICATE_RECORD')).length,
    },
    {
      id: 'calc',
      label: 'Divergência Cálculo',
      count: rows.filter((r) =>
        r._issues.some((i) => i.code === 'CALC_DIVERGENCE' || i.code === 'NEGATIVE_VALUE')
      ).length,
    },
    {
      id: 'data',
      label: 'Datas / Nulos / CNPJ',
      count: rows.filter((r) =>
        r._issues.some((i) => ['INVALID_DATE', 'MISSING_FIELD', 'INVALID_DOCUMENT'].includes(i.code))
      ).length,
    },
    { id: 'clean', label: 'Íntegros', count: s.validRecords },
  ];

  const hasFieldError = (row, field) => row._issues.some((i) => i.field === field);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Header & Action Bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {isRemediated
                ? 'Base Saneada & Validada (Pronta para ERP)'
                : 'Auditoria Linha a Linha & Diagnóstico de Anomalias'}
            </h2>
            {isRemediated ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saneamento Aplicado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                <AlertCircle className="h-3.5 w-3.5" />
                {s.criticalRecords} linhas críticas destacadas
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Clique em qualquer linha para inspecionar a memória de cálculo e o detalhamento das regras fiscais aplicadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isRemediated ? (
            <button
              type="button"
              onClick={onRemediate}
              disabled={s.totalIssuesCount === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer sm:text-sm"
            >
              <Wand2 className="h-4 w-4" />
              <span>Sanear Base Automaticamente</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRevertRaw}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Comparar Base Bruta</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.99] cursor-pointer sm:text-sm"
          >
            <Download className="h-4 w-4" />
            <span>Exportar CSV Limpo</span>
          </button>

          <button
            type="button"
            onClick={onExportJSON}
            title="Exportar JSON Saneado"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5 text-amber-600" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportReport}
            title="Baixar Relatório Executivo (.md)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-blue-600" />
            <span className="hidden sm:inline">Relatório</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = filterMode === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilterMode(btn.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : btn.danger
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100'
                      : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{btn.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar NF, fornecedor, CNPJ..."
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
      </div>

      {/* Interactive Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="w-8 px-3 py-3" />
              <th className="px-3 py-3">Nota Fiscal</th>
              <th className="px-3 py-3">Fornecedor &amp; CNPJ</th>
              <th className="px-3 py-3">Centro de Custo</th>
              <th className="px-3 py-3">Emissão / Venc.</th>
              <th className="px-3 py-3 text-right">Valor Total</th>
              <th className="min-w-[280px] px-4 py-3">Diagnóstico da Auditoria</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                  Nenhum registro corresponde ao filtro selecionado.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const isExpanded = expandedRowId === row._rowId;
                const rowTone = row._hasCritical
                  ? 'bg-rose-50/80 hover:bg-rose-50 border-l-4 border-l-rose-500'
                  : row._hasWarning
                    ? 'bg-amber-50/50 hover:bg-amber-50/80 border-l-4 border-l-amber-400'
                    : row._fixesApplied?.length > 0
                      ? 'bg-emerald-50/40 hover:bg-emerald-50/70 border-l-4 border-l-emerald-500'
                      : 'hover:bg-slate-50/80 border-l-4 border-l-transparent';

                const expectedCalc =
                  typeof row.quantidade === 'number' && typeof row.valor_unitario === 'number'
                    ? round2(row.quantidade * row.valor_unitario - (row.desconto || 0) + (row.impostos || 0))
                    : null;

                return (
                  <FragmentRow
                    key={row._rowId}
                    row={row}
                    rowTone={rowTone}
                    isExpanded={isExpanded}
                    onToggle={() => setExpandedRowId(isExpanded ? null : row._rowId)}
                    hasFieldError={hasFieldError}
                    expectedCalc={expectedCalc}
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
        <span>
          Exibindo <strong className="text-slate-800">{filteredRows.length}</strong> de{' '}
          <strong className="text-slate-800">{rows.length}</strong> registros
        </span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Erro Crítico
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Aviso Cadastral
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Saneado / OK
          </span>
        </div>
      </div>
    </section>
  );
}

function FragmentRow({ row, rowTone, isExpanded, onToggle, hasFieldError, expectedCalc }) {
  return (
    <>
      <tr onClick={onToggle} className={`cursor-pointer transition-colors ${rowTone}`}>
        <td className="px-3 py-3 text-slate-400">
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </td>

        <td className="whitespace-nowrap px-3 py-3">
          <div
            className={`font-mono font-semibold ${
              hasFieldError(row, 'nota_fiscal') ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {row.nota_fiscal || <span className="italic text-rose-600">(vazio)</span>}
          </div>
          <div className="text-[10px] text-slate-400">Linha #{row._originalIndex}</div>
        </td>

        <td className="px-3 py-3">
          <div
            className={`font-medium ${
              hasFieldError(row, 'fornecedor') ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {row.fornecedor && row.fornecedor.trim() ? (
              row.fornecedor
            ) : (
              <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700">
                NULO / AUSENTE
              </span>
            )}
          </div>
          <div
            className={`mt-0.5 font-mono text-[11px] ${
              hasFieldError(row, 'cnpj') ? 'font-semibold text-rose-600' : 'text-slate-500'
            }`}
          >
            {row.cnpj && row.cnpj.trim() ? row.cnpj : 'CNPJ AUSENTE'}
          </div>
        </td>

        <td className="whitespace-nowrap px-3 py-3">
          <div
            className={
              hasFieldError(row, 'centro_custo')
                ? 'inline-block rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700'
                : 'font-medium text-slate-700'
            }
          >
            {row.centro_custo && row.centro_custo.trim() ? row.centro_custo : 'NULO'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">{row.categoria}</div>
        </td>

        <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] tabular-nums">
          <div
            className={
              hasFieldError(row, 'data_emissao')
                ? 'font-bold text-rose-700 underline decoration-rose-400 decoration-wavy'
                : 'text-slate-700'
            }
          >
            Em: {row.data_emissao || '—'}
          </div>
          <div
            className={
              hasFieldError(row, 'data_vencimento')
                ? 'font-bold text-rose-700 underline decoration-rose-400 decoration-wavy'
                : 'text-slate-500'
            }
          >
            Vc: {row.data_vencimento || '—'}
          </div>
        </td>

        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
          <div
            className={`font-mono text-xs font-bold ${
              hasFieldError(row, 'valor_total') ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {formatBRL(row.valor_total)}
          </div>
          {row._rowFinancialRisk > 0 && (
            <div className="mt-0.5 text-[10px] font-semibold text-rose-600">
              Risco: {formatBRL(row._rowFinancialRisk)}
            </div>
          )}
        </td>

        <td className="px-4 py-3">
          {row._issues.length > 0 ? (
            <div className="space-y-1.5">
              {row._issues.map((issue, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-1.5 rounded-lg px-2 py-1 text-[11px] leading-snug ${
                    issue.severity === 'critical'
                      ? 'bg-rose-100/90 text-rose-900 ring-1 ring-inset ring-rose-300/70'
                      : 'bg-amber-100/80 text-amber-900 ring-1 ring-inset ring-amber-300/70'
                  }`}
                >
                  {issue.severity === 'critical' ? (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  )}
                  <div>
                    <span className="font-bold">{issue.title}:</span>{' '}
                    <span className="opacity-90">{issue.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                Validado
              </span>
              {row._fixesApplied?.map((fix, i) => (
                <span
                  key={i}
                  className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200"
                >
                  {fix}
                </span>
              ))}
            </div>
          )}
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-slate-50/90">
          <td colSpan={7} className="px-6 py-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Memória de Cálculo Fiscal
                </div>
                <div className="mt-2 space-y-1 font-mono text-xs text-slate-700 tabular-nums">
                  <div className="flex justify-between">
                    <span>Quantidade × Unitário:</span>
                    <span>
                      {row.quantidade ?? '—'} × {formatBRL(row.valor_unitario)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>(-) Desconto:</span>
                    <span>{formatBRL(row.desconto)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>(+) Impostos:</span>
                    <span>{formatBRL(row.impostos)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1 font-bold text-slate-900">
                    <span>Esperado (Auditoria):</span>
                    <span>{expectedCalc !== null ? formatBRL(expectedCalc) : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Registrado na Base:</span>
                    <span className={hasFieldError(row, 'valor_total') ? 'text-rose-600' : 'text-emerald-700'}>
                      {formatBRL(row.valor_total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5 md:col-span-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Status &amp; Governança do Lançamento
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-slate-400">Status ERP:</span>
                    <div className="font-semibold text-slate-800">{row.status}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Categoria:</span>
                    <div className="font-semibold text-slate-800">{row.categoria}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Exposição da Linha:</span>
                    <div
                      className={`font-bold tabular-nums ${
                        row._rowFinancialRisk > 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatBRL(row._rowFinancialRisk)}
                    </div>
                  </div>
                </div>
                {row._fixesApplied?.length > 0 && (
                  <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <strong>Correções automáticas aplicadas:</strong> {row._fixesApplied.join(' • ')}
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
