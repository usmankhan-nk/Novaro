'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, Bell, Globe, LogOut, Menu, MessageCircle, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getOrderStats, formatOrderDate } from '@/lib/order';
import { formatPKR } from '@/lib/utils';
import { OrderService } from '@/services/order-service';
import { ProductService } from '@/services/product-service';
import type { WebsiteOrder } from '@/types/order';
import type { Product } from '@/types/product';

interface AdminNavbarProps {
  onOpenMobile: () => void;
  isCollapsed: boolean;
}

interface AlertItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  href: string;
  kind: 'order' | 'stock';
}

function pickValue(source: unknown, keys: string[]): unknown {
  if (!source || typeof source !== 'object') return undefined;
  const record = source as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

function getOrderId(order: WebsiteOrder): string {
  return String(pickValue(order, ['id', 'orderId', 'reference']) ?? 'Order');
}

function getCustomerName(order: WebsiteOrder): string {
  const value = pickValue(order, ['customerName', 'customer', 'fullName', 'name']);
  if (value && typeof value === 'object') {
    return String(pickValue(value, ['fullName', 'name', 'customerName']) ?? 'Customer');
  }
  return value ? String(value) : 'Customer';
}

function getOrderStatus(order: WebsiteOrder): string {
  return String(pickValue(order, ['status', 'orderStatus']) ?? '');
}

function getOrderDate(order: WebsiteOrder): string {
  return String(pickValue(order, ['createdAt', 'date', 'orderDate', 'timestamp']) ?? '');
}

function getOrderTotal(order: WebsiteOrder): number {
  const value = pickValue(order, ['finalTotal', 'total', 'grandTotal', 'amount']);
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export default function AdminNavbar({ onOpenMobile, isCollapsed }: AdminNavbarProps) {
  const { user, dataMode, logout } = useAuth();
  const pathname = usePathname();
  const notificationRef = useRef<HTMLDivElement>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [orders, setOrders] = useState<WebsiteOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [messagesConnected, setMessagesConnected] = useState(false);

  useEffect(() => {
    fetch('/api/store/status', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: unknown) => {
        const status = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
        setMessagesConnected(
          Boolean(status.metaWebhooksEnabled && status.serverStoreEnabled)
        );
      })
      .catch(() => setMessagesConnected(false));
  }, []);

  useEffect(() => {
    const loadData = () => {
      const nextOrders = OrderService.getAll();
      const nextProducts = ProductService.getAll();
      setOrders((current) =>
        JSON.stringify(current) === JSON.stringify(nextOrders) ? current : nextOrders
      );
      setProducts((current) =>
        JSON.stringify(current) === JSON.stringify(nextProducts) ? current : nextProducts
      );
    };
    loadData();

    const unsubOrders = OrderService.subscribe(loadData);
    const unsubProducts = ProductService.subscribe(loadData);

    return () => {
      unsubOrders();
      unsubProducts();
    };
  }, []);

  useEffect(() => {
    setShowNotifications(false);
  }, [pathname]);

  useEffect(() => {
    if (!showNotifications) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!notificationRef.current?.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowNotifications(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showNotifications]);

  const newOrders = useMemo(
    () => orders.filter((order) => getOrderStatus(order) === 'new'),
    [orders]
  );
  const newOrderCount = useMemo(() => getOrderStats(orders).newCount, [orders]);

  const alerts = useMemo<AlertItem[]>(() => {
    const recentOrders = newOrders.length > 0 ? newOrders : orders;
    const orderAlerts = recentOrders.slice(0, 5).map((order) => {
      const date = getOrderDate(order);
      return {
        id: `order-${getOrderId(order)}`,
        title: newOrders.length > 0 ? 'New Order Recorded' : 'Recent Order',
        desc: `${getCustomerName(order)} · ${formatPKR(getOrderTotal(order))}`,
        time: date ? formatOrderDate(date) : '',
        href: '/admin/orders',
        kind: 'order' as const,
      };
    });

    const stockAlerts = products
      .filter(
        (product) =>
          product.totalStock <= 25 || product.sizes.some((size) => size.stock <= 2)
      )
      .slice(0, 5)
      .map((product) => ({
        id: `stock-${product.id}`,
        title: 'Low Stock Alert',
        desc: `${product.name} · ${product.totalStock} pairs available`,
        time: '',
        href: '/admin/inventory',
        kind: 'stock' as const,
      }));

    return [...orderAlerts, ...stockAlerts];
  }, [newOrders, orders, products]);

  const authLabel =
    dataMode === 'cloud'
      ? 'Firebase Auth'
      : dataMode === 'local-dev'
        ? 'Local Dev'
        : 'Unconfigured';
  const authClass =
    dataMode === 'cloud'
      ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-300'
      : dataMode === 'local-dev'
        ? 'bg-amber-950/80 border border-amber-500/40 text-amber-300'
        : 'bg-red-950/80 border border-red-500/40 text-red-300';

  return (
    <header
      className={`fixed top-0 right-0 z-20 h-16 bg-novaro-charcoal/90 backdrop-blur-md border-b border-novaro-border flex items-center justify-between px-4 sm:px-6 transition-all duration-300 ${
        isCollapsed ? 'lg:left-20' : 'lg:left-64'
      } left-0`}
    >
      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenMobile}
          aria-label="Open Navigation Menu"
          className="lg:hidden w-9 h-9 rounded-lg border border-novaro-border flex items-center justify-center text-novaro-silver hover:text-white"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <span className="text-sm font-bold uppercase tracking-wider text-white hidden sm:inline">
            NOVARO Control Center
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider ${authClass}`}>
            {authLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <Link
          href="/"
          target="_blank"
          className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-novaro-border hover:border-novaro-silver/50 text-xs font-medium text-novaro-silver hover:text-white transition-all"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Live Storefront</span>
        </Link>

        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => setShowNotifications((value) => !value)}
            aria-label="Notifications"
            aria-expanded={showNotifications}
            aria-controls="admin-notifications-panel"
            className="w-9 h-9 rounded-lg border border-novaro-border hover:border-novaro-silver/50 flex items-center justify-center text-novaro-silver hover:text-white transition-colors relative"
          >
            <Bell className="w-4 h-4" />
            {newOrderCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-white text-novaro-black font-bold text-[9px] flex items-center justify-center">
                {newOrderCount > 99 ? '99+' : newOrderCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              id="admin-notifications-panel"
              className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-novaro-charcoal border border-novaro-border rounded-2xl shadow-2xl p-4 z-50 space-y-3 animate-in fade-in duration-150"
            >
              <div className="flex items-center justify-between pb-2 border-b border-novaro-border">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Admin Notifications
                </span>
                <span className="text-[10px] text-novaro-muted">
                  {newOrderCount > 0 ? `${newOrderCount} new` : 'Up to date'}
                </span>
              </div>

              {alerts.length === 0 ? (
                <p className="py-3 text-center text-[11px] text-novaro-muted">
                  No new alerts
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {alerts.map((alert) => (
                    <Link
                      key={alert.id}
                      href={alert.href}
                      onClick={() => setShowNotifications(false)}
                      className="block p-2.5 rounded-xl bg-novaro-black/60 border border-novaro-border hover:border-novaro-silver/40 text-xs space-y-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white flex items-center space-x-1">
                          {alert.kind === 'order' ? (
                            <ShoppingBag className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                          )}
                          <span>{alert.title}</span>
                        </span>
                        {alert.time && (
                          <span className="text-[10px] text-novaro-muted font-mono whitespace-nowrap">
                            {alert.time}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-novaro-silver/80 leading-normal">
                        {alert.desc}
                      </p>
                    </Link>
                  ))}
                </div>
              )}

              <p className="pt-2 border-t border-novaro-border/60 text-[10px] leading-relaxed text-novaro-muted flex items-center space-x-1.5">
                <MessageCircle
                  className={`w-3 h-3 flex-shrink-0 ${messagesConnected ? 'text-emerald-400' : 'text-novaro-muted'}`}
                />
                <span>
                  Incoming messages:{' '}
                  {messagesConnected ? 'Connected via Meta webhooks' : 'Not connected'}
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2.5 pl-2 border-l border-novaro-border">
          <div className="w-8 h-8 rounded-full bg-novaro-darkgrey border border-novaro-border flex items-center justify-center text-white">
            <User className="w-4 h-4 text-novaro-silver" />
          </div>
          <div className="hidden md:block text-left">
            <span className="block text-xs font-bold text-white leading-tight">
              {user?.fullName || user?.email || 'Admin'}
            </span>
            <span className="block text-[10px] text-novaro-muted font-mono">
              {user?.email || 'No active session'}
            </span>
          </div>
          <button
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="w-8 h-8 rounded-lg border border-novaro-border hover:border-red-500/50 flex items-center justify-center text-novaro-silver hover:text-red-300 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
