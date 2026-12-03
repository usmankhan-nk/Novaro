'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, Sparkles, Check, ArrowUpRight } from 'lucide-react';
import { Product } from '@/types/product';
import { formatPKR } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import SizeSelector from './SizeSelector';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const [isQuickSelecting, setIsQuickSelecting] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes.find((s) => s.stock > 0)?.size || product.sizes[0]?.size || '42'
  );
  const [isAdded, setIsAdded] = useState(false);

  const hasDiscount = product.salePrice && product.salePrice < product.regularPrice;
  const isOutOfStock = product.totalStock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock) return;

    if (!isQuickSelecting) {
      setIsQuickSelecting(true);
      return;
    }

    addToCart(product, selectedSize, 1);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      setIsQuickSelecting(false);
    }, 1200);
  };

  return (
    <div className="group relative bg-novaro-card/90 rounded-2xl border border-novaro-border hover:border-novaro-silver/40 transition-all duration-300 flex flex-col overflow-hidden shadow-card hover:shadow-glow-sm">
      {/* Badges Container */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap gap-1.5 pointer-events-none">
        {product.isBestseller && (
          <span className="px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider bg-white text-novaro-black shadow-md">
            Bestseller
          </span>
        )}
        {product.isNewArrival && (
          <span className="px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider bg-novaro-darkgrey border border-novaro-silver/40 text-novaro-white shadow-md">
            New
          </span>
        )}
        {hasDiscount && (
          <span className="px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider bg-red-950/80 border border-red-500/40 text-red-300">
            Sale
          </span>
        )}
      </div>

      {/* Image Container with Link */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden bg-novaro-darkgrey/40 cursor-pointer"
      >
        <Image
          src={product.primaryImage || product.images[0] || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80'}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Subtle gradient vignette overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-novaro-card via-transparent to-transparent opacity-60" />

        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-10">
            <span className="px-4 py-1.5 rounded-full bg-red-900/60 border border-red-600/50 text-red-200 text-xs uppercase tracking-widest font-bold">
              Sold Out
            </span>
          </div>
        )}
      </Link>

      {/* Product Details */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs text-novaro-muted mb-1.5">
            <span className="uppercase tracking-widest">{product.category}</span>
            <span className="font-mono text-[11px] text-novaro-silver/60">SKU: {product.sku}</span>
          </div>

          <Link href={`/product/${product.slug}`} className="block group-hover:text-novaro-silver transition-colors">
            <h3 className="font-semibold text-base sm:text-lg text-white leading-snug line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-novaro-silver/70 line-clamp-2 mt-1 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Quick Size Selector Expansion */}
        {isQuickSelecting && (
          <div className="pt-2 border-t border-novaro-border/60 animate-in fade-in duration-200">
            <SizeSelector
              sizes={product.sizes}
              selectedSize={selectedSize}
              onSelectSize={setSelectedSize}
              showStockIndicator={false}
            />
          </div>
        )}

        {/* Pricing and Action */}
        <div className="pt-3 border-t border-novaro-border/60 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="text-base sm:text-lg font-bold text-white font-mono">
                {formatPKR(product.salePrice ?? product.regularPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-novaro-muted line-through font-mono">
                  {formatPKR(product.regularPrice)}
                </span>
              )}
            </div>
            <span className="text-[10px] text-novaro-muted uppercase tracking-wider block">
              Inclusive of duties
            </span>
          </div>

          <button
            onClick={handleQuickAdd}
            disabled={isOutOfStock}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all flex items-center space-x-1.5 ${
              isOutOfStock
                ? 'bg-novaro-darkgrey text-novaro-muted cursor-not-allowed'
                : isAdded
                ? 'bg-green-600 text-white'
                : isQuickSelecting
                ? 'bg-white text-novaro-black hover:bg-novaro-silver shadow-glow-sm'
                : 'bg-novaro-charcoal hover:bg-novaro-white hover:text-novaro-black text-novaro-silver border border-novaro-border'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span>Added</span>
              </>
            ) : isQuickSelecting ? (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Confirm</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
