import { UploadCloud, ShieldAlert, CheckCircle2, ChevronRight } from 'lucide-react';

export default function PipelineStepper({
  activeStep,
  onSelectStep,
  hasData,
  isRemediated,
  recordCount,
  errorCount,
  fixesCount,
}) {
  const steps = [
    {
      id: 1,
      title: '1. Ingestão Bruta',
      subtitle: hasData ? `${recordCount} registros carregados` : 'Upload CSV, JSON, TXT ou Demo',
      icon: UploadCloud,
      completed: hasData && activeStep > 1,
      badge: hasData ? `${recordCount} reg.` : 'Aguardando',
      badgeTone: hasData ? 'bg-blue-50 text-blue-700 ring-blue-600/20' : 'bg-slate-100 text-slate-600 ring-slate-300/60',
      disabled: false,
    },
    {
      id: 2,
      title: '2. Auditoria & Regras de Qualidade',
      subtitle: hasData
        ? errorCount > 0
          ? `${errorCount} inconsistências mapeadas`
          : 'Regras validadas sem erro crítico'
        : 'Detecção de duplicidades, datas e cálculos',
      icon: ShieldAlert,
      completed: isRemediated && activeStep === 3,
      badge: hasData ? (errorCount > 0 ? `${errorCount} alertas` : 'Aprovado') : 'Etapa 2',
      badgeTone: !hasData
        ? 'bg-slate-100 text-slate-500 ring-slate-200'
        : errorCount > 0
          ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
          : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      disabled: !hasData,
    },
    {
      id: 3,
      title: '3. Base Saneada & Exportação',
      subtitle: isRemediated
        ? `${fixesCount} correções registradas + CSV limpo`
        : 'Auto-correção, trilha de auditoria e CSV',
      icon: CheckCircle2,
      completed: isRemediated,
      badge: isRemediated ? 'Saneada' : 'Pronto p/ Sanear',
      badgeTone: isRemediated
        ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
        : 'bg-slate-100 text-slate-500 ring-slate-200',
      disabled: !hasData,
    },
  ];

  return (
    <nav
      aria-label="Pipeline de Auditoria de Dados"
      className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xs"
    >
      <ol className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isActive = activeStep === step.id;
          return (
            <li key={step.id} className="relative flex items-center">
              <button
                type="button"
                disabled={step.disabled}
                onClick={() => !step.disabled && onSelectStep(step.id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-all ${
                  step.disabled
                    ? 'cursor-not-allowed opacity-55'
                    : 'cursor-pointer hover:bg-slate-50'
                } ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm hover:bg-slate-900'
                    : 'bg-transparent text-slate-800'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-500/25 text-blue-300 ring-1 ring-blue-400/30'
                      : step.completed
                        ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate text-xs font-bold tracking-tight sm:text-sm ${
                        isActive ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {step.title}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                        isActive
                          ? 'bg-white/15 text-white ring-white/20'
                          : step.badgeTone
                      }`}
                    >
                      {step.badge}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 truncate text-[11px] ${
                      isActive ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {step.subtitle}
                  </p>
                </div>
              </button>

              {idx < steps.length - 1 && (
                <ChevronRight className="mx-0.5 hidden h-4 w-4 shrink-0 text-slate-300 md:block" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
