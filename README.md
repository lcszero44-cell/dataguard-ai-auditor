# DataGuard AI — Spreadsheet & Document Audit Copilot

> **Aplicação ao vivo (GitHub Pages):** [https://lcszero44-cell.github.io/dataguard-ai-auditor/](https://lcszero44-cell.github.io/dataguard-ai-auditor/)

Plataforma executiva de **Operações de Dados (Data Ops & Financial QA)** executada **100% no navegador (Zero Data Leakage)**. Recebe planilhas `.csv`, payloads `.json` ou textos de notas fiscais e contratos `.txt`, executa auditoria determinística de regras financeiras e cadastrais, saneia os dados automaticamente com trilha completa de auditoria e permite consultas analíticas em linguagem natural (motor analítico local + suporte opcional à **Google Gemini API**).

---

## Principais Funcionalidades

- **Ingestão Multiformato 100% Client-Side**
  - Upload drag-and-drop de arquivos `.csv` (detecção automática de separador `,`, `;` ou tabulação + suporte a formato monetário brasileiro `R$ 1.250,00`), `.json` (arrays ou objetos encapsulados) e `.txt` (extração estruturada de Notas Fiscais, CNPJs, datas, valores e cláusulas contratuais).
  - Botão de teste instantâneo **"Carregar Base Suja de Demonstração (25 Registros com Erros)"** e extração em 1 clique de documento fiscal/contrato `.txt`.
- **Pipeline Visual em 3 Etapas**
  1. **1. Ingestão Bruta** — Normalização de esquema com mapeamento automático de colunas (PT-BR e EN) e leitura de metadados documentais.
  2. **2. Auditoria & Regras de Qualidade** — Diagnóstico linha a linha com mapa de exposição financeira e destaque visual em vermelho para linhas críticas.
  3. **3. Base Saneada & Exportação** — Auto-correção determinística, comparativo executivo *Antes vs. Depois*, trilha de auditoria (`changelog`) e exportação limpa.
- **Indicadores Executivos (KPIs)**
  - **Total de Registros** (volume íntegro vs. bloqueado e duplicidades eliminadas).
  - **Erros Críticos Detectados** (separa bloqueios críticos de avisos fiscais).
  - **Risco / Divergência Financeira (R$)** (soma exata de pagamentos em duplicidade, sobrepreços, diferenças de cálculo e sinais invertidos).
  - **Score de Qualidade dos Dados (0% a 100%)** ponderado em 4 dimensões: **Completude**, **Unicidade**, **Validade Cadastral/Temporal** e **Acurácia Financeira**.
- **Tabela Interativa de Auditoria & Auto-Saneamento**
  - Filtros rápidos por tipo de erro, busca instantânea e expansão de memória de cálculo (`Quantidade × Unitário - Desconto + Impostos = Esperado vs. Registrado`).
  - Botão **"Sanear Base Automaticamente"** e exportação em **"CSV Limpo"** (UTF-8 BOM pronto para Excel), **JSON Saneado** e **Relatório Executivo (.md)**.
- **DataGuard Copilot (Consulta em Linguagem Natural)**
  - Motor analítico determinístico local que responde instantaneamente perguntas sobre risco total, notas duplicadas, ranking de fornecedores, centros de custo, datas inválidas, ticket médio e busca por NF específica.
  - Suporte opcional à **Google Gemini 2.5 Flash API** via chave de sessão no navegador para pareceres narrativos executivos, com fallback automático para o motor local.

---

## Arquitetura de Saneamento de Dados

```text
┌─────────────────────────┐
│  1. INGESTÃO BRUTA      │  CSV (RFC-4180 / BR ';') │ JSON │ TXT (NFS-e / Contratos)
│  src/engine/parsers.js  │  Normalização de schema + limpeza de moeda (R$)
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│  2. MOTOR DE AUDITORIA  │  6 Regras Determinísticas de Data Quality:
│  auditEngine.js         │  • DUPLICATE_RECORD (Unicidade de NF)
│                         │  • CALC_DIVERGENCE / NEGATIVE_VALUE (Conciliação fiscal)
│                         │  • INVALID_DATE (Calendário estrito + Vencimento < Emissão)
│                         │  • MISSING_FIELD (Campos obrigatórios nulos)
│                         │  • INVALID_DOCUMENT (Validação e máscara de CNPJ/CPF)
│                         │  • FORMAT_HYGIENE (Normalização de razão social)
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│  3. AUTO-SANEAMENTO     │  • Deduplicação mantendo o lançamento primário
│  remediateDataset()     │  • Recálculo fiscal determinístico da divergência
│                         │  • Recuperação de fornecedor via cruzamento de CNPJ
│                         │  • Mapeamento de Centro de Custo por matriz de categoria
│                         │  • Reparo de datas inválidas (ISO) e política D+30
│                         │  • Trava de governança (PENDENTE_AUDITORIA) p/ CNPJ inválido
│                         │  • Trilha completa (Antes -> Depois) + Export CSV/JSON/MD
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│  COPILOT ANALÍTICO      │  NLQ Local (agregações, rankings, busca) + Gemini 2.5 Flash
│  src/engine/nlqEngine.js│  (opcional via API Key client-side)
└─────────────────────────┘
```

---

## Stack Tecnológica

- **Frontend:** React 19 + Vite 8
- **Estilização:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Ícones:** Lucide React
- **Processamento & Exportação:** Motores JavaScript puros 100% client-side (zero backend, zero envio de planilhas sensíveis a terceiros)
- **IA Opcional:** Google Gemini API (`gemini-2.5-flash`)
- **CI/CD & Hospedagem:** GitHub Actions + GitHub Pages (`actions/deploy-pages@v4`)

---

## Executando Localmente

```bash
# 1. Clone o repositório
git clone https://github.com/lcszero44-cell/dataguard-ai-auditor.git
cd dataguard-ai-auditor

# 2. Instale as dependências
npm install

# 3. Inicie o servidor de desenvolvimento
npm run dev

# 4. Gere o build de produção
npm run build
```

---

## Licença

Distribuído sob licença MIT. Desenvolvido com foco em Governança de Dados, Controladoria Financeira e Engenharia de Software Front-end Sênior.
