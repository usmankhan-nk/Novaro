'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Search,
  Filter,
  Eye,
  X,
  Copy,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Instagram,
  ExternalLink,
  Clock,
  Package,
  ShoppingBag,
  CircleDot,
  CheckCheck,
  Ban,
  Info,
  FileText,
  User,
  StickyNote,
  History,
  Save,
} from 'lucide-react';
import { OrderStatus, WebsiteOrder } from '@/types/order';
import { OrderService } from '@/services/order-service';
import {
  ORDER_STATUSES,
  buildCustomerContactText,
  buildOrderSummaryText,
  buildOrderWhatsAppUrl,
  formatOrderDate,
  getOrderStats,
  getOrderStatusBadgeClass,
} from '@/lib/order';
import { formatPKR } from '@/lib/utils';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import StatCard from '@/components/admin/StatCard';
import { useModalDismiss } from '@/hooks/useModalDismiss';

type DateFilter = 'all' | 'today' | '7days' | '30days' | 'custom';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

function getLocalDateKey(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function AdminOrdersPage() {
  const settings = useStoreSettings();
  const [orders, setOrders] = useState<WebsiteOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'whatsapp' | 'instagram'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [customDate, setCustomDate] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [copiedField, setCopiedField] = useState<'contact' | 'summary' | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setOrders(OrderService.getAll());
    const unsubscribe = OrderService.subscribe((nextOrders) => setOrders(nextOrders));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timeout);
  }, [toast]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );
  const handleOrderModalBackdrop = useModalDismiss(Boolean(selectedOrder), () => setSelectedOrderId(null));

  useEffect(() => {
    setNoteDraft(selectedOrder?.internalNotes ?? '');
  }, [selectedOrder?.id, selectedOrder?.internalNotes]);

  const stats = useMemo(() => getOrderStats(orders), [orders]);

  const filteredOrders = useMemo(() => {
    let result = [...orders];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter(
        (order) =>
          order.id.toLowerCase().includes(query) ||
          order.customer.fullName.toLowerCase().includes(query)
      );
    }

    if (platformFilter !== 'all') {
      result = result.filter((order) => order.platform === platformFilter);
    }

    if (statusFilter !== 'all') {
      result = result.filter((order) => order.status === statusFilter);
    }

    if (dateFilter === 'today') {
      const today = getLocalDateKey(new Date().toISOString());
      result = result.filter((order) => getLocalDateKey(order.createdAt) === today);
    } else if (dateFilter === '7days' || dateFilter === '30days') {
      const days = dateFilter === '7days' ? 7 : 30;
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      result = result.filter((order) => {
        const time = new Date(order.createdAt).getTime();
        return !Number.isNaN(time) && time >= cutoff;
      });
    } else if (dateFilter === 'custom' && customDate) {
      result = result.filter((order) => getLocalDateKey(order.createdAt) === customDate);
    }

    return result;
  }, [orders, searchQuery, platformFilter, statusFilter, dateFilter, customDate]);

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ message, type });
  };

  const handleStatusChange = async (order: WebsiteOrder, value: string) => {
    if (!ORDER_STATUSES.includes(value as OrderStatus)) return;
    setIsSaving(true);
    try {
      const updated = await OrderService.updateStatus(order.id, value as OrderStatus);
      if (!updated) {
        showToast('Order could not be found.', 'error');
        return;
      }
      setOrders(OrderService.getAll());
      showToast(`${order.id} updated to ${value}.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update the order status.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedOrder) return;
    setIsSaving(true);
    try {
      const updated = await OrderService.addInternalNote(selectedOrder.id, noteDraft);
      if (!updated) {
        showToast('Order could not be found.', 'error');
        return;
      }
      setOrders(OrderService.getAll());
      showToast('Internal note saved.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not save the internal note.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const copyText = async (value: string, field: 'contact' | 'summary') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField((current) => (current === field ? null : current)), 2200);
    } catch {
      showToast('Could not copy automatically. Please copy manually.', 'error');
    }
  };

  const openExternal = (url: string, errorMessage: string) => {
    if (!url) {
      showToast(errorMessage, 'error');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Order <span className="text-metallic">Management</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Website checkout orders saved in the active data repository with live status updates.
          </p>
        </div>
      </div>

      {toast && (
        <div className={`p-3.5 rounded-2xl border flex items-center space-x-2.5 text-xs ${toast.type === 'error' ? 'bg-red-950/80 border-red-500/40 text-red-300' : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'}`}>
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4 flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="p-4 sm:p-5 rounded-2xl border border-sky-500/30 bg-sky-950/20 flex items-start space-x-3">
        <Info className="w-4 h-4 text-sky-300 mt-0.5 flex-shrink-0" />
        <p className="text-[11px] text-sky-100/90 leading-relaxed">
          Orders submitted through the website checkout are saved here automatically. Incoming WhatsApp or Instagram messages are not connected to this admin view, so external conversations are not shown or represented as orders.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <StatCard title="Total Orders" value={stats.total} subtitle="Saved checkouts" icon={ShoppingBag} />
        <StatCard title="New" value={stats.newCount} subtitle="Awaiting review" icon={CircleDot} badgeType="info" />
        <StatCard title="Pending" value={stats.pending} subtitle="Not confirmed" icon={Clock} badgeType="warning" />
        <StatCard title="Confirmed" value={stats.confirmed} subtitle="Accepted orders" icon={CheckCircle2} badgeType="success" />
        <StatCard title="Completed" value={stats.completed} subtitle="Delivered" icon={CheckCheck} badgeType="success" />
        <StatCard title="Cancelled" value={stats.cancelled} subtitle="Closed orders" icon={Ban} />
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border shadow-lg space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-novaro-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order ID or customer name..."
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as 'all' | 'whatsapp' | 'instagram')}
              aria-label="Filter by platform"
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            >
              <option value="all">All Platforms</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
              aria-label="Filter by status"
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              aria-label="Filter by date"
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="custom">Custom Date</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={customDate}
              onChange={(e) => {
                setCustomDate(e.target.value);
                setDateFilter('custom');
              }}
              aria-label="Custom order date"
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-novaro-muted">
          <span className="flex items-center space-x-1.5">
            <Filter className="w-3.5 h-3.5" />
            <span>Showing {filteredOrders.length} of {orders.length} saved orders</span>
          </span>
          <span>{formatPKR(filteredOrders.reduce((sum, order) => sum + order.finalTotal, 0))} filtered value</span>
        </div>
      </div>

      <div className="rounded-3xl bg-novaro-charcoal/80 border border-novaro-border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="bg-novaro-black/60 border-b border-novaro-border text-novaro-muted font-mono uppercase tracking-wider">
                <th className="py-3.5 pl-6">Order</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Platform</th>
                <th className="py-3.5 px-4">Items</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Placed</th>
                <th className="py-3.5 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-novaro-border/40">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <ShoppingBag className="w-8 h-8 text-novaro-muted mx-auto mb-3" />
                    <p className="text-sm font-semibold text-white">No saved website orders found</p>
                    <p className="text-[11px] text-novaro-muted mt-1">
                      {orders.length === 0
                        ? 'Orders placed through the storefront checkout will appear here.'
                        : 'Adjust the search or filters to see more orders.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-novaro-black/40 transition-colors">
                    <td className="py-4 pl-6">
                      <span className="font-mono font-bold text-white block">#{order.id}</span>
                      <span className="text-[10px] text-novaro-muted block">{order.source}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-semibold text-white block">{order.customer.fullName}</span>
                      <span className="text-[10px] text-novaro-muted block">{order.customer.phone}</span>
                      <span className="text-[10px] text-novaro-muted block">{order.customer.city}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${order.platform === 'whatsapp' ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300' : 'bg-fuchsia-950/40 border-fuchsia-500/40 text-fuchsia-300'}`}>
                        {order.platform === 'whatsapp' ? <MessageCircle className="w-3 h-3" /> : <Instagram className="w-3 h-3" />}
                        <span>{order.platform}</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono text-novaro-silver">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} units
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-white">{formatPKR(order.finalTotal)}</td>
                    <td className="py-4 px-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider ${getOrderStatusBadgeClass(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono text-[11px] text-novaro-muted">
                      <span className="block">{formatOrderDate(order.createdAt)}</span>
                    </td>
                    <td className="py-4 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white transition-colors"
                        title="View Order Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          onClick={handleOrderModalBackdrop}
        >
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-novaro-charcoal border border-novaro-border rounded-3xl shadow-2xl">
            <div className="sticky top-0 z-10 p-5 sm:p-6 border-b border-novaro-border bg-novaro-black/80 backdrop-blur flex items-start justify-between gap-4">
              <div>
                <h2 id="order-detail-title" className="text-lg sm:text-xl font-black uppercase tracking-tight text-white">
                  Order <span className="font-mono">#{selectedOrder.id}</span>
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider ${getOrderStatusBadgeClass(selectedOrder.status)}`}>
                    {selectedOrder.status}
                  </span>
                  <span className="text-[10px] font-mono text-novaro-muted">Placed {formatOrderDate(selectedOrder.createdAt)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Close order details"
                className="w-8 h-8 rounded-full border border-novaro-border hover:border-novaro-silver flex items-center justify-center text-novaro-silver hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-3">
                  <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-white">
                    <User className="w-4 h-4 text-novaro-silver" />
                    <span>Customer</span>
                  </div>
                  <div className="space-y-1 text-[11px] text-novaro-silver">
                    <p><span className="text-novaro-muted">Name:</span> <span className="text-white font-semibold">{selectedOrder.customer.fullName}</span></p>
                    <p><span className="text-novaro-muted">Phone:</span> <span className="font-mono">{selectedOrder.customer.phone}</span></p>
                    <p><span className="text-novaro-muted">City:</span> {selectedOrder.customer.city}</p>
                    <p><span className="text-novaro-muted">Address:</span> {selectedOrder.customer.address}</p>
                    <p><span className="text-novaro-muted">Order Notes:</span> {selectedOrder.customer.orderNotes?.trim() || 'None'}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => copyText(buildCustomerContactText(selectedOrder), 'contact')}
                      className="py-2.5 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center space-x-2"
                    >
                      {copiedField === 'contact' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === 'contact' ? 'Copied Contact' : 'Copy Customer Contact'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(buildOrderSummaryText(selectedOrder), 'summary')}
                      className="py-2.5 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center space-x-2"
                    >
                      {copiedField === 'summary' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === 'summary' ? 'Copied Summary' : 'Copy Full Order Summary'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openExternal(buildOrderWhatsAppUrl(selectedOrder), 'Customer phone number is not valid for WhatsApp.')}
                      className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center space-x-2"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Open Customer WhatsApp</span>
                    </button>
                    {settings.instagramUrl && (
                      <button
                        type="button"
                        onClick={() => openExternal(settings.instagramUrl, 'No Instagram profile is configured.')}
                        className="py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center space-x-2"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        <span>Open Store Instagram</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-white">
                      <Package className="w-4 h-4 text-novaro-silver" />
                      <span>Order Control</span>
                    </div>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider ${getOrderStatusBadgeClass(selectedOrder.status)}`}>
                      {selectedOrder.status}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="order-status-select" className="text-[10px] uppercase tracking-wider text-novaro-silver font-medium">Status</label>
                    <select
                      id="order-status-select"
                      value={selectedOrder.status}
                      onChange={(e) => void handleStatusChange(selectedOrder, e.target.value)}
                      disabled={isSaving}
                      className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="order-internal-note" className="text-[10px] uppercase tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                      <StickyNote className="w-3.5 h-3.5 text-novaro-muted" />
                      <span>Internal Notes</span>
                    </label>
                    <textarea
                      id="order-internal-note"
                      rows={3}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Private notes for your team..."
                      className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl p-3 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors resize-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveNote()}
                      disabled={isSaving}
                      className="w-full py-2.5 rounded-xl bg-white hover:bg-novaro-silver text-novaro-black text-[10px] uppercase tracking-widest font-bold flex items-center justify-center space-x-2 disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Internal Note'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t border-novaro-border/60 pt-3 text-[10px] text-novaro-muted">
                    <p><span className="block">Platform</span><span className="text-white uppercase">{selectedOrder.platform}</span></p>
                    <p><span className="block">Destination</span><span className="text-white break-all">{selectedOrder.receivingDestination || 'Not specified'}</span></p>
                    <p><span className="block">Created</span><span className="text-white">{formatOrderDate(selectedOrder.createdAt)}</span></p>
                    <p><span className="block">Updated</span><span className="text-white">{formatOrderDate(selectedOrder.updatedAt)}</span></p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-3">
                <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-white">
                  <ShoppingBag className="w-4 h-4 text-novaro-silver" />
                  <span>Itemized Products</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-novaro-border text-novaro-muted uppercase tracking-wider font-mono">
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 px-3">Reference</th>
                        <th className="py-2 px-3">Size</th>
                        <th className="py-2 px-3">Qty</th>
                        <th className="py-2 px-3">Unit Price</th>
                        <th className="py-2 pl-3 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-novaro-border/40">
                      {selectedOrder.items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-novaro-muted">No saved items.</td>
                        </tr>
                      ) : (
                        selectedOrder.items.map((item, index) => (
                          <tr key={`${item.productId}-${item.selectedSize}-${index}`}>
                            <td className="py-3 pr-3">
                              <div className="flex items-center space-x-3">
                                <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-novaro-darkgrey border border-novaro-border flex-shrink-0">
                                  {item.image ? (
                                    <Image src={item.image} alt={item.name} fill unoptimized sizes="48px" className="object-cover" />
                                  ) : (
                                    <Package className="w-4 h-4 text-novaro-muted absolute inset-0 m-auto" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-white font-semibold truncate max-w-[220px]">{item.name}</span>
                                  <span className="block text-[10px] text-novaro-muted truncate max-w-[220px]">ID: {item.productId}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-novaro-silver">
                              <span className="block">SKU: {item.sku || 'N/A'}</span>
                              <span className="block text-[10px] text-novaro-muted truncate max-w-[150px]">Slug: {item.productSlug || 'N/A'}</span>
                            </td>
                            <td className="py-3 px-3 text-white">EU {item.selectedSize}</td>
                            <td className="py-3 px-3 font-mono text-white">{item.quantity}</td>
                            <td className="py-3 px-3 font-mono text-novaro-silver">{formatPKR(item.unitPrice)}</td>
                            <td className="py-3 pl-3 text-right font-mono font-bold text-white">{formatPKR(item.lineTotal)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-end gap-1 sm:gap-8 border-t border-novaro-border/60 pt-3 text-xs">
                  <p className="text-novaro-silver">Subtotal: <span className="font-mono text-white">{formatPKR(selectedOrder.subtotal)}</span></p>
                  <p className="text-novaro-silver">Delivery: <span className="font-mono text-white">{selectedOrder.deliveryCharge === 0 ? 'FREE' : formatPKR(selectedOrder.deliveryCharge)}</span></p>
                  <p className="text-white font-bold">Final Total: <span className="font-mono">{formatPKR(selectedOrder.finalTotal)}</span></p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-white">
                    <History className="w-4 h-4 text-novaro-silver" />
                    <span>Status History</span>
                  </div>
                  {selectedOrder.statusHistory.length === 0 ? (
                    <p className="text-[11px] text-novaro-muted">No status history recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedOrder.statusHistory.map((entry, index) => (
                        <div key={`${entry.at}-${index}`} className="flex items-start space-x-2.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-novaro-silver mt-1.5 flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] text-white">
                              <span className="font-mono uppercase">{entry.status}</span>
                              <span className="text-novaro-muted"> - {formatOrderDate(entry.at)}</span>
                            </p>
                            {entry.note && <p className="text-[11px] text-novaro-silver break-words">{entry.note}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-white">
                    <FileText className="w-4 h-4 text-novaro-silver" />
                    <span>Saved Checkout Message</span>
                  </div>
                  <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed text-novaro-silver bg-novaro-black/70 border border-novaro-border/70 rounded-xl p-3">
                    {selectedOrder.message || 'No message saved.'}
                  </pre>
                  <p className="text-[10px] text-novaro-muted flex items-center space-x-1.5">
                    <ExternalLink className="w-3 h-3" />
                    <span>This is the saved checkout message, not a connected external conversation.</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
