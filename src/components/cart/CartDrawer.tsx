'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, Plus, Minus, Trash2, ShoppingBag, MessageCircle, Truck, Instagram } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatPKR } from '@/lib/utils';
import CheckoutModal from './CheckoutModal';
import { useStoreSettings } from '@/hooks/useStoreSettings';

export default function CartDrawer() {
  const {
    items,
    subtotal,
    deliveryCharge,
    total,
    totalItems,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const settings = useStoreSettings();
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const freeThreshold = settings.freeDeliveryThreshold || 7500;
  const amountToFreeShipping = Math.max(0, freeThreshold - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / freeThreshold) * 100);
  const isInstagram = settings.orderPlatform === 'instagram';

  if (!isCartOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex justify-end">
        <div onClick={closeCart} className="fixed inset-0 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200" />
        <div className="relative w-full max-w-md bg-novaro-charcoal border-l border-novaro-border h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-right duration-300">
          <div className="p-5 border-b border-novaro-border flex items-center justify-between bg-novaro-black/80">
            <div className="flex items-center space-x-2">
              <ShoppingBag className="w-5 h-5 text-novaro-silver" />
              <h3 className="text-base font-bold text-white tracking-wide uppercase">Shopping Bag ({totalItems})</h3>
            </div>
            <button onClick={closeCart} aria-label="Close Shopping Bag" className="w-8 h-8 rounded-full border border-novaro-border hover:border-novaro-silver/60 flex items-center justify-center text-novaro-silver hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-5 py-3 bg-novaro-darkgrey/60 border-b border-novaro-border text-xs">
            <div className="flex items-center space-x-2 text-novaro-silver mb-1.5">
              <Truck className="w-3.5 h-3.5 text-white" />
              <span>
                {amountToFreeShipping === 0
                  ? 'You unlocked FREE nationwide express delivery!'
                  : `Add ${formatPKR(amountToFreeShipping)} more to qualify for FREE delivery`}
              </span>
            </div>
            <div className="w-full h-1.5 bg-novaro-black rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-novaro-silver to-white transition-all duration-300" style={{ width: `${freeShippingProgress}%` }} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-full bg-novaro-darkgrey border border-novaro-border flex items-center justify-center text-novaro-muted">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-semibold text-white">Your bag is empty</h4>
                  <p className="text-xs text-novaro-silver/60 max-w-xs">Explore our engineered footwear capsules and select your size to begin.</p>
                </div>
                <Link href="/categories" onClick={closeCart} className="px-6 py-3 rounded-full bg-novaro-white text-novaro-black text-xs uppercase tracking-widest font-bold hover:bg-novaro-silver transition-all">Browse Footwear</Link>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="p-3.5 bg-novaro-black/60 rounded-xl border border-novaro-border/80 flex space-x-4 items-center">
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-novaro-darkgrey flex-shrink-0 border border-novaro-border">
                    <Image src={item.product.primaryImage || item.product.images[0] || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=400&q=80'} alt={item.product.name} fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-white truncate">{item.product.name}</h4>
                    <p className="text-[11px] text-novaro-muted mt-0.5 font-mono">Size: EU {item.selectedSize}</p>
                    <p className="text-xs font-bold text-white font-mono mt-1">{formatPKR(item.unitPrice)}</p>
                    <div className="flex items-center space-x-3 mt-2">
                      <div className="flex items-center border border-novaro-border rounded-lg bg-novaro-charcoal">
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-6 h-6 flex items-center justify-center text-novaro-silver hover:text-white transition-colors"><Minus className="w-3 h-3" /></button>
                        <span className="w-7 text-center text-xs font-mono font-medium text-white">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-6 h-6 flex items-center justify-center text-novaro-silver hover:text-white transition-colors"><Plus className="w-3 h-3" /></button>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="text-novaro-muted hover:text-red-400 p-1 transition-colors" title="Remove item"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {items.length > 0 && (
            <div className="p-5 border-t border-novaro-border bg-novaro-black/80 space-y-3">
              <div className="space-y-1.5 text-xs text-novaro-silver">
                <div className="flex justify-between"><span>Subtotal</span><span className="font-mono text-white">{formatPKR(subtotal)}</span></div>
                <div className="flex justify-between"><span>Delivery Charges</span><span className="font-mono text-white">{deliveryCharge === 0 ? 'FREE' : formatPKR(deliveryCharge)}</span></div>
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-novaro-border/60"><span>Grand Total</span><span className="font-mono text-metallic">{formatPKR(total)}</span></div>
              </div>
              <button onClick={() => setIsCheckoutOpen(true)} className={`w-full py-4 rounded-xl text-white font-bold text-xs uppercase tracking-[0.2em] shadow-lg transition-all flex items-center justify-center space-x-2 ${isInstagram ? 'bg-fuchsia-600 hover:bg-fuchsia-500 shadow-fuchsia-950/40' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/40'}`}>
                {isInstagram ? <Instagram className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
                <span>{isInstagram ? 'Checkout via Instagram' : 'Checkout via WhatsApp'}</span>
              </button>
              <p className="text-[10px] text-novaro-muted text-center leading-normal">
                {isInstagram ? 'You will copy your order summary and send it to NOVARO via Instagram DM.' : 'Cash on Delivery (COD) & bank transfer details can be confirmed on WhatsApp.'}
              </p>
            </div>
          )}
        </div>
      </div>
      <CheckoutModal isOpen={isCheckoutOpen} onClose={() => setIsCheckoutOpen(false)} />
    </>
  );
}
