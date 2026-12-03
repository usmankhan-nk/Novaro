'use client';

import React from 'react';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import Hero3D from '@/components/home/Hero3D';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import CategoryShowcase from '@/components/home/CategoryShowcase';
import NewArrivals from '@/components/home/NewArrivals';
import BestSellers from '@/components/home/BestSellers';
import BrandPhilosophy from '@/components/home/BrandPhilosophy';
import InstagramGallery from '@/components/home/InstagramGallery';

export default function HomePageContent() {
  const settings = useStoreSettings();
  const promoText = (settings.promoText || '').trim();

  return (
    <>
      {promoText && (
        <div className="border-b border-novaro-border/70 bg-novaro-charcoal/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 text-center">
            <span className="inline-flex items-center justify-center space-x-2 text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-novaro-silver/80">
              <span className="w-1 h-1 rounded-full bg-white/70" />
              <span>{promoText}</span>
            </span>
          </div>
        </div>
      )}
      <Hero3D />
      {settings.showFeaturedSection && <FeaturedProducts />}
      {settings.showCategoriesSection && <CategoryShowcase />}
      {settings.showNewArrivalsSection && <NewArrivals />}
      <BrandPhilosophy />
      {settings.showBestsellersSection && <BestSellers />}
      {settings.showInstagramSection && <InstagramGallery />}
    </>
  );
}
