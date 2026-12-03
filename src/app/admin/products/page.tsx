'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  PlusCircle,
  Search,
  Filter,
  Edit2,
  Trash2,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Product } from '@/types/product';
import { Category } from '@/types/category';
import { ProductService } from '@/services/product-service';
import { CategoryService } from '@/services/category-service';
import { formatPKR, formatDate } from '@/lib/utils';
import { useModalDismiss } from '@/hooks/useModalDismiss';

export default function AdminProductsListPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc' | 'stock-asc' | 'name-asc'>('newest');

  // Deletion modal state
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const handleDeleteModalBackdrop = useModalDismiss(Boolean(productToDelete), () => setProductToDelete(null));

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    const load = () => {
      setProducts(ProductService.getAll());
      setCategories(CategoryService.getAll());
    };
    load();
    const unsubP = ProductService.subscribe(load);
    const unsubC = CategoryService.subscribe(load);
    return () => {
      unsubP();
      unsubC();
    };
  }, []);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (categoryFilter !== 'all') {
      result = result.filter(
        (p) =>
          p.category.toLowerCase() === categoryFilter.toLowerCase() ||
          p.categoryId === categoryFilter
      );
    }

    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => (a.salePrice ?? a.regularPrice) - (b.salePrice ?? b.regularPrice));
        break;
      case 'price-desc':
        result.sort((a, b) => (b.salePrice ?? b.regularPrice) - (a.salePrice ?? a.regularPrice));
        break;
      case 'stock-asc':
        result.sort((a, b) => a.totalStock - b.totalStock);
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'newest':
      default:
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }

    return result;
  }, [products, categoryFilter, statusFilter, searchQuery, sortBy]);

  // Paginated slice
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleToggleStatus = async (product: Product) => {
    const nextStatus = product.status === 'active' ? 'draft' : 'active';
    setIsSaving(true);
    setActionError(null);
    try {
      await ProductService.update(product.id, { status: nextStatus });
      setAlertMessage(`"${product.name}" is now ${nextStatus}.`);
      setTimeout(() => setAlertMessage(null), 3000);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update the product status.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      const ok = await ProductService.delete(productToDelete.id);
      if (!ok) {
        setActionError('The product could not be found.');
        return;
      }
      setAlertMessage(`"${productToDelete.name}" was permanently removed.`);
      setTimeout(() => setAlertMessage(null), 3000);
      setProductToDelete(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not delete the product.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Product <span className="text-metallic">Management</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Complete inventory CRUD operations synchronized live with storefront.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="px-4 py-2.5 rounded-xl bg-white hover:bg-novaro-silver text-black font-bold text-xs uppercase tracking-wider transition-all shadow-glow-sm flex items-center space-x-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New Product</span>
        </Link>
      </div>

      {/* Success Notification Alert */}
      {alertMessage && (
        <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{alertMessage}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 bg-red-950/80 border border-red-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-red-300">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filters & Search Control Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border shadow-lg space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-novaro-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name, SKU, or keyword..."
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
            />
          </div>

          {/* Category Filter */}
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="draft">Draft Only</option>
            </select>
          </div>

          {/* Sorting */}
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            >
              <option value="newest">Newest First</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="stock-asc">Stock: Low to High</option>
              <option value="name-asc">Name (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Table */}
      <div className="rounded-3xl bg-novaro-charcoal/80 border border-novaro-border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-novaro-black/60 border-b border-novaro-border text-novaro-muted font-mono uppercase tracking-wider">
                <th className="py-3.5 pl-6">Product</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Price (PKR)</th>
                <th className="py-3.5 px-4">Sizes & Stock</th>
                <th className="py-3.5 px-4">Badges</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Added Date</th>
                <th className="py-3.5 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-novaro-border/40">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-novaro-muted">
                    No footwear products match the selected criteria.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => {
                  const hasDiscount = p.salePrice && p.salePrice < p.regularPrice;
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-novaro-black/40 transition-colors"
                    >
                      {/* Product Thumbnail & Details */}
                      <td className="py-4 pl-6">
                        <div className="flex items-center space-x-3">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-novaro-darkgrey flex-shrink-0 border border-novaro-border">
                            <Image
                              src={
                                p.primaryImage ||
                                p.images[0] ||
                                'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=200&q=80'
                              }
                              alt={p.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-white block truncate max-w-[200px]">
                              {p.name}
                            </span>
                            <span className="text-[10px] font-mono text-novaro-muted block truncate">
                              SKU: {p.sku}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-4 text-novaro-silver">
                        {p.category}
                      </td>

                      {/* Price */}
                      <td className="py-4 px-4 font-mono">
                        <span className="font-bold text-white block">
                          {formatPKR(p.salePrice ?? p.regularPrice)}
                        </span>
                        {hasDiscount && (
                          <span className="text-[10px] text-novaro-muted line-through block">
                            {formatPKR(p.regularPrice)}
                          </span>
                        )}
                      </td>

                      {/* Stock Details */}
                      <td className="py-4 px-4 font-mono">
                        <span
                          className={`font-bold block ${
                            p.totalStock <= 15 ? 'text-amber-400' : 'text-white'
                          }`}
                        >
                          {p.totalStock} pairs
                        </span>
                        <span className="text-[10px] text-novaro-muted block">
                          {p.sizes.length} size variations
                        </span>
                      </td>

                      {/* Badges */}
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[140px]">
                          {p.isFeatured && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] uppercase font-bold bg-white text-black">
                              Featured
                            </span>
                          )}
                          {p.isBestseller && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] uppercase font-bold bg-novaro-darkgrey border border-novaro-border text-white">
                              Best
                            </span>
                          )}
                          {p.isNewArrival && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] uppercase font-bold bg-novaro-darkgrey border border-novaro-border text-emerald-400">
                              New
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                            p.status === 'active'
                              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                              : 'bg-novaro-darkgrey border-novaro-border text-novaro-muted'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      {/* Created Date */}
                      <td className="py-4 px-4 font-mono text-[11px] text-novaro-muted">
                        {formatDate(p.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 pr-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(p)}
                            disabled={isSaving}
                            className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title={p.status === 'active' ? 'Unpublish Product' : 'Publish Product'}
                          >
                            {p.status === 'active' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>

                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => setProductToDelete(p)}
                            className="p-2 rounded-lg border border-novaro-border hover:border-red-500/60 text-novaro-muted hover:text-red-400 transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 bg-novaro-black/40 border-t border-novaro-border flex items-center justify-between text-xs text-novaro-silver">
            <span>
              Page <strong className="text-white">{currentPage}</strong> of{' '}
              <strong className="text-white">{totalPages}</strong> ({filteredProducts.length} items)
            </span>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal Dialog */}
      {productToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={handleDeleteModalBackdrop}
        >
          <div className="bg-novaro-charcoal border border-novaro-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-950/80 border border-red-500/40 flex items-center justify-center text-red-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-white uppercase tracking-tight">
                Confirm Product Deletion
              </h3>
              <p className="text-xs text-novaro-silver/80 leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <strong className="text-white">{productToDelete.name}</strong>?
                This action immediately removes the design from the local repository and the public storefront.
              </p>
            </div>

            {actionError && (
              <div className="p-3 bg-red-950/70 border border-red-500/40 rounded-xl text-xs text-red-300">
                {actionError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-3">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs uppercase font-mono font-bold text-novaro-silver hover:text-white transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void confirmDelete()}
                className="py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs uppercase font-mono font-bold transition-all shadow-lg"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
