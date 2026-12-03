'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { Upload, X, Star, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { uploadCloudImage } from '@/services/storage-service';

interface ImageUploaderProps {
  images: string[];
  primaryImage: string;
  onChange: (images: string[], primaryImage: string) => void;
}

interface UploadProgress {
  current: number;
  total: number;
  percent: number;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function ImageUploader({ images, primaryImage, onChange }: ImageUploaderProps) {
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef(images);
  const primaryImageRef = useRef(primaryImage);
  imagesRef.current = images;
  primaryImageRef.current = primaryImage;

  const addError = (message: string) => {
    setError((previous) => (previous ? `${previous} ${message}` : message));
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setIsUploading(true);
    setProgress(null);

    const newImages: string[] = [];

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];

      if (!ALLOWED_TYPES.includes(file.type)) {
        addError(`"${file.name}" has an unsupported format. Please upload JPG, PNG, WEBP, or AVIF.`);
        continue;
      }

      if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
        addError(`"${file.name}" must be between 1 byte and 5MB (${(file.size / (1024 * 1024)).toFixed(1)}MB).`);
        continue;
      }

      try {
        const uploaded = await uploadCloudImage(file, (percent) => {
          setProgress({ current: index + 1, total: files.length, percent });
        });
        newImages.push(uploaded.secureUrl);
      } catch (uploadError) {
        addError(uploadError instanceof Error ? uploadError.message : `Failed to upload "${file.name}".`);
      }
    }

    if (newImages.length > 0) {
      const combined = [...imagesRef.current, ...newImages];
      onChange(combined, primaryImageRef.current || combined[0]);
    }

    setIsUploading(false);
    setProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddUrl = (event: React.FormEvent) => {
    event.preventDefault();
    if (!urlInput.trim()) return;

    if (!urlInput.startsWith('http://') && !urlInput.startsWith('https://')) {
      setError('Please provide a valid URL starting with http:// or https://');
      return;
    }

    const updated = [...images, urlInput.trim()];
    onChange(updated, primaryImage || updated[0]);
    setUrlInput('');
    setError(null);
  };

  const handleRemove = (index: number) => {
    const toRemove = images[index];
    const filtered = images.filter((_, itemIndex) => itemIndex !== index);
    const newPrimary = primaryImage === toRemove ? filtered[0] || '' : primaryImage;
    onChange(filtered, newPrimary);
  };

  const handleSetPrimary = (imageUrl: string) => {
    onChange(images, imageUrl);
  };

  const uploadLabel = isUploading
    ? `Uploading ${progress?.current ?? 1} of ${progress?.total ?? 1} to Cloudinary${progress ? ` · ${progress.percent}%` : ''}`
    : 'Click to Upload or Drag and Drop';

  return (
    <div className="space-y-4">
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void handleFiles(event.dataTransfer.files);
        }}
        className="border-2 border-dashed border-novaro-border hover:border-novaro-silver/60 rounded-2xl p-6 sm:p-8 text-center bg-novaro-card/40 cursor-pointer transition-all group"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => void handleFiles(event.target.files)}
          className="hidden"
        />

        <div className="w-12 h-12 rounded-full bg-novaro-darkgrey border border-novaro-border flex items-center justify-center mx-auto text-novaro-silver group-hover:text-white group-hover:scale-110 transition-all mb-3">
          <Upload className="w-5 h-5" />
        </div>

        <p className="text-xs font-semibold text-white uppercase tracking-wider">{uploadLabel}</p>
        <p className="text-[11px] text-novaro-muted mt-1">
          Supports JPG, PNG, WEBP, and AVIF up to 5MB (Stored securely in Cloudinary)
        </p>
        {progress && (
          <div className="mx-auto mt-3 h-1 w-48 bg-novaro-black rounded-full overflow-hidden border border-novaro-border">
            <div className="h-full bg-novaro-silver transition-all" style={{ width: `${progress.percent}%` }} />
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="w-4 h-4 text-novaro-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            value={urlInput}
            onChange={(event) => setUrlInput(event.target.value)}
            placeholder="Or enter direct image URL (e.g. Unsplash footwear link)"
            className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-4 py-2 bg-novaro-charcoal hover:bg-novaro-white hover:text-black border border-novaro-border text-xs uppercase font-mono font-medium rounded-xl text-novaro-silver transition-all"
        >
          Add URL
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl flex items-center space-x-2 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {images.length > 0 && (
        <div className="space-y-2 pt-2">
          <span className="text-xs uppercase font-mono tracking-wider text-novaro-silver block">
            Product Gallery ({images.length} Image{images.length === 1 ? '' : 's'})
          </span>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((image, index) => {
              const isPrimary = image === primaryImage || (!primaryImage && index === 0);
              return (
                <div
                  key={`${image}-${index}`}
                  className={`group relative aspect-square rounded-xl overflow-hidden border-2 bg-novaro-black ${
                    isPrimary ? 'border-white shadow-glow-sm' : 'border-novaro-border'
                  }`}
                >
                  <Image
                    src={image}
                    alt={`Product preview ${index + 1}`}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />

                  {isPrimary && (
                    <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-white text-black font-bold text-[9px] uppercase tracking-wider flex items-center space-x-1 shadow-md">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      <span>Primary</span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2 z-20">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemove(index)}
                        className="w-7 h-7 rounded-lg bg-red-900/80 hover:bg-red-700 text-white flex items-center justify-center transition-colors"
                        title="Remove Image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(image)}
                        className="w-full py-1.5 rounded-lg bg-white/90 hover:bg-white text-black text-[10px] uppercase font-bold tracking-wider transition-colors flex items-center justify-center space-x-1"
                      >
                        <Star className="w-3 h-3" />
                        <span>Set Primary</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
