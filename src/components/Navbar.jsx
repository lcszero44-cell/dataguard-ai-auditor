import { ShieldCheck, Sparkles, Lock, KeyRound, FileSpreadsheet } from 'lucide-react';

export default function Navbar({
  datasetName,
  datasetType,
  geminiKey,
  onOpenGeminiModal,
}) {
  const hasGemini = Boolean(geminiKey && geminiKey.trim());

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-blue-900 to-blue-700 text-white shadow-sm ring-1 ring-slate-900/10">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                DataGuard AI
              </h1>
              <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-700/15 sm:inline-flex">
                Data Ops &amp; Audit Copilot
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Auditoria fiscal, qualidade de dados e saneamento automatizado no navegador
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {datasetName && (
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 md:flex">
              <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600" />
              <span className="max-w-[200px] truncate font-medium text-slate-800">
                {datasetName}
              </span>
              {datasetType && (
                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  {datasetType.split(' ')[0]}
                </span>
              )}
            </div>
          )}

          <div className="hidden items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-800 lg:flex">
            <Lock className="h-3.5 w-3.5 text-emerald-600" />
            <span>100% Client-Side</span>
          </div>

          <button
            type="button"
            onClick={onOpenGeminiModal}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              hasGemini
                ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {hasGemini ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>Gemini API Ativa</span>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                <span>Gemini API (Opcional)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
