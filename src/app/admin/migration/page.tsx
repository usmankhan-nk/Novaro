'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Database, Download, Loader2, UploadCloud } from 'lucide-react';
import { apiRequest } from '@/lib/data/store';
import { StorageService } from '@/services/storage-service';

type LegacyState = {
  products: unknown[];
  categories: unknown[];
  settings: Record<string, unknown> | null;
  orders: unknown[];
};

type MigrationCounts = {
  products: number;
  categories: number;
  settings: number;
  orders: number;
  hero: number;
};

const LEGACY_KEYS = {
  products: 'novaro_products_data',
  categories: 'novaro_categories_data',
  settings: 'novaro_store_settings',
  orders: 'novaro_orders_data',
} as const;

function readLegacy(): LegacyState {
  const products = StorageService.getItem<unknown>(LEGACY_KEYS.products, []);
  const categories = StorageService.getItem<unknown>(LEGACY_KEYS.categories, []);
  const settings = StorageService.getItem<unknown>(LEGACY_KEYS.settings, null);
  const orders = StorageService.getItem<unknown>(LEGACY_KEYS.orders, []);

  return {
    products: Array.isArray(products) ? products : [],
    categories: Array.isArray(categories) ? categories : [],
    settings: settings && typeof settings === 'object' && !Array.isArray(settings) ? (settings as Record<string, unknown>) : null,
    orders: Array.isArray(orders) ? orders : [],
  };
}

export default function AdminMigrationPage() {
  const [legacy, setLegacy] = useState<LegacyState>(() => readLegacy());
  const [counts, setCounts] = useState<MigrationCounts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const summary = useMemo(
    () => [
      { label: 'Products', value: legacy.products.length },
      { label: 'Categories', value: legacy.categories.length },
      { label: 'Settings', value: legacy.settings ? 1 : 0 },
      { label: 'Orders', value: legacy.orders.length },
    ],
    [legacy]
  );

  const refresh = () => {
    setLegacy(readLegacy());
    setError(null);
    setSuccess(null);
  };

  const exportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      ...legacy,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `novaro-legacy-backup-${Date.now()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setSuccess('Legacy backup exported.');
    setError(null);
  };

  const migrate = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        products: legacy.products,
        categories: legacy.categories,
        settings: legacy.settings,
        orders: legacy.orders,
        options: { products: true, categories: true, settings: true, orders: true, hero: false },
      };
      const result = await apiRequest<{ success: boolean; counts: MigrationCounts }>('/api/migrate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCounts(result.counts);
      setSuccess('Migration request completed. Existing cloud records were skipped; local legacy data was not deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Migration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Data <span className="text-metallic">Migration</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">Import legacy browser storage into cloud collections. No automatic migration runs on page load.</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="px-4 py-2 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs font-mono text-novaro-silver hover:text-white self-start sm:self-auto"
        >
          Refresh Counts
        </button>
      </div>

      <div className="p-4 bg-amber-950/40 border border-amber-500/40 rounded-2xl text-xs text-amber-200 space-y-1">
        <p className="font-semibold uppercase tracking-wider">Migration safety</p>
        <p>Migration skips existing cloud records and does not delete local legacy data. Export a backup before importing.</p>
      </div>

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summary.map((item) => (
          <div key={item.label} className="p-5 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border">
            <div className="text-[11px] uppercase font-mono tracking-wider text-novaro-muted">{item.label}</div>
            <div className="text-2xl font-black text-white mt-2">{item.value}</div>
          </div>
        ))}
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3 flex items-center space-x-2">
          <Database className="w-4 h-4 text-novaro-silver" />
          <span>Legacy localStorage Keys</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono text-novaro-silver">
          {Object.values(LEGACY_KEYS).map((key) => (
            <div key={key} className="px-3 py-2 rounded-xl bg-novaro-black/60 border border-novaro-border">{key}</div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={exportBackup}
            className="px-5 py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-xs uppercase font-bold tracking-wider flex items-center justify-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>
          <button
            type="button"
            onClick={migrate}
            disabled={loading}
            className="px-5 py-3 rounded-xl bg-white hover:bg-novaro-silver text-black text-xs uppercase font-bold tracking-wider flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            <span>{loading ? 'Migrating...' : 'Import / Migrate'}</span>
          </button>
        </div>
      </div>

      {counts && (
        <div className="p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Migration Result</h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {Object.entries(counts).map(([key, value]) => (
              <div key={key} className="p-3 rounded-xl bg-novaro-black/60 border border-novaro-border">
                <div className="text-novaro-muted uppercase font-mono">{key}</div>
                <div className="text-white font-bold text-lg mt-1">{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
