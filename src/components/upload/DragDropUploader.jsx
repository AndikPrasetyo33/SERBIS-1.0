// ====================================================================
// SERBIS - DRAG AND DROP FILE UPLOADER
// ====================================================================
import React, { useRef, useState, useCallback } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  FileArchive,
  Image as ImageIcon,
  Presentation,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB, ALLOWED_EXTENSIONS } from '../../lib/constants';
import { formatFileSize, getFileExtension } from '../../utils/formatters';

export function DragDropUploader({
  files = [],
  onFilesChange,
  uploadProgress = null,
  disabled = false,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const inputRef = useRef(null);

  // Helper to determine file icon based on extension
  const getFileIcon = (filename) => {
    const ext = getFileExtension(filename);
    if (['jpg', 'jpeg', 'png'].includes(ext)) {
      return <ImageIcon className="w-5 h-5 text-sky-500 shrink-0" />;
    }
    if (['xls', 'xlsx'].includes(ext)) {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-500 shrink-0" />;
    }
    if (['ppt', 'pptx'].includes(ext)) {
      return <Presentation className="w-5 h-5 text-orange-500 shrink-0" />;
    }
    if (['zip'].includes(ext)) {
      return <FileArchive className="w-5 h-5 text-purple-500 shrink-0" />;
    }
    return <FileText className="w-5 h-5 text-brand-600 shrink-0" />;
  };

  // Validate and add selected files
  const handleAddFiles = useCallback(
    (newFileList) => {
      setErrorMessage('');
      const validFiles = [];
      const errors = [];

      Array.from(newFileList).forEach((file) => {
        // Size validation
        if (file.size > MAX_FILE_SIZE_BYTES) {
          errors.push(`"${file.name}" melebihi batas maksimal ${MAX_FILE_SIZE_MB}MB.`);
          return;
        }

        // Extension validation
        const ext = getFileExtension(file.name);
        if (!ALLOWED_EXTENSIONS.includes(ext)) {
          errors.push(`Format file .${ext} pada "${file.name}" tidak didukung.`);
          return;
        }

        // Check if duplicate already in array
        const isDuplicate = files.some(
          (f) => f.name === file.name && f.size === file.size
        );
        if (!isDuplicate) {
          validFiles.push(file);
        }
      });

      if (errors.length > 0) {
        setErrorMessage(errors.join(' '));
      }

      if (validFiles.length > 0) {
        onFilesChange([...files, ...validFiles]);
      }
    },
    [files, onFilesChange]
  );

  // Drag and drop event handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleAddFiles(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleAddFiles(e.target.files);
      // Reset input value so same file can be re-selected if deleted
      e.target.value = '';
    }
  };

  const handleRemoveFile = (indexToRemove) => {
    onFilesChange(files.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="w-full space-y-4">
      {/* Upload Drop Zone */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center p-8 sm:p-10 text-center rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer ${
          disabled
            ? 'bg-slate-100 border-slate-300 opacity-60 cursor-not-allowed'
            : isDragOver
            ? 'border-brand-500 bg-brand-50/70 scale-[1.01] shadow-md ring-4 ring-brand-100'
            : 'border-slate-300 hover:border-brand-400 bg-slate-50/50 hover:bg-slate-50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          disabled={disabled}
          onChange={handleInputChange}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.zip"
          className="hidden"
        />

        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition ${
            isDragOver ? 'bg-brand-500 text-white shadow-lg' : 'bg-brand-100 text-brand-600'
          }`}
        >
          <UploadCloud className="w-8 h-8" />
        </div>

        <p className="text-base font-semibold text-slate-800 mb-1">
          Seret dan lepaskan file di sini
        </p>
        <p className="text-sm text-brand-600 font-medium hover:underline mb-3">
          atau klik untuk memilih file dari perangkat
        </p>

        <p className="text-xs text-slate-500 max-w-md leading-relaxed">
          Mendukung dokumen PDF, Word (DOC, DOCX), Excel (XLS, XLSX), PowerPoint (PPT, PPTX), Gambar (JPG, PNG), dan ZIP. Maksimal {MAX_FILE_SIZE_MB}MB per file.
        </p>
      </div>

      {/* Error Message Alert */}
      {errorMessage && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <span className="flex-1">{errorMessage}</span>
        </div>
      )}

      {/* Upload Progress Bar if active */}
      {uploadProgress !== null && uploadProgress >= 0 && (
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5">
              <UploadCloud className="w-4 h-4 text-brand-600 animate-bounce" />
              Mengunggah file ke Supabase Storage...
            </span>
            <span>{Math.round(uploadProgress)}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-brand-600 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Selected Files Staging List */}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              File Dipilih ({files.length})
            </h4>
            {!disabled && (
              <button
                type="button"
                onClick={() => onFilesChange([])}
                className="text-xs text-rose-600 hover:text-rose-700 font-medium transition"
              >
                Hapus Semua
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between p-3 sm:px-4 hover:bg-slate-50 transition gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {getFileIcon(file.name)}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {file.name}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span className="uppercase font-mono">
                        {getFileExtension(file.name)}
                      </span>
                    </div>
                  </div>
                </div>

                {!disabled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(idx);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition shrink-0"
                    title="Hapus file ini"
                    aria-label={`Hapus ${file.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

