import {
  CheckCircle2,
  ArrowRight,
  Download,
  FileJson,
  FileText,
  History,
  ShieldCheck,
} from 'lucide-react';
import { formatBRL } from '../engine/auditEngine';

export default function RemediationSummary({
  remediationResult,
  onExportCSV,
  onExportJSON,
  onExportReport,
}) {
  if (!remediationResult) return null;

  const { beforeAudit, afterAudit, changeLog, removedDuplicates, mitigatedRiskBRL } =
    remediationResult;
  const b = beforeAudit.summary;
  const a = afterAudit.summary;

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs space-y-5">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Diagnóstico Executivo Pós-Saneamento &amp; Exportação
            </h2>
            <p className="text-xs text-slate-500">
              Todas as correções foram aplicadas com determinismo contábil e trilha completa de auditoria.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Exportar CSV Limpo</span>
          </button>
          <button
            type="button"
            onClick={onExportJSON}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <FileJson className="h-4 w-4 text-amber-600" />
            <span>JSON Saneado</span>
          </button>
          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <FileText className="h-4 w-4 text-blue-600" />
            <span>Relatório Executivo (.md)</span>
          </button>
        </div>
      </div>

      {/* Before -> After comparison strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Score de Qualidade</div>
          <div className="mt-1.5 flex items-center gap-2 font-mono text-base font-extrabold tabular-nums">
            <span className="text-rose-600">{b.qualityScore}%</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
            <span className="text-emerald-600">{a.qualityScore}%</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Erros Críticos</div>
          <div className="mt-1.5 flex items-center gap-2 font-mono text-base font-extrabold tabular-nums">
            <span className="text-rose-600">{b.criticalErrorsCount}</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
            <span className="text-emerald-600">{a.criticalErrorsCount}</span>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <div className="text-[11px] font-semibold uppercase text-emerald-800">Risco Mitigado</div>
          <div className="mt-1.5 font-mono text-base font-extrabold text-emerald-700 tabular-nums">
            {formatBRL(mitigatedRiskBRL)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Ações Automáticas</div>
          <div className="mt-1.5 flex items-center gap-2 text-base font-extrabold text-slate-900 tabular-nums">
            <span>{changeLog.length} ajustes</span>
            <span className="text-xs font-medium text-slate-500">
              ({removedDuplicates.length} dup. removidas)
            </span>
          </div>
        </div>
      </div>

      {/* Audit Trail / Changelog */}
      <div>
        <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
          <History className="h-4 w-4 text-blue-600" />
          <span>Trilha de Auditoria ({changeLog.length} transformações registradas)</span>
        </div>
        <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Nota Fiscal</th>
                <th className="px-3 py-2">Campo</th>
                <th className="px-3 py-2">Antes → Depois</th>
                <th className="px-3 py-2">Justificativa Técnica</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {changeLog.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-slate-900">
                    {log.nota_fiscal}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                      {log.field}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px]">
                    <span className="text-rose-600 line-through">{log.before}</span>{' '}
                    <span className="text-slate-400">→</span>{' '}
                    <span className="font-semibold text-emerald-700">{log.after}</span>
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      {log.reason}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
