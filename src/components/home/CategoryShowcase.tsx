'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Layers } from 'lucide-react';
import { Category } from '@/types/category';
import { CategoryService } from '@/services/category-service';

export default function CategoryShowcase() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const loadCategories = () => {
      setCategories(CategoryService.getActive());
    };
    loadCategories();
    const unsub = CategoryService.subscribe(loadCategories);
    return () => unsub();
  }, []);

  if (categories.length === 0) return null;

  return (
    <section className="py-20 bg-novaro-charcoal/60 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center space-x-2 text-xs uppercase tracking-[0.25em] text-novaro-silver">
            <Layers className="w-3.5 h-3.5 text-white" />
            <span>Curated Silhouettes</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
            Explore By <span className="text-metallic">Category</span>
          </h2>
          <p className="text-sm text-novaro-silver/80">
            From aerodynamic street runners to Goodyear-welted oxfords, each piece is engineered for supreme distinction.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, index) => {
            const count = CategoryService.getProductsCount(cat.id, cat.name);
            return (
              <Link
                key={cat.id}
                href={`/categories?category=${encodeURIComponent(cat.slug || cat.name)}`}
                className={`group relative rounded-2xl overflow-hidden border border-novaro-border hover:border-novaro-silver/50 transition-all duration-500 bg-novaro-card flex flex-col justify-end p-6 min-h-[320px] ${
                  index === 0 ? 'md:col-span-2 lg:col-span-1' : ''
                }`}
              >
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                  <Image
                    src={cat.image || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=80'}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-novaro-black via-novaro-black/60 to-transparent" />
                </div>

                {/* Content Overlay */}
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-novaro-silver bg-novaro-black/70 backdrop-blur-md px-2.5 py-1 rounded-full border border-novaro-border">
                      {count} {count === 1 ? 'Design' : 'Designs'}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white group-hover:bg-white group-hover:text-black transition-all">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white uppercase tracking-tight group-hover:text-metallic transition-colors">
                    {cat.name}
                  </h3>

                  <p className="text-xs text-novaro-silver/80 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
