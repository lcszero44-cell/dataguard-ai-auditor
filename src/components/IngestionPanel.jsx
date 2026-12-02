import { useRef, useState } from 'react';
import {
  UploadCloud,
  Sparkles,
  FileText,
  FileJson,
  FileSpreadsheet,
  AlertTriangle,
  ClipboardPaste,
  ArrowRight,
} from 'lucide-react';

export default function IngestionPanel({
  onLoadDemoDirty,
  onLoadDemoContract,
  onFileUpload,
  onPasteDocumentText,
  uploadError,
  documentMetadata,
  compact = false,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');

  const handleFiles = (fileList) => {
    const file = fileList?.[0];
    if (file) onFileUpload(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleSubmitPasted = () => {
    if (!pastedText.trim()) return;
    onPasteDocumentText(pastedText);
    setShowPasteBox(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className={`p-5 sm:p-6 ${compact ? 'space-y-4' : 'space-y-6'}`}>
        {/* Top Banner with 1-Click Recruiter Demo CTA */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-blue-200/80 bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 p-5 text-white lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200 ring-1 ring-inset ring-blue-400/30">
              <Sparkles className="h-3 w-3" />
              <span>Teste Instantâneo — 100% no Navegador</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">
              Audite Planilhas Financeiras, JSONs e Notas Fiscais em Segundos
            </h2>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              Detecta automaticamente notas duplicadas, divergências de cálculo fiscal, datas impossíveis, campos nulos e CNPJs inválidos — com saneamento em 1 clique e trilha de auditoria pronta para Controladoria.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
            <button
              type="button"
              onClick={onLoadDemoDirty}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-950/30 transition-all hover:bg-blue-500 active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Carregar Base Suja de Demonstração (25 Registros com Erros)</span>
            </button>
            <button
              type="button"
              onClick={onLoadDemoContract}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/15 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-blue-300" />
              <span>Testar Extração de Nota Fiscal / Contrato (.txt)</span>
            </button>
          </div>
        </div>

        {/* Upload Zone + Paste Text Option */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            className={`lg:col-span-2 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-blue-500 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,.txt,text/csv,application/json,text/plain"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs ring-1 ring-slate-200">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Arraste seu arquivo aqui ou clique para selecionar
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Suporte nativo para planilhas ERP, exportações financeiras e documentos fiscais processados localmente
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> .CSV (vírgula ou ;)
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                <FileJson className="h-3.5 w-3.5 text-amber-600" /> .JSON (array/API)
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                <FileText className="h-3.5 w-3.5 text-blue-600" /> .TXT (NF / Contrato)
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ClipboardPaste className="h-4 w-4 text-blue-600" />
                <span>Colar Texto de NF ou Contrato</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Cole o conteúdo de uma nota fiscal eletrônica, fatura ou cláusula contratual para extração automática de valores, CNPJs e datas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <span>{showPasteBox ? 'Fechar Editor de Texto' : 'Abrir Editor de Documento'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showPasteBox && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-4 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Cole linhas de faturamento, texto de NFS-e ou contrato com valores em R$:
            </label>
            <textarea
              rows={5}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Ex: NF-2026-1001 | Fornecedor: Acme Tech Ltda | CNPJ: 12.345.678/0001-90 | Emissão: 2026-11-01 | Vencimento: 2026-12-01 | Qtd: 2 | Unitário: R$ 1.500,00 | Total: R$ 3.500,00"
              className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmitPasted}
                disabled={!pastedText.trim()}
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                Extrair &amp; Auditar Documento
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{uploadError}</span>
          </div>
        )}

        {documentMetadata && (
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 text-xs text-slate-700">
            <div className="font-bold text-indigo-950">Metadados Extraídos do Documento (.txt)</div>
            <div className="mt-1.5 space-y-1">
              {documentMetadata.contrato && <div>• {documentMetadata.contrato}</div>}
              {documentMetadata.contratante && <div>• {documentMetadata.contratante}</div>}
              {documentMetadata.clausulas?.map((c, i) => (
                <div key={i} className="text-indigo-900">
                  • {c}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
