import { useMemo, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import Navbar from './components/Navbar';
import PipelineStepper from './components/PipelineStepper';
import KpiCards from './components/KpiCards';
import IngestionPanel from './components/IngestionPanel';
import RuleBreakdownBar from './components/RuleBreakdownBar';
import AuditTable from './components/AuditTable';
import CopilotBar from './components/CopilotBar';
import RemediationSummary from './components/RemediationSummary';
import GeminiModal from './components/GeminiModal';

import {
  DEMO_DATASET_NAME,
  DEMO_DIRTY_RECORDS,
  DEMO_DOCUMENT_FILENAME,
  DEMO_DOCUMENT_TEXT,
} from './engine/demoData';
import {
  normalizeRecords,
  parseDocumentText,
  parseUploadedFile,
} from './engine/parsers';
import { auditDataset, remediateDataset } from './engine/auditEngine';
import { runGeminiAnalyticsQuery, runLocalAnalyticsQuery } from './engine/nlqEngine';
import {
  exportCleanCSV,
  exportCleanJSON,
  exportExecutiveReport,
} from './engine/exporters';

const INITIAL_RECORDS = normalizeRecords(DEMO_DIRTY_RECORDS);

export default function App() {
  const [rawRecords, setRawRecords] = useState(INITIAL_RECORDS);
  const [datasetName, setDatasetName] = useState(DEMO_DATASET_NAME);
  const [datasetType, setDatasetType] = useState('CSV (Demo ERP)');
  const [documentMetadata, setDocumentMetadata] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const [activeStep, setActiveStep] = useState(2);
  const [remediationResult, setRemediationResult] = useState(null);
  const [isRemediated, setIsRemediated] = useState(false);

  const [geminiKey, setGeminiKey] = useState(() => {
    try {
      return sessionStorage.getItem('dataguard_gemini_key') || '';
    } catch {
      return '';
    }
  });
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false);

  const [copilotResponse, setCopilotResponse] = useState(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const activeRecords = useMemo(() => {
    if (isRemediated && remediationResult) {
      return remediationResult.cleanRecords;
    }
    return rawRecords;
  }, [rawRecords, isRemediated, remediationResult]);

  const auditResult = useMemo(() => auditDataset(activeRecords), [activeRecords]);
  const rawAuditResult = useMemo(() => auditDataset(rawRecords), [rawRecords]);

  const triggerToast = (message, tone = 'blue') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const resetWithDataset = (records, name, type, metadata = null, notice = '') => {
    setRawRecords(records);
    setDatasetName(name);
    setDatasetType(type);
    setDocumentMetadata(metadata);
    setRemediationResult(null);
    setIsRemediated(false);
    setUploadError('');
    setActiveStep(2);

    const freshAudit = auditDataset(records);
    setCopilotResponse(
      runLocalAnalyticsQuery('Resumo executivo da auditoria para a diretoria', freshAudit)
    );
    if (notice) triggerToast(notice, 'emerald');
  };

  const handleLoadDemoDirty = () => {
    resetWithDataset(
      normalizeRecords(DEMO_DIRTY_RECORDS),
      DEMO_DATASET_NAME,
      'CSV (Demo ERP)',
      null,
      'Base Suja de Demonstração (25 registros com erros) carregada e auditada!'
    );
  };

  const handleLoadDemoContract = () => {
    const { records, metadata } = parseDocumentText(DEMO_DOCUMENT_TEXT);
    resetWithDataset(
      normalizeRecords(records),
      DEMO_DOCUMENT_FILENAME,
      'TXT (Nota Fiscal / Contrato)',
      metadata,
      `Documento fiscal extraído com ${records.length} lançamentos auditáveis!`
    );
  };

  const handleFileUpload = async (file) => {
    try {
      setUploadError('');
      const parsed = await parseUploadedFile(file);
      if (!parsed.records || parsed.records.length === 0) {
        setUploadError(
          `Não foi possível extrair registros tabulares de "${file.name}". Verifique se o arquivo CSV/JSON possui cabeçalhos ou se o TXT contém valores em R$.`
        );
        return;
      }
      resetWithDataset(
        parsed.records,
        parsed.fileName,
        parsed.fileType,
        parsed.metadata,
        `Arquivo "${parsed.fileName}" processado localmente (${parsed.records.length} registros).`
      );
    } catch (err) {
      setUploadError(`Erro ao ler "${file.name}": ${err.message}`);
    }
  };

  const handlePasteDocumentText = (text) => {
    const { records, metadata } = parseDocumentText(text);
    if (!records.length) {
      setUploadError(
        'Nenhum valor monetário (R$) ou linha de nota fiscal reconhecida no texto colado.'
      );
      return;
    }
    resetWithDataset(
      normalizeRecords(records),
      'documento_colado_auditoria.txt',
      'TXT (Texto Colado)',
      metadata,
      `${records.length} registro(s) extraído(s) do texto colado e auditado(s)!`
    );
  };

  const handleRemediate = () => {
    const result = remediateDataset(rawRecords);
    setRemediationResult(result);
    setIsRemediated(true);
    setActiveStep(3);
    setCopilotResponse(
      runLocalAnalyticsQuery(
        'Resumo executivo da auditoria para a diretoria',
        result.afterAudit,
        result
      )
    );
    triggerToast(
      `Base saneada! ${result.changeLog.length} correções aplicadas e ${result.removedDuplicates.length} duplicatas eliminadas.`,
      'emerald'
    );
  };

  const handleRevertRaw = () => {
    setIsRemediated(false);
    setActiveStep(2);
    triggerToast('Exibindo a base bruta original para comparação.', 'blue');
  };

  const handleSelectStep = (stepId) => {
    setActiveStep(stepId);
    if (stepId === 3 && !isRemediated && rawRecords.length > 0) {
      handleRemediate();
    } else if (stepId === 2 && isRemediated) {
      // Allow inspecting Stage 2 audit view cleanly
      setIsRemediated(false);
    }
  };

  const handleAskCopilot = async (question) => {
    setCopilotLoading(true);
    try {
      if (geminiKey.trim()) {
        const res = await runGeminiAnalyticsQuery(
          question,
          geminiKey,
          auditResult,
          remediationResult
        );
        setCopilotResponse(res);
      } else {
        const res = runLocalAnalyticsQuery(question, auditResult, remediationResult);
        setCopilotResponse(res);
      }
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleSaveGeminiKey = (newKey) => {
    setGeminiKey(newKey);
    try {
      if (newKey) sessionStorage.setItem('dataguard_gemini_key', newKey);
      else sessionStorage.removeItem('dataguard_gemini_key');
    } catch {
      // ignore storage restrictions
    }
    triggerToast(
      newKey
        ? 'Google Gemini API Key configurada para esta sessão!'
        : 'Chave Gemini removida. Motor Analítico Local ativo.',
      'blue'
    );
  };

  const handleExportCSV = () => {
    const targetRecords = isRemediated && remediationResult
      ? remediationResult.cleanRecords
      : remediateDataset(rawRecords).cleanRecords;
    exportCleanCSV(targetRecords, datasetName);
    triggerToast('Arquivo CSV limpo exportado (compatível com Excel UTF-8)!', 'emerald');
  };

  const handleExportJSON = () => {
    const targetRecords = isRemediated && remediationResult
      ? remediationResult.cleanRecords
      : remediateDataset(rawRecords).cleanRecords;
    exportCleanJSON(targetRecords, datasetName);
    triggerToast('Arquivo JSON saneado exportado com sucesso!', 'emerald');
  };

  const handleExportReport = () => {
    const rem = remediationResult || remediateDataset(rawRecords);
    exportExecutiveReport(
      rem.beforeAudit,
      isRemediated ? rem.afterAudit : null,
      isRemediated ? rem.changeLog : [],
      datasetName
    );
    triggerToast('Relatório Executivo de Auditoria (.md) baixado!', 'emerald');
  };

  const hasData = rawRecords.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar
        datasetName={datasetName}
        datasetType={datasetType}
        geminiKey={geminiKey}
        onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
      />

      {toast && (
        <div className="fixed right-4 bottom-4 z-40 flex max-w-md items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg">
          {toast.tone === 'emerald' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-blue-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* 3-Step Visual Pipeline */}
        <PipelineStepper
          activeStep={activeStep}
          onSelectStep={handleSelectStep}
          hasData={hasData}
          isRemediated={isRemediated}
          recordCount={auditResult.summary.totalRecords}
          errorCount={rawAuditResult.summary.criticalErrorsCount}
          fixesCount={remediationResult?.changeLog?.length || 0}
        />

        {/* Ingestion Panel (Always accessible on Step 1 or compact header CTA on Steps 2/3) */}
        <IngestionPanel
          onLoadDemoDirty={handleLoadDemoDirty}
          onLoadDemoContract={handleLoadDemoContract}
          onFileUpload={handleFileUpload}
          onPasteDocumentText={handlePasteDocumentText}
          uploadError={uploadError}
          documentMetadata={documentMetadata}
          compact={activeStep !== 1}
        />

        {hasData && (
          <>
            {/* Executive KPI Cards */}
            <KpiCards
              auditResult={auditResult}
              remediationResult={remediationResult}
              isRemediated={isRemediated}
            />

            {/* Stage 3 Executive Remediation Summary & Audit Trail */}
            {isRemediated && remediationResult && (
              <RemediationSummary
                remediationResult={remediationResult}
                onExportCSV={handleExportCSV}
                onExportJSON={handleExportJSON}
                onExportReport={handleExportReport}
              />
            )}

            {/* Rule Breakdown Bar */}
            <RuleBreakdownBar auditResult={auditResult} />

            {/* Natural Language Copilot Bar */}
            <CopilotBar
              onAsk={handleAskCopilot}
              response={copilotResponse}
              isLoading={copilotLoading}
              hasGeminiKey={Boolean(geminiKey.trim())}
              onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
              disabled={!hasData}
            />

            {/* Interactive Audit & Remediation Table */}
            <AuditTable
              auditResult={auditResult}
              isRemediated={isRemediated}
              onRemediate={handleRemediate}
              onRevertRaw={handleRevertRaw}
              onExportCSV={handleExportCSV}
              onExportJSON={handleExportJSON}
              onExportReport={handleExportReport}
            />
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div>
            <strong className="font-semibold text-slate-800">DataGuard AI</strong> — Spreadsheet &amp; Document Audit Copilot • Processamento 100% Client-Side
          </div>
          <div>
            Engine Determinística de Data Quality (DQ) + NLQ Analítico &amp; Gemini API
          </div>
        </div>
      </footer>

      <GeminiModal
        isOpen={isGeminiModalOpen}
        onClose={() => setIsGeminiModalOpen(false)}
        apiKey={geminiKey}
        onSaveKey={handleSaveGeminiKey}
      />
    </div>
  );
}
