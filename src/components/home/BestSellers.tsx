'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Trophy } from 'lucide-react';
import { Product } from '@/types/product';
import { ProductService } from '@/services/product-service';
import ProductCard from '@/components/products/ProductCard';

export default function BestSellers() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const loadProducts = () => {
      const active = ProductService.getActive();
      setProducts(active.filter((p) => p.isBestseller));
    };

    loadProducts();
    const unsub = ProductService.subscribe(loadProducts);
    return () => unsub();
  }, []);

  if (products.length === 0) return null;

  return (
    <section className="py-20 bg-novaro-black relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 border-b border-novaro-border pb-6">
          <div>
            <div className="flex items-center space-x-2 text-xs uppercase tracking-[0.25em] text-novaro-silver mb-2">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Iconic Staples</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
              Best <span className="text-metallic">Sellers</span>
            </h2>
          </div>
          <Link
            href="/categories"
            className="mt-4 md:mt-0 inline-flex items-center space-x-2 text-xs uppercase tracking-widest text-novaro-silver hover:text-white group"
          >
            <span>View All Bestsellers</span>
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
