import { AlertOctagon, ShieldCheck } from 'lucide-react';
import { formatBRL } from '../engine/auditEngine';

export default function RuleBreakdownBar({ auditResult }) {
  const breakdown = auditResult.summary.ruleBreakdown;
  const totalRisk = auditResult.summary.financialRiskBRL;

  if (!breakdown || breakdown.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-4 text-xs text-emerald-900">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <span className="font-bold">Conformidade 100% Verificada:</span> Nenhuma violação de unicidade, cálculo financeiro, data ou obrigatoriedade cadastral detectada nesta base.
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertOctagon className="h-4 w-4 text-rose-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Mapa de Regras Violadas &amp; Exposição Financeira
          </h3>
        </div>
        <span className="text-xs font-semibold text-slate-500 tabular-nums">
          Total em risco: <strong className="text-rose-600">{formatBRL(totalRisk)}</strong>
        </span>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {breakdown.map((rule) => {
          const isCritical = rule.severity === 'critical';
          return (
            <div
              key={rule.code}
              className={`rounded-xl border p-3 ${
                isCritical
                  ? 'border-rose-200/80 bg-rose-50/50'
                  : 'border-amber-200/80 bg-amber-50/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`truncate text-[11px] font-bold ${
                    isCritical ? 'text-rose-900' : 'text-amber-900'
                  }`}
                >
                  {rule.shortLabel}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                    isCritical
                      ? 'bg-rose-200/80 text-rose-900'
                      : 'bg-amber-200/80 text-amber-900'
                  }`}
                >
                  {rule.count}x
                </span>
              </div>
              <div className="mt-1.5 font-mono text-xs font-bold text-slate-800 tabular-nums">
                {rule.financialImpact > 0 ? formatBRL(rule.financialImpact) : 'Risco Cadastral'}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
