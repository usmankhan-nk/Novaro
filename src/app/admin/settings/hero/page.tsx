'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Save, Sparkles } from 'lucide-react';
import { Canvas } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import ModelUploader from '@/components/admin/ModelUploader';
import { apiRequest } from '@/lib/data/store';
import { HeroConfig, HeroLightingPreset, HeroRotationBehavior } from '@/types/hero';

function PreviewModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  const scene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    cloned.position.sub(center);
    cloned.scale.setScalar(2.4 / maxDim);
    return cloned;
  }, [gltf.scene]);
  return <primitive object={scene} />;
}

function HeroPreview({ config }: { config: HeroConfig }) {
  if (!config.modelUrl) {
    return (
      <div className="h-72 rounded-2xl border border-novaro-border bg-novaro-black/60 flex flex-col items-center justify-center text-center px-6">
        <Sparkles className="w-6 h-6 text-novaro-silver mb-3" />
        <p className="text-sm font-semibold text-white uppercase tracking-wider">No Licensed GLB Configured</p>
        <p className="text-xs text-novaro-muted mt-2 max-w-md">
          The storefront currently uses a procedural placeholder so 3D behavior is visible. Upload a licensed GLB/GLTF to replace it.
        </p>
      </div>
    );
  }

  return (
    <div className="h-72 rounded-2xl border border-novaro-border bg-gradient-to-b from-novaro-black to-novaro-charcoal/60 overflow-hidden">
      <Canvas camera={{ position: [0, 0.8, 4.8], fov: 42 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 6, 4]} intensity={2.2} />
        <directionalLight position={[-4, 1, -3]} intensity={1} color="#C0C0C0" />
        <Suspense fallback={null}>
          <PreviewModel url={config.modelUrl} />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default function AdminHeroSettingsPage() {
  const [config, setConfig] = useState<HeroConfig>(DEFAULT_HERO_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<HeroConfig>('/api/admin/hero')
      .then((data) => {
        if (active) setConfig({ ...DEFAULT_HERO_CONFIG, ...data });
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load hero configuration.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setField = <K extends keyof HeroConfig>(key: K, value: HeroConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = { ...config };
      delete (payload as Partial<HeroConfig>).updatedAt;
      const saved = await apiRequest<HeroConfig>('/api/admin/hero', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setConfig({ ...DEFAULT_HERO_CONFIG, ...saved });
      setSuccess('Hero configuration saved and published state updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save hero configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    setError(null);
    setSuccess(null);
    try {
      const restored = await apiRequest<HeroConfig>('/api/admin/hero/restore', { method: 'POST' });
      setConfig({ ...DEFAULT_HERO_CONFIG, ...restored });
      setSuccess('Hero configuration restored to defaults.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore hero configuration.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Homepage <span className="text-metallic">Hero 3D</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Storefront Settings → Homepage Hero. Manage the 3D hero model, motion, lighting, and publish state.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRestore}
            disabled={loading || saving || restoring}
            className="px-4 py-2 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs font-mono text-novaro-silver hover:text-white flex items-center space-x-1.5 disabled:opacity-50"
          >
            {restoring ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            <span>Restore Default</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || saving || restoring}
            className="px-4 py-2 rounded-xl bg-white hover:bg-novaro-silver text-black text-xs uppercase font-bold tracking-wider flex items-center space-x-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save &amp; Publish</span>
          </button>
        </div>
      </div>

      {!config.modelUrl && (
        <div className="p-4 bg-amber-950/40 border border-amber-500/40 rounded-2xl text-xs text-amber-200 space-y-1">
          <p className="font-semibold uppercase tracking-wider">Licensed 3D model required</p>
          <p>
            No licensed GLB/GLTF is configured. The storefront shows an honest procedural placeholder. Upload a licensed model here or place one in managed storage via this uploader; the saved `modelUrl` will be used by the homepage hero.
          </p>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-950/70 border border-red-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-950/70 border border-emerald-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">Model Preview</h2>
            {loading ? (
              <div className="h-72 rounded-2xl border border-novaro-border bg-novaro-black/60 flex items-center justify-center text-novaro-silver text-xs">
                <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading configuration...
              </div>
            ) : (
              <HeroPreview config={config} />
            )}
            <p className="text-[11px] text-novaro-muted font-mono break-all">
              Current model: {config.modelUrl || 'None (procedural placeholder)'}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">Upload / Replace Model</h2>
            <ModelUploader
              value={config.modelUrl}
              disabled={loading || saving || restoring}
              onUploaded={(result) => {
                setConfig((prev) => ({
                  ...prev,
                  modelUrl: result.modelUrl,
                  modelPublicId: result.modelPublicId,
                  modelFormat: result.modelFormat,
                }));
                setError(null);
                setSuccess('Model uploaded. Save & Publish to apply it to the storefront.');
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">Hero Controls</h2>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border cursor-pointer">
            <span className="text-xs uppercase font-mono text-white">Enable 3D Sneaker</span>
            <input type="checkbox" checked={config.enabled} onChange={(e) => setField('enabled', e.target.checked)} className="w-4 h-4 accent-white" />
          </label>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border cursor-pointer">
            <span className="text-xs uppercase font-mono text-white">Published</span>
            <input type="checkbox" checked={config.published} onChange={(e) => setField('published', e.target.checked)} className="w-4 h-4 accent-white" />
          </label>

          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Rotation Behavior</label>
            <select
              value={config.rotationBehavior}
              onChange={(e) => setField('rotationBehavior', e.target.value as HeroRotationBehavior)}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
            >
              <option value="continuous">Continuous</option>
              <option value="alternate">Alternate</option>
              <option value="drag-only">Drag Only</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Rotation Speed</label>
              <span className="text-[11px] font-mono text-white">{config.rotationSpeed.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1.5}
              step={0.05}
              value={config.rotationSpeed}
              onChange={(e) => setField('rotationSpeed', Number(e.target.value))}
              className="w-full accent-white"
            />
          </div>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border cursor-pointer">
            <span className="text-xs uppercase font-mono text-white">Mouse Interaction</span>
            <input type="checkbox" checked={config.mouseInteraction} onChange={(e) => setField('mouseInteraction', e.target.checked)} className="w-4 h-4 accent-white" />
          </label>

          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Lighting Preset</label>
            <select
              value={config.lightingPreset}
              onChange={(e) => setField('lightingPreset', e.target.value as HeroLightingPreset)}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
            >
              <option value="studio">Studio</option>
              <option value="cool">Cool</option>
              <option value="warm">Warm</option>
            </select>
          </div>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border cursor-pointer">
            <span className="text-xs uppercase font-mono text-white">Mobile Optimization</span>
            <input type="checkbox" checked={config.mobileOptimized} onChange={(e) => setField('mobileOptimized', e.target.checked)} className="w-4 h-4 accent-white" />
          </label>
        </div>
      </div>
    </div>
  );
}
