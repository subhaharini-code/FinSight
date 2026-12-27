import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton } from '../common/MotionPrimitives.jsx';
import {
  buildSampleCsvTemplate,
  parseAndValidateFinancialCsv,
} from '../../utils/csvParser.js';

export function CsvImportModal({ open, onClose, existingCompanies, onImportRows }) {
  const fileRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState(null);

  const reset = () => {
    setFileName('');
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleClose = () => {
    reset();
    onClose?.();
  };

  const processFile = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setFileName(file.name);
      setResult({
        fatalError: 'Unsupported file type. Please upload a valid .csv file.',
        rows: [],
        summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
      });
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      const parsed = parseAndValidateFinancialCsv(text, existingCompanies);
      setResult(parsed);
    };
    reader.onerror = () => {
      setResult({
        fatalError: 'Could not read the selected file. Please try again.',
        rows: [],
        summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
      });
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    processFile(file);
  };

  const handleDownloadTemplate = () => {
    const csv = buildSampleCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finsight_financial_import_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    if (!result || result.summary.valid === 0) return;
    const validRows = result.rows.filter((r) => r.status === 'valid');
    onImportRows?.(validRows);
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Financial Data via CSV"
      subtitle="Upload a CSV file with annual corporate financials. Rows are validated and previewed before import."
      icon={Upload}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Drop zone & template button */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all ${
            dragActive
              ? 'border-copper-500 bg-copper-50'
              : 'border-sand-dark/80 bg-ivory-200/45 hover:border-copper-400'
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => processFile(e.target.files?.[0])}
            className="hidden"
          />

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600 mb-3">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-espresso">
            {fileName ? `Selected: ${fileName}` : 'Drag and drop your CSV file here'}
          </p>
          <p className="text-xs text-taupe mt-1">
            Supports Company Name, Industry, Financial Year, and all 14 annual financial metrics (₹ Cr)
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <ActionButton onClick={() => fileRef.current?.click()} className="text-xs py-2">
              <Upload className="h-3.5 w-3.5" />
              {fileName ? 'Choose Another File' : 'Select CSV File'}
            </ActionButton>
            <ActionButton
              variant="secondary"
              onClick={handleDownloadTemplate}
              className="text-xs py-2"
            >
              <Download className="h-3.5 w-3.5" />
              Download Sample Template
            </ActionButton>
          </div>
        </div>

        {/* Fatal error banner */}
        {result?.fatalError && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-terracotta-soft border border-terracotta-border p-4 text-xs sm:text-sm font-semibold text-terracotta">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{result.fatalError}</span>
          </div>
        )}

        {/* Validation Summary + Preview Table */}
        {result && !result.fatalError && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-ivory-200/80 border border-sand px-3.5 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">Total Rows</p>
                <p className="text-lg font-extrabold text-espresso tabular-nums">{result.summary.total}</p>
              </div>
              <div className="rounded-xl bg-sage-soft border border-sage-border px-3.5 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-sage">Ready to Import</p>
                <p className="text-lg font-extrabold text-sage tabular-nums">{result.summary.valid}</p>
              </div>
              <div className="rounded-xl bg-ochre-soft border border-ochre-border px-3.5 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ochre">Duplicates</p>
                <p className="text-lg font-extrabold text-ochre tabular-nums">{result.summary.duplicates}</p>
              </div>
              <div className="rounded-xl bg-terracotta-soft border border-terracotta-border px-3.5 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-terracotta">Invalid Rows</p>
                <p className="text-lg font-extrabold text-terracotta tabular-nums">{result.summary.invalid}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-sand overflow-hidden">
              <div className="overflow-x-auto max-h-[280px]">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead className="sticky top-0 bg-ivory-200 border-b border-sand text-[10.5px] font-bold uppercase tracking-wider text-taupe">
                    <tr>
                      <th className="py-2.5 px-3">Row</th>
                      <th className="py-2.5 px-3">Company</th>
                      <th className="py-2.5 px-3">FY</th>
                      <th className="py-2.5 px-3 text-right">Revenue</th>
                      <th className="py-2.5 px-3 text-right">EBITDA</th>
                      <th className="py-2.5 px-3">Status &amp; Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-300 text-xs">
                    {result.rows.map((row) => (
                      <tr
                        key={`${row.rowNumber}-${row.companyName}-${row.year}`}
                        className={
                          row.status === 'invalid'
                            ? 'bg-terracotta-soft/45'
                            : row.status === 'duplicate'
                            ? 'bg-ochre-soft/45'
                            : 'bg-ivory-50'
                        }
                      >
                        <td className="py-2.5 px-3 tabular-nums text-taupe">#{row.rowNumber}</td>
                        <td className="py-2.5 px-3 font-semibold text-espresso">
                          {row.companyName || '—'}
                          {!row.matchedExisting && row.status === 'valid' && (
                            <span className="ml-1.5 rounded bg-copper-100 px-1.5 py-0.5 text-[9.5px] font-bold text-copper-800">
                              New
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-espresso-700 font-medium">
                          {row.year || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-espresso">
                          {row.record.revenue !== undefined ? `₹${row.record.revenue}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-espresso">
                          {row.record.ebitda !== undefined ? `₹${row.record.ebitda}` : '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          {row.status === 'valid' && (
                            <span className="inline-flex items-center gap-1 text-sage font-bold">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                            </span>
                          )}
                          {row.status === 'duplicate' && (
                            <span className="text-ochre font-semibold">
                              {row.warnings.join(' ')}
                            </span>
                          )}
                          {row.status === 'invalid' && (
                            <span className="text-terracotta font-semibold">
                              {row.errors.join(' ')}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-ivory-300">
          <p className="text-xs text-taupe">
            Only <strong className="text-sage">valid, non-duplicate rows</strong> will be imported into localStorage.
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <ActionButton variant="secondary" onClick={handleClose}>
              Cancel
            </ActionButton>
            <ActionButton
              onClick={handleConfirmImport}
              disabled={!result || result.summary.valid === 0}
              className={!result || result.summary.valid === 0 ? 'opacity-50 pointer-events-none' : ''}
            >
              Import {result?.summary?.valid || 0} Valid Row(s)
            </ActionButton>
          </div>
        </div>
      </div>
    </Modal>
  );
}

