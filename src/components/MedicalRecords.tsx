import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  FileText,
  Upload,
  Search,
  CheckCircle2,
  User,
  Calendar,
  Eye,
  Download,
  Trash2,
  X,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { MedicalRecord } from '../types';

// PDF rendering library loads only when a PDF is opened.
const PdfDocumentView = lazy(() =>
  import('./PdfDocumentView').then((m) => ({ default: m.PdfDocumentView }))
);

interface UploadMeta {
  title: string;
  category: MedicalRecord['category'];
  provider: string;
  date: string;
}

interface MedicalRecordsProps {
  records: MedicalRecord[];
  onUploadRecord: (file: File, meta: UploadMeta) => Promise<MedicalRecord>;
  onDeleteRecord: (recordId: string) => Promise<void>;
  onOpenRecordFile: (record: MedicalRecord, download?: boolean) => Promise<void>;
  onLoadRecordFile: (record: MedicalRecord) => Promise<Blob>;
  userRole: 'patient' | 'caregiver';
}

interface ViewerState {
  record: MedicalRecord;
  url: string;
  kind: 'pdf' | 'image' | 'other';
}

const CATEGORIES: MedicalRecord['category'][] = [
  'Lab Report',
  'Prescription',
  'Cardiology',
  'Imaging',
  'Clinical Summary',
  'Vaccination',
];

const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'];
const MAX_FILE_BYTES = 50 * 1024 * 1024;

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function validateFile(file: File): string | null {
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return 'Only PDF, JPG, PNG, DOC and DOCX files are supported.';
  }
  if (file.size === 0) return 'The selected file is empty.';
  if (file.size > MAX_FILE_BYTES) return 'File is larger than 50MB.';
  return null;
}

function guessCategory(name: string): MedicalRecord['category'] {
  const lower = name.toLowerCase();
  if (lower.includes('prescrip') || lower.includes('rx')) return 'Prescription';
  if (lower.includes('ecg') || lower.includes('echo') || lower.includes('heart') || lower.includes('cardio')) return 'Cardiology';
  if (lower.includes('mri') || lower.includes('ct ') || lower.includes('x-ray') || lower.includes('xray') || lower.includes('scan') || lower.includes('ultrasound')) return 'Imaging';
  if (lower.includes('discharge') || lower.includes('summary')) return 'Clinical Summary';
  if (lower.includes('vaccin') || lower.includes('immun')) return 'Vaccination';
  return 'Lab Report';
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isoToLabel(iso: string): string {
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const MedicalRecords: React.FC<MedicalRecordsProps> = ({
  records,
  onUploadRecord,
  onDeleteRecord,
  onOpenRecordFile,
  onLoadRecordFile,
  userRole,
}) => {
  const isPatient = userRole === 'patient';
  const [selectedRecordId, setSelectedRecordId] = useState<string>(records[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Pending upload form
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<MedicalRecord['category']>('Lab Report');
  const [uploadProvider, setUploadProvider] = useState('');
  const [uploadDate, setUploadDate] = useState(todayIso());
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // File actions + delete confirm
  const [fileAction, setFileAction] = useState<'view' | 'download' | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewer, setViewer] = useState<ViewerState | null>(null);

  const selectedRecord = records.find(r => r.id === selectedRecordId) || records[0];

  // Close the in-app viewer with Escape and free the file URL when it closes.
  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewer]);

  useEffect(() => {
    return () => {
      if (viewer) URL.revokeObjectURL(viewer.url);
    };
  }, [viewer]);

  const filteredRecords = records.filter(r => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = (r.title || '').toLowerCase().includes(q) ||
                          (r.doctor || '').toLowerCase().includes(q) ||
                          (r.hospital || '').toLowerCase().includes(q);
    const matchesCategory = categoryFilter === 'All' || r.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const selectRecord = (id: string) => {
    setSelectedRecordId(id);
    setConfirmDelete(false);
    setFileError(null);
  };

  const prepareFile = (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadSuccess(null);
    const problem = validateFile(file);
    if (problem) {
      setUploadError(problem);
      setPendingFile(null);
      return;
    }
    setPendingFile(file);
    setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
    setUploadCategory(guessCategory(file.name));
    setUploadDate(todayIso());
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    prepareFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!isPatient || isUploading) return;
    prepareFile(e.dataTransfer.files?.[0]);
  };

  const cancelUpload = () => {
    if (isUploading) return;
    setPendingFile(null);
    setUploadError(null);
    setUploadProvider('');
  };

  const startUpload = async () => {
    if (!pendingFile || isUploading) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const rec = await onUploadRecord(pendingFile, {
        title: uploadTitle.trim() || pendingFile.name.replace(/\.[^/.]+$/, ''),
        category: uploadCategory,
        provider: uploadProvider.trim() || 'Patient Upload',
        date: isoToLabel(uploadDate),
      });
      setSelectedRecordId(rec.id);
      setConfirmDelete(false);
      setFileError(null);
      setPendingFile(null);
      setUploadProvider('');
      setUploadSuccess(`"${rec.title}" uploaded and saved to your records.`);
      setTimeout(() => setUploadSuccess(null), 5000);
    } catch (err: any) {
      setUploadError(err?.message || 'Could not upload the file. Try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const kindFor = (record: MedicalRecord, blob: Blob): ViewerState['kind'] => {
    const mime = (record.mimeType || blob.type || '').toLowerCase();
    const name = (record.fileName || '').toLowerCase();
    if (mime.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
    if (mime.startsWith('image/') || /\.(png|jpe?g)$/.test(name)) return 'image';
    return 'other';
  };

  const closeViewer = () => {
    setViewer((current) => {
      if (current) URL.revokeObjectURL(current.url);
      return null;
    });
  };

  const handleViewFile = async () => {
    if (!selectedRecord) return;
    setFileError(null);
    setFileAction('view');
    try {
      const blob = await onLoadRecordFile(selectedRecord);
      const url = URL.createObjectURL(blob);
      setViewer({ record: selectedRecord, url, kind: kindFor(selectedRecord, blob) });
    } catch (err: any) {
      setFileError(err?.message || 'Could not open the file.');
    } finally {
      setFileAction(null);
    }
  };

  const handleDownloadFile = async () => {
    if (!selectedRecord) return;
    setFileError(null);
    setFileAction('download');
    try {
      await onOpenRecordFile(selectedRecord, true);
    } catch (err: any) {
      setFileError(err?.message || 'Could not open the file.');
    } finally {
      setFileAction(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedRecord || isDeleting) return;
    setIsDeleting(true);
    setFileError(null);
    try {
      await onDeleteRecord(selectedRecord.id);
      setConfirmDelete(false);
    } catch (err: any) {
      setFileError(err?.message || 'Could not delete the record.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">Medical Records</h1>
            {!isPatient && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                Read only
              </span>
            )}
          </div>
          <p className="text-sm text-[#343B38]/70 mt-1">
            {isPatient
              ? 'Upload reports, open them anytime, and keep your care team in the loop.'
              : "Review the patient's reports and uploaded documents."}
          </p>
        </div>

        {isPatient && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <input
                type="file"
                id="file-upload-input"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                onChange={handleFileInput}
              />
              <label
                htmlFor="file-upload-input"
                className="cursor-pointer px-4 py-2.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Document</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {uploadSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {uploadError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <X className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Upload area: patient only */}
      {isPatient && (
        <div className="space-y-4">
          <label
            htmlFor="file-upload-input"
            onDragOver={(e) => {
              e.preventDefault();
              if (!isUploading) setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            className={`block cursor-pointer p-8 rounded-3xl border-2 border-dashed transition-all text-center group ${
              isDragOver
                ? 'border-[#8BC43F] bg-[#F7F9F4]'
                : 'border-gray-300 hover:border-[#8BC43F] bg-[#F7F9F4]/60 hover:bg-[#F7F9F4]'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-white text-[#3E754B] border border-gray-200 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform shadow-xs">
              <Upload className="w-5 h-5 text-[#3E754B]" />
            </div>
            <p className="text-sm font-bold text-[#17324D]">
              Click or drag a medical report, lab PDF, or prescription here
            </p>
            <p className="text-xs text-[#343B38]/70 mt-1 max-w-md mx-auto">
              PDF, JPG, PNG, DOC or DOCX, up to 50MB. The file is stored with your records. You and your linked caregivers can open it.
            </p>
          </label>

          {pendingFile && (
            <div className="p-5 rounded-3xl bg-white border border-[#8BC43F]/40 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F7F9F4] text-[#3E754B] border border-gray-200 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#17324D] truncate">{pendingFile.name}</p>
                    <p className="text-xs text-gray-500">{formatSize(pendingFile.size)} • Ready to upload</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={cancelUpload}
                  disabled={isUploading}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  aria-label="Remove selected file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="upload-title" className="text-[11px] font-bold text-[#17324D] uppercase tracking-wider">
                    Document title
                  </label>
                  <input
                    id="upload-title"
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Complete Blood Count"
                    disabled={isUploading}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs text-[#17324D] placeholder-gray-400 focus:outline-none focus:border-[#8BC43F] disabled:bg-gray-50"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="upload-category" className="text-[11px] font-bold text-[#17324D] uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    id="upload-category"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as MedicalRecord['category'])}
                    disabled={isUploading}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs text-[#17324D] focus:outline-none focus:border-[#8BC43F] disabled:bg-gray-50"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="upload-provider" className="text-[11px] font-bold text-[#17324D] uppercase tracking-wider">
                    Doctor or lab (optional)
                  </label>
                  <input
                    id="upload-provider"
                    type="text"
                    value={uploadProvider}
                    onChange={(e) => setUploadProvider(e.target.value)}
                    placeholder="e.g. City Diagnostics"
                    disabled={isUploading}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs text-[#17324D] placeholder-gray-400 focus:outline-none focus:border-[#8BC43F] disabled:bg-gray-50"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="upload-date" className="text-[11px] font-bold text-[#17324D] uppercase tracking-wider">
                    Report date
                  </label>
                  <input
                    id="upload-date"
                    type="date"
                    value={uploadDate}
                    onChange={(e) => setUploadDate(e.target.value)}
                    disabled={isUploading}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs text-[#17324D] focus:outline-none focus:border-[#8BC43F] disabled:bg-gray-50"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={cancelUpload}
                  disabled={isUploading}
                  className="px-4 py-2.5 rounded-full text-xs font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={startUpload}
                  disabled={isUploading}
                  className="px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-[#8BC43F] hover:bg-[#7cb435] shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload file</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Records list */}
        <div className="lg:col-span-7 space-y-4">

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by test, physician, or clinic..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white rounded-xl border border-gray-200 text-xs text-[#17324D] placeholder-gray-400 focus:outline-none focus:border-[#8BC43F]"
              />
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#17324D] text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredRecords.length === 0 && (
            <div className="p-8 rounded-3xl bg-white border border-gray-100 text-center text-sm text-gray-400">
              No records found.
            </div>
          )}

          <div className="space-y-2.5">
            {filteredRecords.map((record) => {
              const isSelected = record.id === selectedRecord?.id;
              return (
                <div
                  key={record.id}
                  onClick={() => selectRecord(record.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-white border-[#8BC43F] shadow-sm ring-1 ring-[#8BC43F]/30'
                      : 'bg-white border-gray-200/80 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-[#8BC43F] text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <FileText className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-sm font-bold text-[#17324D] truncate">{record.title}</p>
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-medium bg-[#F7F9F4] text-[#3E754B] border border-gray-200 shrink-0">
                          {record.category}
                        </span>
                      </div>
                      <p className="text-xs text-[#343B38]/70 truncate">
                        {record.doctor} • {record.hospital}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-gray-400">
                        <span>{record.date}</span>
                        <span>•</span>
                        <span>{record.fileSize}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                      record.status === 'Pending Review'
                        ? 'bg-amber-50 text-amber-700'
                        : record.status === 'Critical Flag'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {record.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Preview */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-gray-200/80 shadow-xs space-y-5 lg:sticky lg:top-28">
          {selectedRecord ? (
            <>
              <div className="border-b border-gray-100 pb-4 space-y-2">
                <span className="text-xs font-bold text-[#3E754B] uppercase tracking-wider">
                  {selectedRecord.category} Details
                </span>

                <h2 className="text-xl font-bold text-[#17324D] break-words">{selectedRecord.title}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-500 pt-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{selectedRecord.doctor}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{selectedRecord.date}</span>
                  </div>
                </div>
              </div>

              {selectedRecord.hasFile && (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-white border border-gray-200 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#F7F9F4] text-[#3E754B] border border-gray-200 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#17324D] truncate">{selectedRecord.fileName || selectedRecord.title}</p>
                      <p className="text-[11px] text-gray-500">{selectedRecord.fileSize}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleViewFile}
                      disabled={fileAction !== null}
                      className="flex-1 min-w-[110px] px-3 py-2.5 rounded-full text-xs font-semibold text-white bg-[#17324D] hover:bg-[#204566] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      {fileAction === 'view' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>View file</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadFile}
                      disabled={fileAction !== null}
                      className="flex-1 min-w-[110px] px-3 py-2.5 rounded-full text-xs font-semibold text-[#17324D] bg-white border border-gray-200 hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      {fileAction === 'download' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              )}

              {fileError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {fileError}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[#F7F9F4] border border-[#8BC43F]/20 space-y-2">
                <div className="text-xs font-bold text-[#17324D]">Summary</div>
                <p className="text-xs text-[#343B38]/85 leading-relaxed break-words">
                  {selectedRecord.summary}
                </p>
              </div>

              {selectedRecord.aiInsights && selectedRecord.aiInsights.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Notes & Insights
                  </p>
                  <div className="space-y-2">
                    {selectedRecord.aiInsights.map((insight, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-[#343B38]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#8BC43F] shrink-0 mt-0.5" />
                        <span>{insight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedRecord.findings && selectedRecord.findings.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Lab Values
                  </p>
                  <div className="border border-gray-100 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-gray-50 text-gray-500 font-semibold border-b border-gray-100">
                        <tr>
                          <th className="py-2 px-3">Test</th>
                          <th className="py-2 px-3">Result</th>
                          <th className="py-2 px-3">Reference</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {selectedRecord.findings.map((f, i) => (
                          <tr key={i} className="hover:bg-gray-50/50">
                            <td className="py-2 px-3 font-medium text-[#17324D]">{f.testName}</td>
                            <td className={`py-2 px-3 font-semibold ${
                              f.status === 'Elevated' ? 'text-amber-600' : 'text-[#3E754B]'
                            }`}>
                              {f.result}
                            </td>
                            <td className="py-2 px-3 text-gray-400">{f.reference}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {isPatient && (
                <div className="pt-3 border-t border-gray-100">
                  {confirmDelete ? (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <p className="text-xs text-red-700 font-medium flex-1">
                        Delete this record{selectedRecord.hasFile ? ' and its file' : ''}?
                      </p>
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          disabled={isDeleting}
                          className="px-3 py-2 rounded-full text-xs font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Keep
                        </button>
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={isDeleting}
                          className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-red-600 hover:bg-red-700 flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete record</span>
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-gray-400">
              <Eye className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Select a document from the list to view details.</p>
            </div>
          )}
        </div>

      </div>

      {/* In-app document viewer */}
      {viewer && (
        <div
          className="fixed inset-0 z-[80] bg-[#17324D]/60 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing ${viewer.record.title}`}
          onClick={closeViewer}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-5xl h-[92vh] sm:h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-gray-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F7F9F4] text-[#3E754B] border border-gray-200 hidden sm:flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17324D] truncate">{viewer.record.title}</p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {viewer.record.fileName || viewer.record.title} • {viewer.record.fileSize}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  disabled={fileAction !== null}
                  className="px-3 py-2 rounded-full text-xs font-semibold text-[#17324D] bg-white border border-gray-200 hover:bg-gray-50 transition-colors flex items-center gap-1.5 disabled:opacity-60"
                >
                  {fileAction === 'download' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.open(viewer.url, '_blank', 'noopener,noreferrer')}
                  className="p-2 rounded-full text-[#17324D] bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                  aria-label="Open in new tab"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={closeViewer}
                  className="p-2 rounded-full text-white bg-[#17324D] hover:bg-[#204566] transition-colors"
                  aria-label="Close viewer"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-[#F7F9F4]/60">
              {viewer.kind === 'pdf' && (
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center gap-2 py-10 text-xs text-gray-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Loading document...</span>
                    </div>
                  }
                >
                  <PdfDocumentView url={viewer.url} title={viewer.record.title} />
                </Suspense>
              )}
              {viewer.kind === 'image' && (
                <div className="w-full h-full overflow-auto flex items-center justify-center p-4">
                  <img
                    src={viewer.url}
                    alt={viewer.record.title}
                    className="max-w-full max-h-full object-contain rounded-xl shadow-xs bg-white"
                  />
                </div>
              )}
              {viewer.kind === 'other' && (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white text-[#3E754B] border border-gray-200 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <p className="text-sm font-bold text-[#17324D]">This file type cannot be shown inside the page</p>
                    <p className="text-xs text-[#343B38]/70">
                      Word documents open in Microsoft Word or Google Docs. Download the file to read it.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadFile}
                    disabled={fileAction !== null}
                    className="px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-[#8BC43F] hover:bg-[#7cb435] transition-colors flex items-center gap-2 disabled:opacity-60"
                  >
                    {fileAction === 'download' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    <span>Download file</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
