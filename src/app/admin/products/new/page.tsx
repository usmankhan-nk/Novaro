'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Category } from '@/types/category';
import { ProductSizeStock } from '@/types/product';
import { useAuth } from '@/context/AuthContext';
import { ProductService } from '@/services/product-service';
import { CategoryService } from '@/services/category-service';
import { slugify, generateSKU } from '@/lib/utils';
import ImageUploader from '@/components/admin/ImageUploader';
import CategorySelect from '@/components/admin/CategorySelect';

const DEFAULT_SIZES: ProductSizeStock[] = [
  { size: '39', stock: 4 },
  { size: '40', stock: 6 },
  { size: '41', stock: 8 },
  { size: '42', stock: 10 },
  { size: '43', stock: 6 },
  { size: '44', stock: 4 },
  { size: '45', stock: 2 },
];

export default function AdminNewProductPage() {
  const router = useRouter();
  const { isLoading: isAuthLoading, dataMode } = useAuth();
  const isFormReady = !isAuthLoading && dataMode !== 'unconfigured';
  const [categories, setCategories] = useState<Category[]>([]);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [regularPrice, setRegularPrice] = useState<number | ''>(18500);
  const [salePrice, setSalePrice] = useState<number | ''>('');
  const [images, setImages] = useState<string[]>([]);
  const [primaryImage, setPrimaryImage] = useState<string>('');
  const [sizes, setSizes] = useState<ProductSizeStock[]>(DEFAULT_SIZES);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [status, setStatus] = useState<'active' | 'draft'>('active');
  const [materials, setMaterials] = useState('Full-grain Italian Calfskin');
  const [color, setColor] = useState('Obsidian Black / Chrome');
  const [features, setFeatures] = useState<string[]>([
    'Hand-burnished Italian calfskin',
    'Goodyear-welted sole construction',
    'Shock-absorbing ergonomic footbed',
  ]);
  const [newFeatureInput, setNewFeatureInput] = useState('');

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isFormReady) return;

    const loadCategories = () => {
      const cats = CategoryService.getAll();
      setCategories(cats);
      setCategory((current) =>
        cats.length === 0
          ? ''
          : cats.some((item) => item.name === current)
            ? current
            : cats[0].name
      );
    };

    loadCategories();
    return CategoryService.subscribe(loadCategories);
  }, [isFormReady]);

  // Auto-slug generator
  const handleNameChange = (val: string) => {
    setName(val);
    if (!isSlugManual) {
      setSlug(slugify(val));
    }
    if (!sku) {
      setSku(generateSKU(category, val));
    }
  };

  const handleCategoryChange = (value: string) => {
    setCategory(value);
    if (!sku) {
      setSku(generateSKU(value, name));
    }
  };

  const handleGenerateSKU = () => {
    setSku(generateSKU(category, name));
  };

  // Stock per size updater
  const handleStockChange = (sizeKey: string, newStock: number) => {
    setSizes((prev) =>
      prev.map((s) => (s.size === sizeKey ? { ...s, stock: Math.max(0, newStock) } : s))
    );
  };

  const handleAddFeature = () => {
    if (!newFeatureInput.trim()) return;
    setFeatures([...features, newFeatureInput.trim()]);
    setNewFeatureInput('');
  };

  const handleRemoveFeature = (idx: number) => {
    setFeatures(features.filter((_, i) => i !== idx));
  };

  const validate = () => {
    const errs: { [key: string]: string } = {};
    if (!name.trim()) errs.name = 'Product name is required';
    if (!slug.trim()) errs.slug = 'Product slug is required';
    if (!description.trim()) errs.description = 'Description is required';
    if (!category.trim()) errs.category = 'Category must be selected';
    if (!sku.trim()) errs.sku = 'SKU is required';
    if (!regularPrice || Number(regularPrice) <= 0)
      errs.regularPrice = 'Valid regular price is required';
    if (images.length === 0)
      errs.images = 'Please upload at least one product image';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormReady) return;
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors((previous) => ({ ...previous, submit: '' }));
    const matchedCat = categories.find((c) => c.name === category);

    try {
      await ProductService.create({
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        category: category.trim(),
        categoryId: matchedCat?.id,
        images,
        primaryImage: primaryImage || images[0],
        regularPrice: Number(regularPrice),
        salePrice: salePrice ? Number(salePrice) : undefined,
        sizes,
        sku: sku.trim(),
        isFeatured,
        isBestseller,
        isNewArrival,
        status,
        materials,
        color,
        features,
      });
      router.replace('/admin/products');
      router.refresh();
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        submit: error instanceof Error ? error.message : 'The product could not be created.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/products"
          className="inline-flex items-center space-x-2 text-xs uppercase font-mono tracking-widest text-novaro-silver hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </Link>

        <span className="text-xs uppercase font-mono tracking-widest text-novaro-muted">
          New Product Setup
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Add New <span className="text-metallic">Silhouette</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Publish a new footwear design to the local repository and live storefront.
          </p>
        </div>
      </div>

      {!isFormReady && (
        <div className="p-3 rounded-xl border border-novaro-border bg-novaro-charcoal/70 text-xs text-novaro-silver">
          Loading store data...
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8" aria-busy={!isFormReady}>
        {/* Section 1: Basic Information */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">
            1. Core Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. NOVARO Matrix Stealth Sneaker"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
              />
              {errors.name && <p className="text-[11px] text-red-400">{errors.name}</p>}
            </div>

            {/* Slug */}
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center justify-between">
                <span>URL Slug *</span>
                <span className="text-[10px] text-novaro-muted lowercase">/product/{slug || '...'}</span>
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setIsSlugManual(true);
                  setSlug(e.target.value);
                }}
                placeholder="e.g. novaro-matrix-stealth-sneaker"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors font-mono"
              />
              {errors.slug && <p className="text-[11px] text-red-400">{errors.slug}</p>}
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Category *
              </label>
              <CategorySelect
                categories={categories}
                value={category}
                onChange={handleCategoryChange}
              />
              {errors.category && <p className="text-[11px] text-red-400">{errors.category}</p>}
            </div>

            {/* SKU */}
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center justify-between">
                <span>SKU Code *</span>
                <button
                  type="button"
                  onClick={handleGenerateSKU}
                  className="text-[10px] text-novaro-silver hover:text-white flex items-center space-x-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generate</span>
                </button>
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. NOV-LXR-921"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors font-mono uppercase"
              />
              {errors.sku && <p className="text-[11px] text-red-400">{errors.sku}</p>}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
              Product Description *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail the silhouette, materials, sole structure, and urban presence..."
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl p-4 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors resize-none"
            />
            {errors.description && <p className="text-[11px] text-red-400">{errors.description}</p>}
          </div>
        </div>

        {/* Section 2: Image Management */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">
            2. Product Imagery
          </h2>

          <ImageUploader
            images={images}
            primaryImage={primaryImage}
            onChange={(newImgs, newPrimary) => {
              setImages(newImgs);
              setPrimaryImage(newPrimary);
            }}
          />
          {errors.images && <p className="text-[11px] text-red-400">{errors.images}</p>}
        </div>

        {/* Section 3: Pricing & Sizing Stock Matrix */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">
            3. Pricing & Inventory Matrix
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Regular Price */}
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Regular Price (PKR) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="18500"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors font-mono"
              />
              {errors.regularPrice && <p className="text-[11px] text-red-400">{errors.regularPrice}</p>}
            </div>

            {/* Sale Price */}
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center justify-between">
                <span>Sale Price (PKR - Optional)</span>
                <span className="text-[10px] text-emerald-400">Promotional price</span>
              </label>
              <input
                type="number"
                min={0}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="e.g. 15900"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors font-mono"
              />
            </div>
          </div>

          {/* Sizes and Stock Matrix */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Stock Quantity Per Shoe Size (EU)
              </label>
              <span className="text-xs font-mono text-white">
                Total Stock:{' '}
                <strong>
                  {sizes.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0)} pairs
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
              {sizes.map((s) => (
                <div
                  key={s.size}
                  className="p-3 bg-novaro-black/80 border border-novaro-border rounded-xl text-center space-y-1.5"
                >
                  <span className="text-xs font-mono font-bold text-white block">
                    EU {s.size}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={s.stock}
                    onChange={(e) => handleStockChange(s.size, Number(e.target.value) || 0)}
                    className="w-full bg-novaro-darkgrey border border-novaro-border rounded-lg text-center py-1 text-xs font-mono text-white focus:outline-none focus:border-novaro-silver"
                  />
                  <span className="text-[10px] text-novaro-muted block">pairs</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 4: Specifications & Toggles */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">
            4. Specifications & Marketing Toggles
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Materials Description
              </label>
              <input
                type="text"
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                placeholder="Full-grain Italian Calfskin, carbon fiber"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Colorway
              </label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Onyx Black / Metallic Chrome"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
              />
            </div>
          </div>

          {/* Features Tag Input */}
          <div className="space-y-2">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
              Architectural Features
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFeatureInput}
                onChange={(e) => setNewFeatureInput(e.target.value)}
                placeholder="Add high-end feature highlight (e.g. Vibram Arctic Grip outsole)"
                className="flex-1 bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
              />
              <button
                type="button"
                onClick={handleAddFeature}
                className="px-4 py-2 bg-novaro-darkgrey hover:bg-novaro-silver hover:text-black border border-novaro-border rounded-xl text-xs uppercase font-mono text-white transition-all"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {features.map((feat, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-full bg-novaro-black border border-novaro-border text-xs text-novaro-silver flex items-center space-x-2"
                >
                  <span>{feat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(idx)}
                    className="hover:text-red-400"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Marketing Toggles & Status */}
          <div className="pt-4 border-t border-novaro-border/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Featured */}
            <label className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border flex items-center justify-between cursor-pointer hover:border-novaro-silver/50 transition-all">
              <span className="text-xs uppercase font-mono font-medium text-white">
                Featured Product
              </span>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 rounded bg-novaro-charcoal accent-white cursor-pointer"
              />
            </label>

            {/* Bestseller */}
            <label className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border flex items-center justify-between cursor-pointer hover:border-novaro-silver/50 transition-all">
              <span className="text-xs uppercase font-mono font-medium text-white">
                Bestseller
              </span>
              <input
                type="checkbox"
                checked={isBestseller}
                onChange={(e) => setIsBestseller(e.target.checked)}
                className="w-4 h-4 rounded bg-novaro-charcoal accent-white cursor-pointer"
              />
            </label>

            {/* New Arrival */}
            <label className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border flex items-center justify-between cursor-pointer hover:border-novaro-silver/50 transition-all">
              <span className="text-xs uppercase font-mono font-medium text-white">
                New Arrival
              </span>
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
                className="w-4 h-4 rounded bg-novaro-charcoal accent-white cursor-pointer"
              />
            </label>

            {/* Status (Active / Draft) */}
            <div className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border flex items-center justify-between">
              <span className="text-xs uppercase font-mono font-medium text-white">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'draft')}
                className="bg-novaro-charcoal border border-novaro-border rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
              >
                <option value="active">Active (Live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>
          </div>
        </div>

        {errors.submit && (
          <div className="p-3.5 bg-red-950/70 border border-red-500/40 rounded-xl flex items-center space-x-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errors.submit}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-4 pt-4">
          <Link
            href="/admin/products"
            className="px-6 py-3.5 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs uppercase font-mono font-bold text-novaro-silver hover:text-white transition-all"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={isSubmitting || !isFormReady}
            className="px-8 py-3.5 rounded-xl bg-white hover:bg-novaro-silver text-black text-xs uppercase font-bold tracking-[0.2em] transition-all shadow-glow-sm flex items-center space-x-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSubmitting ? 'Saving Product...' : 'Publish Product'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
