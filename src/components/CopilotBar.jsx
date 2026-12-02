import { useState } from 'react';
import { Sparkles, Send, Cpu, Loader2, KeyRound, Info } from 'lucide-react';

const QUICK_PROMPTS = [
  'Qual o risco financeiro total e onde está a maior divergência?',
  'Quais notas fiscais estão duplicadas?',
  'Qual fornecedor concentra o maior valor total?',
  'Gasto total por centro de custo',
  'Resumo executivo da auditoria para a diretoria',
];

export default function CopilotBar({
  onAsk,
  response,
  isLoading,
  hasGeminiKey,
  onOpenGeminiModal,
  disabled,
}) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || disabled || isLoading) return;
    onAsk(query.trim());
  };

  const handleChipClick = (prompt) => {
    if (disabled || isLoading) return;
    setQuery(prompt);
    onAsk(prompt);
  };

  const toneClasses = {
    red: 'bg-rose-50 text-rose-700 border-rose-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    slate: 'bg-slate-50 text-slate-800 border-slate-200',
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              DataGuard Copilot — Consulta em Linguagem Natural
            </h2>
            <p className="text-xs text-slate-500">
              Faça perguntas sobre riscos, fornecedores, centros de custo ou anomalias sobre os dados carregados
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGeminiModal}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          {hasGeminiKey ? (
            <>
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>Gemini 2.5 Flash + Motor Local</span>
            </>
          ) : (
            <>
              <Cpu className="h-3 w-3 text-emerald-600" />
              <span>Motor Analítico Local (Ativo)</span>
              <span className="text-slate-400">•</span>
              <KeyRound className="h-3 w-3 text-slate-500" />
              <span className="text-blue-600">Conectar Gemini</span>
            </>
          )}
        </button>
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={disabled || isLoading}
            placeholder={
              disabled
                ? 'Carregue uma base primeiro para consultar...'
                : 'Pergunte algo sobre a base: "Quais notas estão duplicadas?", "Qual o ticket médio?", "NF-2026-0843"...'
            }
            className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || isLoading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Analisando...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Consultar</span>
            </>
          )}
        </button>
      </form>

      {/* Quick Prompts */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-400">Sugestões:</span>
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={disabled || isLoading}
            onClick={() => handleChipClick(prompt)}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50 cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Copilot Answer Box */}
      {response && (
        <div className="mt-4 rounded-xl border border-blue-200/80 bg-gradient-to-br from-slate-50 to-blue-50/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{response.headline}</h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                response.engine === 'gemini'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {response.engine === 'gemini' ? 'Gemini AI + Motor Local' : 'Motor Analítico Local'}
            </span>
          </div>

          {response.fallbackNotice && (
            <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800 ring-1 ring-amber-200">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>{response.fallbackNotice}</span>
            </div>
          )}

          {response.geminiNarrative ? (
            <div className="rounded-lg border border-blue-200/70 bg-white p-3.5 text-xs leading-relaxed whitespace-pre-line text-slate-700">
              {response.geminiNarrative}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-600">{response.summary}</p>
          )}

          {response.highlights?.length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {response.highlights.map((h, i) => (
                <div
                  key={i}
                  className={`rounded-lg border px-3 py-2 ${toneClasses[h.tone] || toneClasses.slate}`}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
                    {h.label}
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold tabular-nums">{h.value}</div>
                </div>
              ))}
            </div>
          )}

          {response.tableRows?.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    {response.tableHeaders.map((h, idx) => (
                      <th key={idx} className="px-3 py-2">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {response.tableRows.map((tr, rIdx) => (
                    <tr key={rIdx}>
                      {tr.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3 py-2 ${
                            cIdx === tr.length - 1
                              ? 'font-mono font-semibold text-slate-900 tabular-nums'
                              : 'text-slate-700'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
