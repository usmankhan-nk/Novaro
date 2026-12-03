'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Search, SlidersHorizontal, Sparkles, Filter, X, RotateCcw } from 'lucide-react';
import { Product } from '@/types/product';
import { Category } from '@/types/category';
import { ProductService } from '@/services/product-service';
import { CategoryService } from '@/services/category-service';
import ProductCard from '@/components/products/ProductCard';

function CategoriesContent() {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get('category') || 'all';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategoryParam);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'price-low' | 'price-high' | 'name-asc' | 'featured'>('newest');
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [onlyDiscounted, setOnlyDiscounted] = useState<boolean>(false);

  // Load products and categories and subscribe to live changes
  useEffect(() => {
    const refreshData = () => {
      setProducts(ProductService.getActive());
      setCategories(CategoryService.getActive());
      setIsLoading(false);
    };

    refreshData();
    const unsubProducts = ProductService.subscribe(refreshData);
    const unsubCategories = CategoryService.subscribe(refreshData);

    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, []);

  // Update selected category when query parameter changes
  useEffect(() => {
    if (initialCategoryParam) {
      setSelectedCategory(initialCategoryParam);
    }
  }, [initialCategoryParam]);

  // Compute filtered & sorted products
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Category filter
    if (selectedCategory && selectedCategory !== 'all') {
      const matchCat = categories.find(
        (c) => c.slug === selectedCategory || c.name.toLowerCase() === selectedCategory.toLowerCase()
      );
      const catName = matchCat ? matchCat.name.toLowerCase() : selectedCategory.toLowerCase();

      result = result.filter(
        (p) =>
          p.category.toLowerCase() === catName ||
          p.categoryId === matchCat?.id ||
          p.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    // In stock filter
    if (onlyInStock) {
      result = result.filter((p) => p.totalStock > 0);
    }

    // Discount filter
    if (onlyDiscounted) {
      result = result.filter((p) => p.salePrice && p.salePrice < p.regularPrice);
    }

    // Sorting
    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => (a.salePrice ?? a.regularPrice) - (b.salePrice ?? b.regularPrice));
        break;
      case 'price-high':
        result.sort((a, b) => (b.salePrice ?? b.regularPrice) - (a.salePrice ?? a.regularPrice));
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'featured':
        result.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
        break;
      case 'newest':
      default:
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }

    return result;
  }, [products, categories, selectedCategory, searchQuery, sortBy, onlyInStock, onlyDiscounted]);

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSortBy('newest');
    setOnlyInStock(false);
    setOnlyDiscounted(false);
  };

  return (
    <>
      <Navbar />
      <main className="flex-1 pt-28 pb-20 bg-novaro-black min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-novaro-charcoal border border-novaro-border text-xs uppercase tracking-[0.25em] text-novaro-silver mb-3">
              <Sparkles className="w-3.5 h-3.5 text-white" />
              <span>Full Collection</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
              Shop Footwear <span className="text-metallic">Capsules</span>
            </h1>
            <p className="mt-3 text-xs sm:text-sm text-novaro-silver/80">
              Browse our handcrafted architectural footwear. Filter by silhouette, explore bespoke materials, and order directly via WhatsApp.
            </p>
          </div>

          {/* Filter & Search Bar */}
          <div className="p-4 sm:p-6 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4 mb-8">
            <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-novaro-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search footwear by model, leather, SKU..."
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-novaro-muted hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center space-x-3">
                <span className="text-xs text-novaro-muted uppercase font-mono tracking-wider hidden sm:inline">
                  Sort:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-novaro-black/80 border border-novaro-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors cursor-pointer"
                >
                  <option value="newest">Newest Releases</option>
                  <option value="featured">Featured First</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name-asc">Model Name (A-Z)</option>
                </select>
              </div>
            </div>

            {/* Category Pills & Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-novaro-border/60">
              {/* Category Pills */}
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider font-medium transition-all ${
                    selectedCategory === 'all'
                      ? 'bg-white text-black font-bold shadow-glow-sm'
                      : 'bg-novaro-black/60 text-novaro-silver border border-novaro-border hover:border-novaro-silver/50 hover:text-white'
                  }`}
                >
                  All Silhouettes ({products.length})
                </button>
                {categories.map((cat) => {
                  const isSelected =
                    selectedCategory === cat.slug ||
                    selectedCategory.toLowerCase() === cat.name.toLowerCase();
                  const count = CategoryService.getProductsCount(cat.id, cat.name);

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.slug || cat.name)}
                      className={`px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider font-medium transition-all ${
                        isSelected
                          ? 'bg-white text-black font-bold shadow-glow-sm'
                          : 'bg-novaro-black/60 text-novaro-silver border border-novaro-border hover:border-novaro-silver/50 hover:text-white'
                      }`}
                    >
                      {cat.name} ({count})
                    </button>
                  );
                })}
              </div>

              {/* In stock and Sale filters */}
              <div className="flex items-center space-x-2 text-xs">
                <button
                  type="button"
                  onClick={() => setOnlyInStock(!onlyInStock)}
                  className={`px-3 py-1 rounded-full border transition-all ${
                    onlyInStock
                      ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300 font-semibold'
                      : 'bg-novaro-black/60 border-novaro-border text-novaro-muted hover:text-novaro-silver'
                  }`}
                >
                  In Stock Only
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyDiscounted(!onlyDiscounted)}
                  className={`px-3 py-1 rounded-full border transition-all ${
                    onlyDiscounted
                      ? 'bg-red-950/80 border-red-500/50 text-red-300 font-semibold'
                      : 'bg-novaro-black/60 border-novaro-border text-novaro-muted hover:text-novaro-silver'
                  }`}
                >
                  On Sale
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Metrics */}
          <div className="flex items-center justify-between text-xs text-novaro-silver mb-6">
            <span>
              Showing <strong className="text-white font-mono">{filteredProducts.length}</strong>{' '}
              footwear piece{filteredProducts.length === 1 ? '' : 's'}
            </span>
            {(selectedCategory !== 'all' || searchQuery || onlyInStock || onlyDiscounted) && (
              <button
                onClick={handleResetFilters}
                className="flex items-center space-x-1 text-novaro-muted hover:text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all filters</span>
              </button>
            )}
          </div>

          {/* Products Grid */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-4">
              <div className="w-10 h-10 rounded-full border-2 border-white border-t-transparent animate-spin" />
              <p className="text-[11px] uppercase tracking-[0.3em] text-novaro-muted">
                Loading Collection
              </p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-20 text-center rounded-3xl bg-novaro-card border border-novaro-border space-y-4 max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-full bg-novaro-darkgrey border border-novaro-border flex items-center justify-center mx-auto text-novaro-muted">
                <Filter className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold uppercase tracking-tight text-white">
                No Footwear Found
              </h3>
              <p className="text-xs text-novaro-silver/80 max-w-xs mx-auto leading-relaxed">
                We couldn&apos;t find any designs matching your active filter criteria. Try adjusting your query or resetting the filters.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-6 py-3 rounded-full bg-white text-black font-semibold text-xs uppercase tracking-widest hover:bg-novaro-silver transition-all"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-novaro-black flex items-center justify-center text-white">Loading NOVARO Collection...</div>}>
      <CategoriesContent />
    </Suspense>
  );
}
