'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Product } from '@/types/product';
import { ProductService } from '@/services/product-service';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import ProductCard from '@/components/products/ProductCard';

export default function FeaturedProducts() {
  const settings = useStoreSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const selectedIdsKey = Array.from(new Set(settings.featuredProductIds || [])).join(',');

  useEffect(() => {
    const loadProducts = () => {
      const active = ProductService.getActive();
      const selectedIds = selectedIdsKey ? selectedIdsKey.split(',') : [];
      if (selectedIds.length > 0) {
        const selected = selectedIds
          .map((id) => active.find((product) => product.id === id))
          .filter((product): product is Product => Boolean(product));
        setProducts(selected.slice(0, 8));
        return;
      }
      setProducts(active.filter((product) => product.isFeatured).slice(0, 4));
    };

    loadProducts();
    const unsub = ProductService.subscribe(loadProducts);
    return () => unsub();
  }, [selectedIdsKey]);

  if (products.length === 0) return null;

  return (
    <section className="py-20 bg-novaro-black relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 border-b border-novaro-border pb-6">
          <div>
            <div className="flex items-center space-x-2 text-xs uppercase tracking-[0.25em] text-novaro-silver mb-2">
              <Sparkles className="w-3.5 h-3.5 text-white" />
              <span>Signature Capsule</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
              Featured <span className="text-metallic">Silhouettes</span>
            </h2>
          </div>
          <Link
            href="/categories"
            className="mt-4 md:mt-0 inline-flex items-center space-x-2 text-xs uppercase tracking-widest text-novaro-silver hover:text-white group"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
