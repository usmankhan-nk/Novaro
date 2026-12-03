'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileBox, Upload, X } from 'lucide-react';

interface ModelUploadResult {
  modelUrl: string;
  modelPublicId: string | null;
  modelFormat: 'glb' | 'gltf';
}

interface ModelUploaderProps {
  value?: string | null;
  onUploaded: (result: ModelUploadResult) => void;
  disabled?: boolean;
}

const MAX_BYTES = 25 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFormat(file: File): 'glb' | 'gltf' | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.glb')) return 'glb';
  if (name.endsWith('.gltf')) return 'gltf';
  return null;
}

export default function ModelUploader({ value, onUploaded, disabled = false }: ModelUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const validate = (candidate: File): string | null => {
    const format = getFormat(candidate);
    if (!format) return 'Only .glb and .gltf files are supported.';
    if (candidate.size <= 0 || candidate.size > MAX_BYTES) return 'Model file must be between 1 byte and 25 MB.';
    return null;
  };

  const upload = async (candidate: File) => {
    const validationError = validate(candidate);
    if (validationError) {
      setError(validationError);
      setSuccess(null);
      return;
    }

    setIsUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const form = new FormData();
      form.append('file', candidate);
      const response = await fetch('/api/uploads/model', {
        method: 'POST',
        body: form,
        credentials: 'same-origin',
      });
      const payload = (await response.json().catch(() => null)) as
        | (ModelUploadResult & { bytes?: number; contentType?: string; error?: string })
        | { error?: string }
        | null;

      if (!response.ok || !payload || !('modelUrl' in payload)) {
        throw new Error(payload && 'error' in payload && payload.error ? payload.error : 'Upload failed.');
      }

      setFile(candidate);
      setSuccess(`Uploaded ${candidate.name}`);
      onUploaded({
        modelUrl: payload.modelUrl,
        modelPublicId: payload.modelPublicId ?? null,
        modelFormat: payload.modelFormat,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload model.');
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleFileChange = async (files: FileList | null) => {
    const candidate = files?.[0];
    if (!candidate) return;
    setFile(candidate);
    setError(null);
    setSuccess(null);
    await upload(candidate);
  };

  return (
    <div className="space-y-3">
      <div
        onClick={() => !disabled && !isUploading && inputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (disabled || isUploading) return;
          void handleFileChange(event.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
          disabled || isUploading
            ? 'border-novaro-border bg-novaro-black/30 cursor-not-allowed opacity-70'
            : 'border-novaro-border hover:border-novaro-silver/60 bg-novaro-card/40 cursor-pointer'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
          className="hidden"
          disabled={disabled || isUploading}
          onChange={(event) => void handleFileChange(event.target.files)}
        />
        <div className="w-12 h-12 rounded-full bg-novaro-darkgrey border border-novaro-border flex items-center justify-center mx-auto text-novaro-silver mb-3">
          {isUploading ? <Upload className="w-5 h-5 animate-pulse" /> : <FileBox className="w-5 h-5" />}
        </div>
        <p className="text-xs font-semibold text-white uppercase tracking-wider">
          {isUploading ? 'Uploading 3D Model...' : 'Upload or Drop GLB / GLTF'}
        </p>
        <p className="text-[11px] text-novaro-muted mt-1">Accepted formats: .glb, .gltf. Maximum size: 25 MB.</p>
      </div>

      {(file || value) && (
        <div className="p-3 rounded-xl bg-novaro-black/60 border border-novaro-border flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <div className="text-white font-medium truncate">{file?.name || 'Configured model'}</div>
            <div className="text-novaro-muted font-mono truncate">
              {file ? `${formatBytes(file.size)} · ${getFormat(file)?.toUpperCase()}` : value}
            </div>
          </div>
          {file && !isUploading && (
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setSuccess(null);
                setError(null);
              }}
              className="p-1.5 rounded-lg border border-novaro-border text-novaro-muted hover:text-white hover:border-novaro-silver"
              aria-label="Clear selected file"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl flex items-center space-x-2 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && !error && (
        <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}
    </div>
  );
}
