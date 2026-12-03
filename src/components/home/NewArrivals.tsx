'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Flame } from 'lucide-react';
import { Product } from '@/types/product';
import { ProductService } from '@/services/product-service';
import ProductCard from '@/components/products/ProductCard';

export default function NewArrivals() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const loadProducts = () => {
      const active = ProductService.getActive();
      setProducts(active.filter((p) => p.isNewArrival));
    };

    loadProducts();
    const unsub = ProductService.subscribe(loadProducts);
    return () => unsub();
  }, []);

  if (products.length === 0) return null;

  return (
    <section className="py-20 bg-novaro-charcoal/40 border-y border-novaro-border relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 border-b border-novaro-border pb-6">
          <div>
            <div className="flex items-center space-x-2 text-xs uppercase tracking-[0.25em] text-novaro-silver mb-2">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span>Latest Edition</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
              New <span className="text-metallic">Arrivals</span>
            </h2>
          </div>
          <Link
            href="/categories"
            className="mt-4 md:mt-0 inline-flex items-center space-x-2 text-xs uppercase tracking-widest text-novaro-silver hover:text-white group"
          >
            <span>Explore All</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
