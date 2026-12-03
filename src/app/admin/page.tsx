'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Package,
  Layers,
  AlertTriangle,
  PlusCircle,
  FolderTree,
  Boxes,
  Settings,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Edit2,
  CheckCircle2,
  ShoppingBag,
  Clock,
  BadgeCheck,
  PackageX,
} from 'lucide-react';
import { Product } from '@/types/product';
import { Category } from '@/types/category';
import { WebsiteOrder, OrderStatus } from '@/types/order';
import { ProductService } from '@/services/product-service';
import { CategoryService } from '@/services/category-service';
import { OrderService } from '@/services/order-service';
import { getOrderStats, getOrderStatusBadgeClass, formatOrderDate } from '@/lib/order';
import { formatPKR, formatDate } from '@/lib/utils';
import StatCard from '@/components/admin/StatCard';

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

function getOrderStatus(order: WebsiteOrder): OrderStatus {
  return String(pickValue(order, ['status', 'orderStatus']) ?? '') as OrderStatus;
}

function getOrderPlatform(order: WebsiteOrder): string {
  return String(pickValue(order, ['platform', 'source', 'channel']) ?? '').toLowerCase();
}

function getOrderDate(order: WebsiteOrder): string {
  return String(pickValue(order, ['createdAt', 'date', 'orderDate', 'timestamp']) ?? '');
}

function getOrderTotal(order: WebsiteOrder): number {
  const value = pickValue(order, ['finalTotal', 'total', 'grandTotal', 'amount']);
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function platformLabel(platform: string): string {
  if (platform === 'instagram') return 'Instagram';
  if (platform === 'whatsapp') return 'WhatsApp';
  if (platform === 'website' || platform === 'web') return 'Website';
  return platform ? platform.toUpperCase() : 'Store';
}

function platformBadgeClass(platform: string): string {
  if (platform === 'instagram') return 'bg-fuchsia-950/60 border-fuchsia-500/40 text-fuchsia-300';
  if (platform === 'whatsapp') return 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300';
  return 'bg-novaro-darkgrey border-novaro-border text-novaro-silver';
}

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<WebsiteOrder[]>([]);

  useEffect(() => {
    const loadData = () => {
      setProducts(ProductService.getAll());
      setCategories(CategoryService.getAll());
      setOrders(OrderService.getAll());
    };
    loadData();

    const unsubP = ProductService.subscribe(loadData);
    const unsubC = CategoryService.subscribe(loadData);
    const unsubO = OrderService.subscribe(loadData);

    return () => {
      unsubP();
      unsubC();
      unsubO();
    };
  }, []);

  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.status === 'active').length;
  const draftProducts = products.filter((p) => p.status === 'draft').length;
  const totalCategories = categories.length;
  const lowStockProducts = products.filter(
    (p) => p.totalStock <= 25 || p.sizes.some((s) => s.stock <= 2)
  );
  const soldOutProducts = products.filter((p) => p.totalStock === 0).length;
  const orderStats = getOrderStats(orders);

  const recentOrders = [...orders]
    .sort((a, b) => {
      const timeA = new Date(getOrderDate(a)).getTime();
      const timeB = new Date(getOrderDate(b)).getTime();
      return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0);
    })
    .slice(0, 5);

  const recentUpdates = [...products]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Executive <span className="text-metallic">Dashboard</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Real-time catalog and order metrics derived from the active data repository.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/admin/products/new"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-novaro-silver text-black font-bold text-xs uppercase tracking-wider transition-all shadow-glow-sm flex items-center space-x-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Product</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Products"
          value={totalProducts}
          subtitle="Catalog repository"
          icon={Package}
          badge="In Catalog"
          badgeType="neutral"
        />

        <StatCard
          title="Active Products"
          value={activeProducts}
          subtitle="Visible on storefront"
          icon={CheckCircle2}
          badge="Live Online"
          badgeType="success"
        />

        <StatCard
          title="Draft Products"
          value={draftProducts}
          subtitle="Hidden from customers"
          icon={Layers}
          badge="Unpublished"
          badgeType="info"
        />

        <StatCard
          title="Total Categories"
          value={totalCategories}
          subtitle="Footwear collections"
          icon={FolderTree}
          badge="Active Taxonomy"
          badgeType="neutral"
        />

        <StatCard
          title="Low Stock Alerts"
          value={lowStockProducts.length}
          subtitle="Critical size counts"
          icon={AlertTriangle}
          badge={lowStockProducts.length > 0 ? 'Requires Restock' : 'Optimal'}
          badgeType={lowStockProducts.length > 0 ? 'warning' : 'success'}
        />

        <StatCard
          title="Sold-Out Products"
          value={soldOutProducts}
          subtitle="Zero pairs available"
          icon={PackageX}
          badge={soldOutProducts > 0 ? 'Out of Stock' : 'Fully Stocked'}
          badgeType={soldOutProducts > 0 ? 'warning' : 'success'}
        />

        <StatCard
          title="Recorded Orders"
          value={orderStats.total}
          subtitle="All-time submissions"
          icon={ShoppingBag}
          badge="Captured"
          badgeType="neutral"
        />

        <StatCard
          title="Pending Orders"
          value={orderStats.pending}
          subtitle="Awaiting confirmation"
          icon={Clock}
          badge={orderStats.pending > 0 ? 'Action Needed' : 'Clear'}
          badgeType={orderStats.pending > 0 ? 'warning' : 'success'}
        />

        <StatCard
          title="Confirmed Orders"
          value={orderStats.confirmed}
          subtitle="Ready to fulfill"
          icon={BadgeCheck}
          badge="Confirmed"
          badgeType="success"
        />

        <StatCard
          title="Completed Orders"
          value={orderStats.completed}
          subtitle="Fulfilled orders"
          icon={CheckCircle2}
          badge="Delivered"
          badgeType="info"
        />
      </div>

      <div className="p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-widest text-novaro-silver font-semibold">
            Quick Actions
          </span>
          <span className="text-[10px] text-novaro-muted">One-click operations</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Link
            href="/admin/orders"
            className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border hover:border-novaro-silver/50 transition-all flex flex-col items-center text-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-novaro-darkgrey flex items-center justify-center text-white group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Orders
            </span>
            <span className="text-[10px] text-novaro-muted">Review recorded orders</span>
          </Link>

          <Link
            href="/admin/products/new"
            className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border hover:border-novaro-silver/50 transition-all flex flex-col items-center text-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-novaro-darkgrey flex items-center justify-center text-white group-hover:scale-110 transition-transform">
              <PlusCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Add Product
            </span>
            <span className="text-[10px] text-novaro-muted">Create new silhouette</span>
          </Link>

          <Link
            href="/admin/inventory"
            className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border hover:border-novaro-silver/50 transition-all flex flex-col items-center text-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-novaro-darkgrey flex items-center justify-center text-white group-hover:scale-110 transition-transform">
              <Boxes className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Inventory Matrix
            </span>
            <span className="text-[10px] text-novaro-muted">Size-by-size stock</span>
          </Link>

          <Link
            href="/admin/categories"
            className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border hover:border-novaro-silver/50 transition-all flex flex-col items-center text-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-novaro-darkgrey flex items-center justify-center text-white group-hover:scale-110 transition-transform">
              <FolderTree className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Categories
            </span>
            <span className="text-[10px] text-novaro-muted">Manage taxonomy</span>
          </Link>

          <Link
            href="/admin/settings"
            className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border hover:border-novaro-silver/50 transition-all flex flex-col items-center text-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-novaro-darkgrey flex items-center justify-center text-white group-hover:scale-110 transition-transform">
              <Settings className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Store Settings
            </span>
            <span className="text-[10px] text-novaro-muted">WhatsApp & Rates</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-novaro-border">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Recent Orders
              </h3>
              <p className="text-[11px] text-novaro-muted">
                Last five orders recorded from the storefront
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-mono uppercase tracking-widest text-novaro-silver hover:text-white flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center space-y-2 text-center">
              <ShoppingBag className="w-6 h-6 text-novaro-silver/40" />
              <p className="text-xs text-novaro-silver/70">No orders recorded yet.</p>
              <p className="text-[11px] text-novaro-muted">
                New storefront orders will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-novaro-border/60 text-novaro-muted font-mono uppercase tracking-wider">
                    <th className="pb-3 pl-2">Order ID</th>
                    <th className="pb-3">Customer</th>
                    <th className="pb-3">Platform</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Total</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3 pr-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-novaro-border/40">
                  {recentOrders.map((order) => {
                    const status = getOrderStatus(order);
                    const platform = getOrderPlatform(order);
                    const date = getOrderDate(order);
                    return (
                      <tr key={getOrderId(order)} className="hover:bg-novaro-black/40 transition-colors">
                        <td className="py-3 pl-2 font-mono text-white">{getOrderId(order)}</td>
                        <td className="py-3 text-novaro-silver">{getCustomerName(order)}</td>
                        <td className="py-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${platformBadgeClass(platform)}`}
                          >
                            {platformLabel(platform)}
                          </span>
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${getOrderStatusBadgeClass(status)}`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="py-3 font-mono font-medium text-white">
                          {formatPKR(getOrderTotal(order))}
                        </td>
                        <td className="py-3 font-mono text-novaro-silver">
                          {date ? formatOrderDate(date) : '—'}
                        </td>
                        <td className="py-3 pr-2 text-right">
                          <Link
                            href="/admin/orders"
                            className="p-1.5 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white inline-flex items-center"
                            title="View Orders"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-novaro-border">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Recent Product Updates
              </h3>
              <p className="text-[11px] text-novaro-muted">
                Most recently modified catalog entries
              </p>
            </div>
            <Link
              href="/admin/products"
              className="text-xs font-mono uppercase tracking-widest text-novaro-silver hover:text-white flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentUpdates.length === 0 ? (
            <p className="py-6 text-center text-[11px] text-novaro-muted">
              No product updates yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentUpdates.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-novaro-black/60 border border-novaro-border"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                    <p className="text-[10px] text-novaro-muted mt-0.5">
                      {p.category} · Updated {formatDate(p.updatedAt)}
                    </p>
                  </div>
                  <Link
                    href={`/admin/products/${p.id}/edit`}
                    className="flex-shrink-0 p-1.5 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white inline-flex items-center"
                    title="Edit Product"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-novaro-border">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Recent Product Catalog
              </h3>
              <p className="text-[11px] text-novaro-muted">
                Latest footwear models loaded into repository
              </p>
            </div>
            <Link
              href="/admin/products"
              className="text-xs font-mono uppercase tracking-widest text-novaro-silver hover:text-white flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-novaro-border/60 text-novaro-muted font-mono uppercase tracking-wider">
                  <th className="pb-3 pl-2">Product</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Price</th>
                  <th className="pb-3">Stock</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 pr-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-novaro-border/40">
                {products.slice(0, 5).map((p) => (
                  <tr key={p.id} className="hover:bg-novaro-black/40 transition-colors">
                    <td className="py-3 pl-2 flex items-center space-x-3">
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-novaro-darkgrey flex-shrink-0 border border-novaro-border">
                        <Image
                          src={p.primaryImage || p.images[0] || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=200&q=80'}
                          alt={p.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="block font-semibold text-white truncate max-w-[180px]">
                          {p.name}
                        </span>
                        <span className="block text-[10px] font-mono text-novaro-muted truncate">
                          {p.sku}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 text-novaro-silver">
                      {p.category}
                    </td>

                    <td className="py-3 font-mono font-medium text-white">
                      {formatPKR(p.salePrice ?? p.regularPrice)}
                    </td>

                    <td className="py-3 font-mono">
                      <span className={p.totalStock <= 20 ? 'text-amber-400 font-bold' : 'text-novaro-silver'}>
                        {p.totalStock} pairs
                      </span>
                    </td>

                    <td className="py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                          p.status === 'active'
                            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                            : 'bg-novaro-darkgrey border-novaro-border text-novaro-muted'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>

                    <td className="py-3 pr-2 text-right">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="p-1.5 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white inline-flex items-center"
                        title="Edit Product"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-novaro-border">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Category Stock Breakdown
              </h3>
              <Link
                href="/admin/categories"
                className="text-xs text-novaro-silver hover:text-white"
              >
                Manage
              </Link>
            </div>

            <div className="space-y-3">
              {categories.map((c) => {
                const count = CategoryService.getProductsCount(c.id, c.name);
                const percent = Math.min(100, (count / (totalProducts || 1)) * 100);

                return (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white font-medium">{c.name}</span>
                      <span className="text-novaro-silver font-mono">{count} designs</span>
                    </div>
                    <div className="w-full h-1.5 bg-novaro-black rounded-full overflow-hidden">
                      <div
                        className="h-full bg-novaro-silver rounded-full"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-novaro-black to-novaro-charcoal border border-novaro-border/80 space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-white">
              <Sparkles className="w-3.5 h-3.5 text-novaro-silver" />
              <span>Future Integration Ready</span>
            </div>
            <p className="text-[11px] text-novaro-silver/70 leading-relaxed">
              StorageService is decoupled using repository pattern. Once ready, connect Firebase Firestore or Supabase by replacing the persistence adapter in `src/services/product-service.ts`.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
