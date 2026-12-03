'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  AlertCircle,
} from 'lucide-react';
import { Category } from '@/types/category';
import { Product, ProductSizeStock } from '@/types/product';
import { useAuth } from '@/context/AuthContext';
import { ProductService } from '@/services/product-service';
import { CategoryService } from '@/services/category-service';
import ImageUploader from '@/components/admin/ImageUploader';
import CategorySelect from '@/components/admin/CategorySelect';

export default function AdminEditProductPage() {
  const params = useParams();
  const router = useRouter();
  const { isLoading: isAuthLoading, dataMode } = useAuth();
  const isFormReady = !isAuthLoading && dataMode !== 'unconfigured';
  const hasLoadedProduct = useRef(false);
  const id = params?.id as string;

  const [categories, setCategories] = useState<Category[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [regularPrice, setRegularPrice] = useState<number | ''>('');
  const [salePrice, setSalePrice] = useState<number | ''>('');
  const [images, setImages] = useState<string[]>([]);
  const [primaryImage, setPrimaryImage] = useState<string>('');
  const [sizes, setSizes] = useState<ProductSizeStock[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [status, setStatus] = useState<'active' | 'draft'>('active');
  const [materials, setMaterials] = useState('');
  const [color, setColor] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeatureInput, setNewFeatureInput] = useState('');

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    hasLoadedProduct.current = false;
    setIsLoading(true);
  }, [id]);

  useEffect(() => {
    if (!isFormReady) return;

    const loadCategories = () => setCategories(CategoryService.getAll());
    loadCategories();
    const unsubscribeCategories = CategoryService.subscribe(loadCategories);

    if (!id) {
      setIsLoading(false);
      return unsubscribeCategories;
    }

    const loadProduct = () => {
      const item = ProductService.getById(id);
      if (!item) return;

      if (!hasLoadedProduct.current) {
        setName(item.name);
        setSlug(item.slug);
        setDescription(item.description);
        setCategory(item.category);
        setSku(item.sku);
        setRegularPrice(item.regularPrice);
        setSalePrice(item.salePrice || '');
        setImages(item.images || []);
        setPrimaryImage(item.primaryImage || item.images[0] || '');
        setSizes(item.sizes || []);
        setIsFeatured(item.isFeatured);
        setIsBestseller(item.isBestseller);
        setIsNewArrival(item.isNewArrival);
        setStatus(item.status);
        setMaterials(item.materials || '');
        setColor(item.color || '');
        setFeatures(item.features || []);
        hasLoadedProduct.current = true;
      }

      setProduct(item);
      setIsLoading(false);
    };

    loadProduct();
    const unsubscribeProducts = ProductService.subscribe(loadProduct);

    return () => {
      unsubscribeCategories();
      unsubscribeProducts();
    };
  }, [id, isFormReady]);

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
      errs.images = 'Please have at least one product image';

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
      const updated = await ProductService.update(id, {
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

      if (!updated) {
        setErrors((previous) => ({
          ...previous,
          submit: 'The product could not be found. It may have been removed.',
        }));
        return;
      }

      router.replace('/admin/products');
      router.refresh();
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        submit: error instanceof Error ? error.message : 'The product could not be updated.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center text-novaro-silver text-xs font-mono uppercase tracking-widest">
        Loading Product Data...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="text-xl font-bold uppercase text-white">Product Not Found</h2>
        <p className="text-xs text-novaro-silver">
          The requested product ID does not exist in the active product store.
        </p>
        <Link
          href="/admin/products"
          className="px-6 py-2.5 rounded-xl bg-white text-black font-bold text-xs uppercase tracking-wider inline-block"
        >
          Return to Products
        </Link>
      </div>
    );
  }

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
          Editing ID: {product.id}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Edit <span className="text-metallic">{product.name}</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Modifications will immediately update the local storage repository and public catalog.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Core Info */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">
            1. Core Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
              />
              {errors.name && <p className="text-[11px] text-red-400">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center justify-between">
                <span>URL Slug *</span>
                <span className="text-[10px] text-novaro-muted lowercase">/product/{slug}</span>
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors font-mono"
              />
              {errors.slug && <p className="text-[11px] text-red-400">{errors.slug}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Category *
              </label>
              <CategorySelect
                categories={categories}
                value={category}
                onChange={setCategory}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                SKU Code *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors font-mono uppercase"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
              Product Description *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl p-4 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors resize-none"
            />
          </div>
        </div>

        {/* Imagery */}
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
        </div>

        {/* Pricing & Stock */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3">
            3. Pricing & Inventory Matrix
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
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
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Sale Price (PKR - Optional)
              </label>
              <input
                type="number"
                min={0}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                Stock Quantity Per Size (EU)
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

        {/* Specifications & Toggles */}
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
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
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
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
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
                placeholder="Add feature..."
                className="flex-1 bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2 text-xs text-white placeholder-novaro-muted"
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

        {/* Submit Actions */}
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
            <span>{isSubmitting ? 'Updating...' : 'Save Modifications'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
