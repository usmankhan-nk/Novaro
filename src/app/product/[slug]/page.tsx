'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SizeSelector from '@/components/products/SizeSelector';
import ProductCard from '@/components/products/ProductCard';
import CheckoutModal from '@/components/cart/CheckoutModal';
import { Product } from '@/types/product';
import { ProductService } from '@/services/product-service';
import { formatPKR } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import {
  ShoppingBag,
  MessageCircle,
  Truck,
  ShieldCheck,
  RotateCcw,
  ArrowLeft,
  Check,
  Layers,
  Instagram,
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const router = useRouter();
  const { addToCart } = useCart();
  const settings = useStoreSettings();
  const isInstagram = settings.orderPlatform === 'instagram';

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const loadedProductIdRef = useRef<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdded, setIsAdded] = useState(false);
  const [isDirectCheckoutOpen, setIsDirectCheckoutOpen] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!slug) return;

    const load = () => {
      const item = ProductService.getBySlug(slug);
      if (item && item.status === 'active') {
        setProduct(item);
        if (loadedProductIdRef.current !== item.id) {
          loadedProductIdRef.current = item.id;
          setSelectedImage(item.primaryImage || item.images[0]);
          const firstAvailable = item.sizes.find((s) => s.stock > 0)?.size || item.sizes[0]?.size || '42';
          setSelectedSize(firstAvailable);
        }
        const allActive = ProductService.getActive();
        const related = allActive
          .filter((p) => p.id !== item.id && p.category === item.category)
          .slice(0, 4);
        setRelatedProducts(related);
      } else {
        loadedProductIdRef.current = null;
        setProduct(null);
        setRelatedProducts([]);
      }
      setIsLoading(false);
    };

    setIsLoading(true);
    load();
    const unsubscribe = ProductService.subscribe(load);
    return unsubscribe;
  }, [slug]);

  if (isLoading) {
    return (
      <>
        <Navbar />
        <main className="min-h-[80vh] flex flex-col items-center justify-center px-4 pt-28 bg-novaro-black">
          <div className="w-10 h-10 rounded-full border-2 border-white border-t-transparent animate-spin" />
          <p className="mt-4 text-[11px] uppercase tracking-[0.3em] text-novaro-muted">
            Loading Design
          </p>
        </main>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <main className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4 pt-28 bg-novaro-black">
          <div className="w-16 h-16 rounded-full bg-novaro-charcoal border border-novaro-border flex items-center justify-center text-novaro-muted mb-4">
            <Layers className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold uppercase text-white mb-2">
            Footwear Design Not Found
          </h1>
          <p className="text-xs text-novaro-silver/80 max-w-sm mb-6">
            The requested silhouette may be currently archived or discontinued.
          </p>
          <Link
            href="/categories"
            className="px-6 py-3 rounded-full bg-white text-black font-semibold text-xs uppercase tracking-widest hover:bg-novaro-silver transition-all"
          >
            Explore Catalog
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const hasDiscount = product.salePrice && product.salePrice < product.regularPrice;
  const currentSizeObj = product.sizes.find((s) => s.size === selectedSize);
  const maxStock = currentSizeObj ? currentSizeObj.stock : 0;
  const isOutOfStock = maxStock <= 0;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedSize, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedSize, quantity, false);
    setIsDirectCheckoutOpen(true);
  };

  const orderButtonLabel = isInstagram ? 'Order via Instagram' : 'Order via WhatsApp';
  const OrderIcon = isInstagram ? Instagram : MessageCircle;

  return (
    <>
      <Navbar />
      <main className="flex-1 pt-28 pb-20 bg-novaro-black min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb / Back button */}
          <div className="mb-8">
            <button
              onClick={() => router.back()}
              className="inline-flex items-center space-x-2 text-xs uppercase font-mono tracking-widest text-novaro-muted hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Collection</span>
            </button>
          </div>

          {/* Product Detail Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start mb-24">
            {/* Left: Gallery */}
            <div className="lg:col-span-7 space-y-4">
              {/* Main Image Showcase */}
              <div className="relative aspect-square rounded-3xl overflow-hidden bg-novaro-darkgrey border border-novaro-border shadow-2xl">
                <Image
                  src={selectedImage || product.primaryImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover object-center"
                />
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  {product.isFeatured && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white text-black shadow-md">
                      Featured
                    </span>
                  )}
                  {product.isBestseller && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-novaro-card border border-novaro-silver text-white shadow-md">
                      Bestseller
                    </span>
                  )}
                </div>
              </div>

              {/* Thumbnails row */}
              {product.images.length > 1 && (
                <div className="flex space-x-3 overflow-x-auto pb-2">
                  {product.images.map((imgUrl, index) => {
                    const isSelected = selectedImage === imgUrl;
                    return (
                      <button
                        key={index}
                        onClick={() => setSelectedImage(imgUrl)}
                        className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${
                          isSelected
                            ? 'border-white scale-105 shadow-glow-sm'
                            : 'border-novaro-border hover:border-novaro-silver/50 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`${product.name} view ${index + 1}`}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Product Actions & Specs */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <div className="flex items-center justify-between text-xs text-novaro-silver/80 uppercase font-mono tracking-widest mb-2">
                  <span>{product.category}</span>
                  <span>SKU: {product.sku}</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
                  {product.name}
                </h1>
              </div>

              {/* Pricing */}
              <div className="p-4 rounded-2xl bg-novaro-card/90 border border-novaro-border flex items-baseline justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider text-novaro-muted block">
                    Price in Pakistan
                  </span>
                  <div className="flex items-baseline space-x-3 mt-1">
                    <span className="text-2xl sm:text-3xl font-black font-mono text-metallic">
                      {formatPKR(product.salePrice ?? product.regularPrice)}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm font-mono text-novaro-muted line-through">
                        {formatPKR(product.regularPrice)}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-[11px] text-emerald-400 font-mono bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-500/30">
                  Tax & Duties Included
                </span>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-novaro-silver/85 leading-relaxed font-light">
                {product.description}
              </p>

              {/* Size Selector */}
              <div className="pt-2">
                <SizeSelector
                  sizes={product.sizes}
                  selectedSize={selectedSize}
                  onSelectSize={setSelectedSize}
                  showStockIndicator={true}
                />
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center space-x-4 pt-2">
                <span className="text-xs uppercase tracking-wider text-novaro-silver font-medium">
                  Quantity:
                </span>
                <div className="flex items-center border border-novaro-border rounded-xl bg-novaro-charcoal">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 flex items-center justify-center text-novaro-silver hover:text-white disabled:opacity-30 transition-colors"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-mono text-xs font-bold text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= maxStock}
                    onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                    className="w-9 h-9 flex items-center justify-center text-novaro-silver hover:text-white disabled:opacity-30 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Purchase Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className={`py-4 rounded-xl text-xs uppercase font-bold tracking-[0.2em] transition-all flex items-center justify-center space-x-2 ${
                    isOutOfStock
                      ? 'bg-novaro-darkgrey text-novaro-muted cursor-not-allowed'
                      : isAdded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-novaro-charcoal border border-novaro-border hover:border-novaro-silver text-white hover:bg-novaro-white hover:text-black'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add to Bag</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className={`py-4 rounded-xl text-xs uppercase font-bold tracking-[0.2em] transition-all flex items-center justify-center space-x-2 shadow-lg ${
                    isOutOfStock
                      ? 'bg-novaro-darkgrey text-novaro-muted cursor-not-allowed'
                      : isInstagram
                      ? 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-fuchsia-950/50'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/50'
                  }`}
                >
                  <OrderIcon className="w-4 h-4" />
                  <span>{orderButtonLabel}</span>
                </button>
              </div>

              {/* Features & Sourcing Specs */}
              <div className="pt-6 border-t border-novaro-border/80 space-y-4 text-xs">
                {product.materials && (
                  <div className="flex items-start justify-between py-1.5 border-b border-novaro-border/40">
                    <span className="text-novaro-muted uppercase font-mono">Materials</span>
                    <span className="text-white text-right font-medium">{product.materials}</span>
                  </div>
                )}
                {product.color && (
                  <div className="flex items-start justify-between py-1.5 border-b border-novaro-border/40">
                    <span className="text-novaro-muted uppercase font-mono">Colorway</span>
                    <span className="text-white font-medium">{product.color}</span>
                  </div>
                )}

                {product.features && product.features.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-novaro-muted uppercase font-mono block">
                      Architectural Highlights
                    </span>
                    <ul className="space-y-1.5 text-novaro-silver/80">
                      {product.features.map((feat, i) => (
                        <li key={i} className="flex items-center space-x-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-white flex-shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Trust Badges */}
              <div className="p-4 rounded-xl bg-novaro-charcoal/40 border border-novaro-border grid grid-cols-3 gap-2 text-center text-[10px] text-novaro-silver">
                <div className="space-y-1">
                  <Truck className="w-4 h-4 text-white mx-auto" />
                  <span>Express Dispatch</span>
                </div>
                <div className="space-y-1">
                  <ShieldCheck className="w-4 h-4 text-white mx-auto" />
                  <span>100% Genuine Leather</span>
                </div>
                <div className="space-y-1">
                  <RotateCcw className="w-4 h-4 text-white mx-auto" />
                  <span>7-Day Size Exchange</span>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <div className="border-t border-novaro-border pt-16">
              <div className="mb-8">
                <span className="text-xs uppercase font-mono tracking-widest text-novaro-silver block mb-1">
                  Complementary Designs
                </span>
                <h3 className="text-2xl font-black uppercase text-white">
                  More From {product.category}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Direct Buy Now WhatsApp Modal */}
      <CheckoutModal
        isOpen={isDirectCheckoutOpen}
        onClose={() => setIsDirectCheckoutOpen(false)}
      />
    </>
  );
}
