import {
  Database,
  AlertOctagon,
  BadgeDollarSign,
  Gauge,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { formatBRL } from '../engine/auditEngine';

export default function KpiCards({ auditResult, remediationResult, isRemediated }) {
  const s = auditResult.summary;
  const before = remediationResult?.beforeAudit?.summary;

  const scoreColor =
    s.qualityScore >= 90
      ? 'text-emerald-600'
      : s.qualityScore >= 70
        ? 'text-amber-600'
        : 'text-rose-600';

  const scoreBarColor =
    s.qualityScore >= 90
      ? 'bg-emerald-500'
      : s.qualityScore >= 70
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <section
      aria-label="Indicadores Executivos de Auditoria"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Total de Registros */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total de Registros
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {s.totalRecords}
              </span>
              {isRemediated && before && before.totalRecords !== s.totalRecords && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 tabular-nums">
                  de {before.totalRecords} ({before.totalRecords - s.totalRecords} dup. removidas)
                </span>
              )}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Database className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>
            <strong className="font-semibold text-emerald-700 tabular-nums">{s.validRecords}</strong> íntegros
          </span>
          <span>
            <strong className="font-semibold text-slate-700 tabular-nums">
              {formatBRL(s.totalPortfolioBRL)}
            </strong>{' '}
            auditados
          </span>
        </div>
      </div>

      {/* Card 2: Erros Críticos Detectados */}
      <div
        className={`rounded-2xl border p-5 shadow-xs transition-shadow hover:shadow-sm ${
          s.criticalErrorsCount > 0
            ? 'border-rose-200/90 bg-gradient-to-b from-white to-rose-50/40'
            : 'border-emerald-200/90 bg-gradient-to-b from-white to-emerald-50/30'
        }`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Erros Críticos Detectados
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-3xl font-extrabold tracking-tight tabular-nums ${
                  s.criticalErrorsCount > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {s.criticalErrorsCount}
              </span>
              {isRemediated && before && before.criticalErrorsCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 tabular-nums">
                  <CheckCircle2 className="h-3 w-3" />-{before.criticalErrorsCount - s.criticalErrorsCount} resolvidos
                </span>
              )}
            </div>
          </div>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              s.criticalErrorsCount > 0
                ? 'bg-rose-100 text-rose-600'
                : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            <AlertOctagon className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3 text-xs text-slate-500">
          <span>
            <strong className="font-semibold text-slate-800 tabular-nums">{s.criticalRecords}</strong> linhas bloqueadas
          </span>
          <span>
            <strong className="font-semibold text-amber-700 tabular-nums">{s.warningErrorsCount}</strong> avisos fiscais
          </span>
        </div>
      </div>

      {/* Card 3: Risco / Divergência Financeira (R$) */}
      <div
        className={`rounded-2xl border p-5 shadow-xs transition-shadow hover:shadow-sm ${
          s.financialRiskBRL > 0
            ? 'border-rose-200/90 bg-white'
            : 'border-emerald-200/90 bg-white'
        }`}
      >
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Risco / Divergência (R$)
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span
                className={`text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${
                  s.financialRiskBRL > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {formatBRL(s.financialRiskBRL)}
              </span>
            </div>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              s.financialRiskBRL > 0
                ? 'bg-rose-100 text-rose-600'
                : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            <BadgeDollarSign className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
          {isRemediated && remediationResult?.mitigatedRiskBRL > 0 ? (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 tabular-nums">
              <TrendingUp className="h-3.5 w-3.5" />
              Economia mitigada: {formatBRL(remediationResult.mitigatedRiskBRL)}
            </span>
          ) : (
            <span className="text-slate-500">
              Duplicidades + divergências de cálculo
            </span>
          )}
        </div>
      </div>

      {/* Card 4: Score de Qualidade dos Dados (0% a 100%) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Score de Qualidade (DQ)
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className={`text-3xl font-extrabold tracking-tight tabular-nums ${scoreColor}`}>
                {s.qualityScore}%
              </span>
              {isRemediated && before && s.qualityScore > before.qualityScore && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                  +{s.qualityScore - before.qualityScore} pts
                </span>
              )}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Gauge className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${scoreBarColor}`}
              style={{ width: `${s.qualityScore}%` }}
            />
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-1 text-center text-[10px] text-slate-500 tabular-nums">
            <div className="rounded bg-slate-50 py-1">
              <div className="font-bold text-slate-800">{s.dimensions.completeness}%</div>
              <div>Compl.</div>
            </div>
            <div className="rounded bg-slate-50 py-1">
              <div className="font-bold text-slate-800">{s.dimensions.uniqueness}%</div>
              <div>Unic.</div>
            </div>
            <div className="rounded bg-slate-50 py-1">
              <div className="font-bold text-slate-800">{s.dimensions.validity}%</div>
              <div>Valid.</div>
            </div>
            <div className="rounded bg-slate-50 py-1">
              <div className="font-bold text-slate-800">{s.dimensions.accuracy}%</div>
              <div>Acur.</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
