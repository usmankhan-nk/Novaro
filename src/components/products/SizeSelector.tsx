'use client';

import React from 'react';
import { ProductSizeStock } from '@/types/product';

interface SizeSelectorProps {
  sizes: ProductSizeStock[];
  selectedSize: string;
  onSelectSize: (size: string) => void;
  showStockIndicator?: boolean;
}

export default function SizeSelector({
  sizes,
  selectedSize,
  onSelectSize,
  showStockIndicator = true,
}: SizeSelectorProps) {
  const currentSizeObj = sizes.find((s) => s.size === selectedSize);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="uppercase tracking-wider text-novaro-silver font-medium">
          Select Size (EU)
        </span>
        {showStockIndicator && currentSizeObj && (
          <span
            className={`font-mono text-[11px] ${
              currentSizeObj.stock <= 3
                ? 'text-amber-400 font-semibold'
                : 'text-novaro-muted'
            }`}
          >
            {currentSizeObj.stock <= 3
              ? `Only ${currentSizeObj.stock} pair(s) remaining!`
              : `${currentSizeObj.stock} pairs in stock`}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {sizes.map((s) => {
          const isSelected = selectedSize === s.size;
          const isOutOfStock = s.stock <= 0;

          return (
            <button
              key={s.size}
              type="button"
              disabled={isOutOfStock}
              onClick={() => onSelectSize(s.size)}
              className={`w-11 h-11 rounded-lg text-xs font-mono font-medium transition-all flex items-center justify-center relative ${
                isSelected
                  ? 'bg-novaro-white text-novaro-black font-bold shadow-glow-sm scale-105'
                  : isOutOfStock
                  ? 'bg-novaro-darkgrey/40 text-novaro-muted/40 border border-novaro-border/30 cursor-not-allowed line-through'
                  : 'bg-novaro-charcoal/90 text-novaro-silver border border-novaro-border hover:border-novaro-silver/50 hover:text-white'
              }`}
            >
              {s.size}
              {s.stock > 0 && s.stock <= 2 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
