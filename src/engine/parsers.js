/**
 * Parsers 100% client-side para CSV, JSON e documentos de texto (Notas Fiscais / Contratos .txt)
 */

export function parseCurrencyNumber(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;

  let str = String(raw).trim();
  if (!str) return null;

  // Remove currency symbols and spaces
  str = str.replace(/R\$/gi, '').replace(/\s+/g, '');

  // Handle Brazilian format (e.g. "1.250,50") vs US format (e.g. "1,250.50")
  const hasComma = str.includes(',');
  const hasDot = str.includes('.');

  if (hasComma && hasDot) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      // BR format: 1.250,50
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,250.50
      str = str.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Only comma: assume decimal separator (e.g. 1250,50)
    str = str.replace(',', '.');
  }

  const num = Number(str);
  return Number.isFinite(num) ? num : null;
}

function detectDelimiter(firstLine) {
  const semicolons = (firstLine.match(/;/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  const tabs = (firstLine.match(/\t/g) || []).length;
  if (tabs > semicolons && tabs > commas) return '\t';
  return semicolons > commas ? ';' : ',';
}

export function parseCSV(text) {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const firstNewLine = cleaned.indexOf('\n');
  const firstLine = firstNewLine === -1 ? cleaned : cleaned.slice(0, firstNewLine);
  const delimiter = detectDelimiter(firstLine);

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const nextChar = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => String(cell).trim() !== ''));
  if (nonEmptyRows.length < 2) return [];

  const headers = nonEmptyRows[0].map((h, idx) => String(h).trim() || `coluna_${idx + 1}`);

  return nonEmptyRows.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = cells[idx] !== undefined ? cells[idx] : '';
    });
    return obj;
  });
}

export function parseJSON(text) {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];
  const parsed = JSON.parse(cleaned);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object') {
    for (const key of ['data', 'records', 'registros', 'items', 'notas', 'lancamentos', 'rows']) {
      if (Array.isArray(parsed[key])) return parsed[key];
    }
    return [parsed];
  }
  return [];
}

/**
 * Extrai registros estruturados e metadados de textos de Notas Fiscais e Contratos (.txt)
 */
export function parseDocumentText(text) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const metadata = {
    contrato: null,
    contratante: null,
    clausulas: [],
  };

  const records = [];

  for (const line of lines) {
    if (/contrato\s*(n[º°o]?|:)/i.test(line) && !line.includes('| Fornecedor:')) {
      metadata.contrato = line;
    }
    if (/contratante:/i.test(line)) {
      metadata.contratante = line;
    }
    if (/^cl[aá]usula/i.test(line)) {
      metadata.clausulas.push(line);
    }

    // Structured pipe-separated NF lines (e.g. NF-2026-9101 | Fornecedor: ... | Total: R$ ...)
    if (line.includes('|') && /(NF|NFS|FAT|INV|DOC|Total|Valor)/i.test(line)) {
      const parts = line.split('|').map((p) => p.trim());
      const rec = {
        nota_fiscal: '',
        fornecedor: '',
        cnpj: '',
        categoria: 'Serviços Contratados',
        centro_custo: 'Operações',
        data_emissao: '',
        data_vencimento: '',
        quantidade: 1,
        valor_unitario: null,
        desconto: 0,
        impostos: 0,
        valor_total: null,
        status: 'Extraído (.txt)',
      };

      for (const part of parts) {
        const kvMatch = part.match(/^([^:]+):\s*(.*)$/);
        if (!kvMatch) {
          if (/^(NF|NFS|FAT|INV|DOC)[-_\s]?\w+/i.test(part) && !rec.nota_fiscal) {
            rec.nota_fiscal = part;
          }
          continue;
        }
        const key = kvMatch[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const val = kvMatch[2].trim();

        if (key.includes('nota') || key === 'nf' || key === 'id') rec.nota_fiscal = val;
        else if (key.includes('fornecedor') || key.includes('prestador') || key.includes('razao')) rec.fornecedor = val;
        else if (key.includes('cnpj') || key.includes('cpf')) rec.cnpj = val;
        else if (key.includes('categoria') || key.includes('servico')) rec.categoria = val || 'Serviços Contratados';
        else if (key.includes('centro')) rec.centro_custo = val;
        else if (key.includes('emissao') || key === 'data') rec.data_emissao = val;
        else if (key.includes('vencimento')) rec.data_vencimento = val;
        else if (key.includes('qtd') || key.includes('quant')) rec.quantidade = parseCurrencyNumber(val) ?? 1;
        else if (key.includes('unit')) rec.valor_unitario = parseCurrencyNumber(val);
        else if (key.includes('desc')) rec.desconto = parseCurrencyNumber(val) ?? 0;
        else if (key.includes('impost') || key.includes('tribut')) rec.impostos = parseCurrencyNumber(val) ?? 0;
        else if (key.includes('total') || key.includes('valor')) rec.valor_total = parseCurrencyNumber(val);
      }

      if (rec.nota_fiscal || rec.valor_total !== null || rec.fornecedor) {
        if (rec.valor_unitario === null && rec.valor_total !== null) {
          rec.valor_unitario = rec.valor_total;
        }
        records.push(rec);
      }
    }
  }

  // Fallback for generic unstructured invoices/contracts with R$ amounts or CNPJs
  if (records.length === 0) {
    const cnpjMatch = text.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
    const dateMatches = text.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\b/g) || [];
    const moneyMatches = text.match(/R\$\s*-?[\d.,]+/gi) || [];

    if (moneyMatches.length > 0) {
      moneyMatches.forEach((moneyStr, idx) => {
        const val = parseCurrencyNumber(moneyStr);
        records.push({
          nota_fiscal: `DOC-TXT-${String(idx + 1).padStart(3, '0')}`,
          fornecedor: metadata.contratante
            ? metadata.contratante.replace(/contratante:/i, '').split('|')[0].trim()
            : 'Fornecedor Extraído do Documento',
          cnpj: cnpjMatch ? cnpjMatch[0] : '',
          categoria: 'Documento Contratual',
          centro_custo: 'Financeiro',
          data_emissao: dateMatches[0] || '',
          data_vencimento: dateMatches[1] || dateMatches[0] || '',
          quantidade: 1,
          valor_unitario: val,
          desconto: 0,
          impostos: 0,
          valor_total: val,
          status: 'Extraído (.txt)',
        });
      });
    }
  }

  return { records, metadata };
}

const COLUMN_ALIASES = {
  nota_fiscal: ['nota_fiscal', 'nf', 'numero_nf', 'invoice', 'invoice_id', 'id', 'codigo', 'documento', 'doc_id', 'lancamento'],
  fornecedor: ['fornecedor', 'supplier', 'vendor', 'empresa', 'razao_social', 'cliente', 'beneficiario', 'prestador', 'nome'],
  cnpj: ['cnpj', 'cpf_cnpj', 'documento_fiscal', 'tax_id', 'cnpj_fornecedor'],
  categoria: ['categoria', 'category', 'tipo', 'natureza', 'plano_contas', 'rubrica'],
  centro_custo: ['centro_custo', 'centro_de_custo', 'cost_center', 'departamento', 'area', 'unidade'],
  data_emissao: ['data_emissao', 'emissao', 'data', 'date', 'issue_date', 'competencia'],
  data_vencimento: ['data_vencimento', 'vencimento', 'due_date', 'pagamento', 'data_pagamento'],
  quantidade: ['quantidade', 'qtd', 'qty', 'quantity', 'unidades'],
  valor_unitario: ['valor_unitario', 'preco_unitario', 'unit_price', 'vl_unitario', 'preco'],
  desconto: ['desconto', 'discount', 'abatimento'],
  impostos: ['impostos', 'imposto', 'tax', 'taxes', 'tributos', 'iss', 'icms'],
  valor_total: ['valor_total', 'total', 'valor', 'amount', 'valor_liquido', 'vl_total', 'price', 'net_amount'],
  status: ['status', 'situacao', 'estado'],
};

function normalizeKey(key) {
  return String(key)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function normalizeRecords(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) return [];

  return rawRows.map((row, index) => {
    const normalizedMap = {};
    Object.entries(row).forEach(([k, v]) => {
      normalizedMap[normalizeKey(k)] = v;
    });

    const pick = (canonicalField) => {
      const aliases = COLUMN_ALIASES[canonicalField] || [canonicalField];
      for (const alias of aliases) {
        if (normalizedMap[alias] !== undefined) {
          return normalizedMap[alias];
        }
      }
      return undefined;
    };

    const rawQtd = pick('quantidade');
    const rawUnit = pick('valor_unitario');
    const rawDesc = pick('desconto');
    const rawImp = pick('impostos');
    const rawTotal = pick('valor_total');

    const quantidade = rawQtd !== undefined && rawQtd !== '' ? parseCurrencyNumber(rawQtd) : null;
    const valor_unitario = rawUnit !== undefined && rawUnit !== '' ? parseCurrencyNumber(rawUnit) : null;
    const desconto = rawDesc !== undefined && rawDesc !== '' ? (parseCurrencyNumber(rawDesc) ?? 0) : 0;
    const impostos = rawImp !== undefined && rawImp !== '' ? (parseCurrencyNumber(rawImp) ?? 0) : 0;
    const valor_total = rawTotal !== undefined && rawTotal !== '' ? parseCurrencyNumber(rawTotal) : null;

    return {
      _rowId: `ROW-${String(index + 1).padStart(3, '0')}`,
      _originalIndex: index + 1,
      nota_fiscal: pick('nota_fiscal') !== undefined ? String(pick('nota_fiscal')) : `REG-${String(index + 1).padStart(4, '0')}`,
      fornecedor: pick('fornecedor') !== undefined ? String(pick('fornecedor')) : '',
      cnpj: pick('cnpj') !== undefined ? String(pick('cnpj')) : '',
      categoria: pick('categoria') !== undefined && String(pick('categoria')).trim() ? String(pick('categoria')).trim() : 'Geral',
      centro_custo: pick('centro_custo') !== undefined ? String(pick('centro_custo')) : '',
      data_emissao: pick('data_emissao') !== undefined ? String(pick('data_emissao')).trim() : '',
      data_vencimento: pick('data_vencimento') !== undefined ? String(pick('data_vencimento')).trim() : '',
      quantidade,
      valor_unitario,
      desconto,
      impostos,
      valor_total,
      _rawTotalText: rawTotal !== undefined ? String(rawTotal) : '',
      status: pick('status') !== undefined && String(pick('status')).trim() ? String(pick('status')).trim() : 'Pendente',
    };
  });
}

export async function parseUploadedFile(file) {
  const text = await file.text();
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'json') {
    const raw = parseJSON(text);
    return {
      fileName: file.name,
      fileType: 'JSON',
      rawText: text,
      records: normalizeRecords(raw),
      metadata: null,
    };
  }

  if (ext === 'txt') {
    const { records, metadata } = parseDocumentText(text);
    return {
      fileName: file.name,
      fileType: 'TXT (Documento Fiscal / Contrato)',
      rawText: text,
      records: normalizeRecords(records),
      metadata,
    };
  }

  // Default CSV
  const raw = parseCSV(text);
  return {
    fileName: file.name,
    fileType: 'CSV',
    rawText: text,
    records: normalizeRecords(raw),
    metadata: null,
  };
}
