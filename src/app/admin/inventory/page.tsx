'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Boxes,
  AlertTriangle,
  CheckCircle2,
  Save,
  Search,
  Filter,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Product } from '@/types/product';
import { ProductService } from '@/services/product-service';

const ALL_SIZES = ['39', '40', '41', '42', '43', '44', '45'];

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'soldout'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const load = () => {
      setProducts(ProductService.getAll());
    };
    load();
    const unsub = ProductService.subscribe(load);
    return () => unsub();
  }, []);

  const handleStockUpdate = async (productId: string, sizeName: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const updatedSizes = [...product.sizes];
    const targetIdx = updatedSizes.findIndex((s) => s.size === sizeName);

    if (targetIdx > -1) {
      updatedSizes[targetIdx] = {
        ...updatedSizes[targetIdx],
        stock: Math.max(0, updatedSizes[targetIdx].stock + delta),
      };
    } else if (delta > 0) {
      updatedSizes.push({ size: sizeName, stock: delta });
    }

    setIsSaving(true);
    setActionError(null);
    try {
      await ProductService.update(productId, { sizes: updatedSizes });
      setFeedback(`Stock updated for ${product.name} (EU ${sizeName})`);
      setTimeout(() => setFeedback(null), 2000);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update stock.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDirectStockSet = async (productId: string, sizeName: string, value: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const updatedSizes = [...product.sizes];
    const targetIdx = updatedSizes.findIndex((s) => s.size === sizeName);

    if (targetIdx > -1) {
      updatedSizes[targetIdx] = {
        ...updatedSizes[targetIdx],
        stock: Math.max(0, value),
      };
    } else {
      updatedSizes.push({ size: sizeName, stock: Math.max(0, value) });
    }

    setIsSaving(true);
    setActionError(null);
    try {
      await ProductService.update(productId, { sizes: updatedSizes });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update stock.');
    } finally {
      setIsSaving(false);
    }
  };

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const isLowStock = p.totalStock <= 25 || p.sizes.some((size) => size.stock <= 2);
    const isSoldOut = p.totalStock === 0;
    const matchesStock =
      stockFilter === 'all' ||
      (stockFilter === 'low' && isLowStock && !isSoldOut) ||
      (stockFilter === 'soldout' && isSoldOut);
    return matchesSearch && matchesStock;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Inventory <span className="text-metallic">Matrix</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Real-time size-by-size shoe stock levels with instant inline calibration.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-red-950/80 border border-red-500/40 rounded-xl flex items-center space-x-2 text-xs text-red-300">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-novaro-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by silhouette, SKU, or category..."
            className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver"
          />
        </div>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as 'all' | 'low' | 'soldout')}
          className="w-full sm:w-44 bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver"
        >
          <option value="all">All Stock Levels</option>
          <option value="low">Low Stock</option>
          <option value="soldout">Sold Out</option>
        </select>

        <div className="hidden sm:flex items-center space-x-3 text-xs text-novaro-silver">
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>Optimal (&gt;3)</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>Low Stock (&le;2)</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span>Out of Stock (0)</span>
          </span>
        </div>
      </div>

      {/* Inventory Matrix Table */}
      <div className="rounded-3xl bg-novaro-charcoal/80 border border-novaro-border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-novaro-black/70 border-b border-novaro-border text-novaro-muted font-mono uppercase tracking-wider">
                <th className="py-4 pl-6">Footwear Silhouette</th>
                <th className="py-4 px-3">Category</th>
                {ALL_SIZES.map((sz) => (
                  <th key={sz} className="py-4 px-2 text-center">
                    EU {sz}
                  </th>
                ))}
                <th className="py-4 pr-6 text-right">Total Pairs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-novaro-border/40">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-novaro-black/40 transition-colors">
                  {/* Name & Thumb */}
                  <td className="py-4 pl-6 flex items-center space-x-3">
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-novaro-darkgrey flex-shrink-0 border border-novaro-border">
                      <Image
                        src={p.primaryImage || p.images[0] || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=200&q=80'}
                        alt={p.name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="font-bold text-white hover:underline truncate block max-w-[180px]"
                      >
                        {p.name}
                      </Link>
                      <span className="text-[10px] font-mono text-novaro-muted block">
                        {p.sku}
                      </span>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="py-4 px-3 text-novaro-silver text-[11px]">
                    {p.category}
                  </td>

                  {/* Size Stock Cells */}
                  {ALL_SIZES.map((sz) => {
                    const sizeObj = p.sizes.find((s) => s.size === sz);
                    const stock = sizeObj ? sizeObj.stock : 0;
                    const isZero = stock === 0;
                    const isLow = stock > 0 && stock <= 2;

                    return (
                      <td key={sz} className="py-3 px-1 text-center font-mono">
                        <div
                          className={`inline-flex flex-col items-center justify-center p-1.5 rounded-xl border transition-all ${
                            isZero
                              ? 'bg-red-950/40 border-red-500/30 text-red-400'
                              : isLow
                              ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                              : 'bg-novaro-black/60 border-novaro-border text-white'
                          }`}
                        >
                          <input
                            type="number"
                            min={0}
                            value={stock}
                            onChange={(e) =>
                              void handleDirectStockSet(p.id, sz, Number(e.target.value) || 0)
                            }
                            disabled={isSaving}
                            className="w-9 bg-transparent text-center font-bold text-xs focus:outline-none disabled:opacity-50"
                          />
                          <div className="flex space-x-1 mt-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => void handleStockUpdate(p.id, sz, -1)}
                              disabled={isSaving}
                              className="w-4 h-4 rounded bg-novaro-darkgrey hover:bg-white hover:text-black flex items-center justify-center text-novaro-silver disabled:opacity-50"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleStockUpdate(p.id, sz, 1)}
                              disabled={isSaving}
                              className="w-4 h-4 rounded bg-novaro-darkgrey hover:bg-white hover:text-black flex items-center justify-center text-novaro-silver disabled:opacity-50"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </td>
                    );
                  })}

                  {/* Total */}
                  <td className="py-4 pr-6 text-right font-mono font-bold text-white">
                    {p.totalStock}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
