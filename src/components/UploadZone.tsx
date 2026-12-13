import React, { useRef, useState } from 'react';
import { FileSpreadsheet, UploadCloud, X } from 'lucide-react';
import { cn, formatBytes } from '@/src/lib/utils';
import { Button } from '@/src/components/ui/button';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  selectedFile: { name: string; size: number } | null;
  onClearFile?: () => void;
  disabled?: boolean;
}

export function UploadZone({
  onFileSelected,
  selectedFile,
  onClearFile,
  disabled = false,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    const file = files[0];
    onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={cn(
        'soc-card relative flex flex-col items-center justify-center border-2 border-dashed px-6 py-12 text-center transition-all duration-200',
        isDragging
          ? 'border-cyan-400 bg-cyan-500/8 shadow-[0_0_32px_-8px_rgba(34,211,238,0.35)]'
          : 'border-slate-300 dark:border-[#1E2A44] hover:border-cyan-500/50',
        disabled && 'pointer-events-none opacity-60'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        aria-label="Upload CSV network traffic file"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {selectedFile ? (
        <div className="flex flex-col items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
            <FileSpreadsheet className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {selectedFile.name}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatBytes(selectedFile.size)}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              Choose different file
            </Button>
            {onClearFile ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearFile}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-600 dark:border-[#1E2A44] dark:bg-slate-800/70 dark:text-cyan-400">
            <UploadCloud className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Drag and drop a UNSW-NB15 CSV file here
          </p>
          <p className="mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Supports large captures — flows are validated in-browser and streamed to the model in batches of 1,000 rows.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-5"
            onClick={() => inputRef.current?.click()}
          >
            Browse CSV file
          </Button>
        </div>
      )}
    </div>
  );
}
