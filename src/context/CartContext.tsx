'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CartItem, CartState } from '@/types/cart';
import { Product } from '@/types/product';
import { SettingsService } from '@/services/settings-service';
import { StorageService } from '@/services/storage-service';

const CART_STORAGE_KEY = 'novaro_cart_data';

interface CartContextType extends CartState {
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addToCart: (product: Product, size: string, quantity?: number, openCartOnAdd?: boolean) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CartItem>;
  return (
    typeof item.id === 'string' &&
    !!item.product &&
    typeof item.product === 'object' &&
    typeof item.selectedSize === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    typeof item.unitPrice === 'number' &&
    Number.isFinite(item.unitPrice)
  );
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [deliveryRate, setDeliveryRate] = useState(250);
  const [freeThreshold, setFreeThreshold] = useState(7500);

  // Load store settings and cart on mount
  useEffect(() => {
    setIsMounted(true);
    const settings = SettingsService.getSettings();
    setDeliveryRate(settings.deliveryCharge);
    setFreeThreshold(settings.freeDeliveryThreshold);

    const savedItems = StorageService.getItem<unknown>(CART_STORAGE_KEY, []);
    setItems(Array.isArray(savedItems) ? savedItems.filter(isCartItem) : []);

    const unsubSettings = SettingsService.subscribe((newSettings) => {
      setDeliveryRate(newSettings.deliveryCharge);
      setFreeThreshold(newSettings.freeDeliveryThreshold);
    });

    return () => unsubSettings();
  }, []);

  // Save cart whenever items change (only after mounted)
  useEffect(() => {
    if (!isMounted) return;
    StorageService.setItem(CART_STORAGE_KEY, items);
  }, [items, isMounted]);

  // Derived totals
  const subtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const deliveryCharge = items.length === 0 ? 0 : subtotal >= freeThreshold ? 0 : deliveryRate;
  const total = subtotal + deliveryCharge;
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen((prev) => !prev), []);

  const addToCart = useCallback((product: Product, size: string, quantity: number = 1, openCartOnAdd: boolean = true) => {
    const unitPrice = product.salePrice ?? product.regularPrice;
    const itemId = `${product.id}-${size}`;

    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex((item) => item.id === itemId);
      if (existingIndex > -1) {
        const updated = [...prevItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }

      return [
        ...prevItems,
        {
          id: itemId,
          product,
          selectedSize: size,
          quantity,
          unitPrice,
        },
      ];
    });

    setIsCartOpen(openCartOnAdd);
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, quantity } : item))
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal,
        deliveryCharge,
        total,
        totalItems,
        isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
