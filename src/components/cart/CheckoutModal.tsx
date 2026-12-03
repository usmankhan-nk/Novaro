'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, MessageCircle, Instagram, MapPin, Phone, User, FileText, CheckCircle2, Copy, ExternalLink, AlertCircle } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { CheckoutFormData, OrderItemRecord, WebsiteOrder } from '@/types/order';
import { generateInstagramOrderMessage, generateWhatsAppOrderMessage } from '@/lib/whatsapp';
import {
  formatPKR,
  generateOrderSubmissionId,
  isValidOrderSubmissionId,
  isValidPakistanWhatsAppNumber,
  normalizePakistanWhatsAppNumber,
} from '@/lib/utils';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { createCloudOrder, OrderService } from '@/services/order-service';
import { isCloudPersistence, StorageService } from '@/services/storage-service';
import { useModalDismiss } from '@/hooks/useModalDismiss';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUBMISSION_STORAGE_KEY = 'novaro_checkout_submission_id';

const EMPTY_FORM_DATA: CheckoutFormData = {
  fullName: '',
  phone: '',
  city: 'Lahore',
  address: '',
  orderNotes: '',
};

function getOrCreateSubmissionId(): string {
  const stored = StorageService.getItem<string | null>(SUBMISSION_STORAGE_KEY, null);
  if (isValidOrderSubmissionId(stored)) return stored;

  const submissionId = generateOrderSubmissionId();
  StorageService.setItem(SUBMISSION_STORAGE_KEY, submissionId);
  return submissionId;
}

function clearStoredSubmissionId(): void {
  StorageService.removeItem(SUBMISSION_STORAGE_KEY);
}

function detachPopupOpener(popup: Window | null): void {
  if (!popup) return;
  try {
    popup.opener = null;
  } catch {
    return;
  }
}

export default function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const { items, subtotal, deliveryCharge, total, clearCart } = useCart();
  const settings = useStoreSettings();
  const [formData, setFormData] = useState<CheckoutFormData>(EMPTY_FORM_DATA);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [flow, setFlow] = useState<'form' | 'whatsapp' | 'whatsapp-blocked' | 'instagram'>('form');
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedOrder, setSavedOrder] = useState<WebsiteOrder | null>(null);
  const [orderId, setOrderId] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const handleBackdropClick = useModalDismiss(isOpen, onClose);

  useEffect(() => {
    if (isOpen) setOrderId(getOrCreateSubmissionId());
  }, [isOpen]);

  const isInstagram = settings.orderPlatform === 'instagram';

  const instagramMessage = useMemo(() => {
    if (savedOrder) return savedOrder.message;
    return generateInstagramOrderMessage({
      customer: formData,
      items,
      subtotal,
      deliveryCharge,
      grandTotal: total,
      orderId,
    });
  }, [savedOrder, formData, items, subtotal, deliveryCharge, total, orderId]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (items.length === 0) newErrors.items = 'Your bag is empty. Add a product before checkout.';
    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
    else if (formData.phone.trim().length < 10) newErrors.phone = 'Please enter a valid phone number';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.address.trim()) newErrors.address = 'Complete delivery address is required';
    if (!isInstagram && !isValidPakistanWhatsAppNumber(settings.whatsappNumber)) {
      newErrors.platform = 'Configured WhatsApp number is invalid. Please update it in Admin Settings.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      const orderItems: OrderItemRecord[] = items.map((item) => ({
        productId: item.product.id,
        productSlug: item.product.slug,
        name: item.product.name,
        image: item.product.primaryImage || item.product.images[0] || '',
        sku: item.product.sku,
        selectedSize: item.selectedSize,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.unitPrice * item.quantity,
      }));

      const submissionId = orderId || getOrCreateSubmissionId();
      if (!orderId) setOrderId(submissionId);
      const messageParams = {
        customer: formData,
        items,
        subtotal,
        deliveryCharge,
        grandTotal: total,
        orderId: submissionId,
      };
      const cloud = isCloudPersistence();
      let order: WebsiteOrder;

      if (isInstagram) {
        const message = generateInstagramOrderMessage(messageParams);
        const input = {
          submissionId,
          customer: formData,
          platform: 'instagram' as const,
          items: orderItems,
          subtotal,
          deliveryCharge,
          finalTotal: total,
          receivingDestination: settings.instagramUrl,
          message,
        };

        order = cloud ? await createCloudOrder(input) : await OrderService.create(input);
        setSavedOrder(order);
        setFlow('instagram');
        clearCart();
        clearStoredSubmissionId();
      } else {
        const message = generateWhatsAppOrderMessage({
          ...messageParams,
          whatsappNumber: settings.whatsappNumber,
        });
        const phone = normalizePakistanWhatsAppNumber(settings.whatsappNumber);
        const input = {
          submissionId,
          customer: formData,
          platform: 'whatsapp' as const,
          items: orderItems,
          subtotal,
          deliveryCharge,
          finalTotal: total,
          receivingDestination: phone,
          message,
        };

        order = cloud ? await createCloudOrder(input) : await OrderService.create(input);
        setSavedOrder(order);
        const destination = order.receivingDestination || phone;
        const confirmedMessage = order.message || message;
        const url = `https://wa.me/${destination}?text=${encodeURIComponent(confirmedMessage)}`;
        setWhatsappUrl(url);
        const opened = window.open(url, '_blank');

        if (opened) {
          detachPopupOpener(opened);
          clearCart();
          clearStoredSubmissionId();
          setFlow('whatsapp');
        } else {
          setFlow('whatsapp-blocked');
        }
      }
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        submit:
          error instanceof Error && error.message
            ? error.message
            : 'Your order could not be saved. Please try again or contact support.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyOrderDetails = async () => {
    try {
      await navigator.clipboard.writeText(savedOrder?.message || instagramMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrors((prev) => ({ ...prev, copy: 'Could not copy automatically. Please copy the message manually.' }));
    }
  };

  const continueToInstagram = () => {
    const destination = savedOrder?.receivingDestination || settings.instagramUrl;
    window.open(destination, '_blank', 'noopener,noreferrer');
  };

  const closeAndReset = () => {
    clearStoredSubmissionId();
    setFormData(EMPTY_FORM_DATA);
    setFlow('form');
    setErrors({});
    setCopied(false);
    setSavedOrder(null);
    setOrderId('');
    setWhatsappUrl('');
    setIsSubmitting(false);
    onClose();
  };

  const title = isInstagram ? 'Order via Instagram' : 'Direct WhatsApp Checkout';
  const subtitle = isInstagram
    ? 'Copy your order details and send them via Instagram DM'
    : 'Fast concierge order processing via WhatsApp';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-lg bg-novaro-charcoal border border-novaro-border rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="p-5 border-b border-novaro-border flex items-center justify-between bg-novaro-black/60">
          <div className="flex items-center space-x-2.5">
            <div className={`w-8 h-8 rounded-full border flex items-center justify-center ${isInstagram ? 'bg-fuchsia-950/50 border-fuchsia-500/40' : 'bg-emerald-950/80 border-emerald-500/40'}`}>
              {isInstagram ? <Instagram className="w-4 h-4 text-fuchsia-300" /> : <MessageCircle className="w-4 h-4 text-emerald-400" />}
            </div>
            <div>
              <h3 id="checkout-modal-title" className="text-base font-bold text-white tracking-wide">{title}</h3>
              <p className="text-[11px] text-novaro-muted">{subtitle}</p>
            </div>
          </div>
          <button onClick={closeAndReset} aria-label="Close Checkout" className="w-8 h-8 rounded-full border border-novaro-border hover:border-novaro-silver/60 flex items-center justify-center text-novaro-silver hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {flow === 'whatsapp' && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center mx-auto text-emerald-400 animate-pulse">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold text-white">WhatsApp Order Link Created</h4>
              <p className="text-xs text-novaro-silver/80 max-w-sm mx-auto leading-relaxed">
                Your order has been saved. WhatsApp has been opened with your prefilled order. Please press <strong>Send</strong> in WhatsApp to submit your order.
              </p>
              <p className="text-[11px] text-novaro-muted">Saved Order Reference: <span className="text-white font-mono">#{savedOrder?.id || orderId}</span></p>
              <p className="text-[11px] text-novaro-muted">Destination: {savedOrder?.receivingDestination || normalizePakistanWhatsAppNumber(settings.whatsappNumber)}</p>
              <button onClick={closeAndReset} className="w-full py-3.5 rounded-xl bg-novaro-white text-novaro-black font-semibold text-xs uppercase tracking-widest hover:bg-novaro-silver transition-all">Close & Return to Store</button>
            </div>
          )}

          {flow === 'whatsapp-blocked' && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-950/80 border border-amber-500/50 flex items-center justify-center mx-auto text-amber-300">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold text-white">Order Saved — Open WhatsApp</h4>
              <p className="text-xs text-novaro-silver/80 max-w-sm mx-auto leading-relaxed">
                Your popup blocker prevented WhatsApp from opening automatically. Your order is already saved, so use the button below to open the prefilled message and press <strong>Send</strong>.
              </p>
              <p className="text-[11px] text-novaro-muted">Saved Order Reference: <span className="text-white font-mono">#{savedOrder?.id || orderId}</span></p>
              <p className="text-[11px] text-novaro-muted">Destination: {savedOrder?.receivingDestination || normalizePakistanWhatsAppNumber(settings.whatsappNumber)}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    clearCart();
                    clearStoredSubmissionId();
                    closeAndReset();
                  }}
                  className="py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs uppercase tracking-widest font-semibold flex items-center justify-center space-x-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open WhatsApp</span>
                </a>
                <button onClick={copyOrderDetails} className="py-3.5 rounded-xl border border-novaro-border hover:border-emerald-400/50 text-white text-xs uppercase tracking-widest font-semibold flex items-center justify-center space-x-2">
                  <Copy className="w-4 h-4" />
                  <span>{copied ? 'Copied!' : 'Copy Message'}</span>
                </button>
              </div>
              <button onClick={closeAndReset} className="w-full py-3 rounded-xl border border-novaro-border text-novaro-silver text-xs uppercase tracking-widest hover:text-white hover:border-novaro-silver/60 transition-all">Close & Return to Store</button>
            </div>
          )}

          {flow === 'instagram' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 text-xs text-emerald-100">
                <p className="font-semibold mb-1">Order saved with reference <span className="font-mono">#{savedOrder?.id || orderId}</span>.</p>
                <p className="text-emerald-200/80">Copy the message below and send it via Instagram Direct Messages. Saving and copying are separate actions, so this will not create duplicate orders.</p>
              </div>
              <div className="p-3.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-950/20 text-xs text-fuchsia-100">
                <p className="font-semibold mb-1">Send this order message to NOVARO through Instagram Direct Messages (DM).</p>
                <p className="text-fuchsia-200/80">Instagram does not support auto-prefilled DM sending from a website link, so copy the message and send it manually after opening our profile.</p>
              </div>
              <textarea readOnly aria-label="Saved Instagram order message" value={instagramMessage} className="w-full min-h-[260px] bg-novaro-black/80 border border-novaro-border rounded-xl p-3.5 text-xs text-novaro-silver font-mono whitespace-pre-wrap" />
              {errors.copy && <p className="text-[11px] text-red-400">{errors.copy}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button onClick={copyOrderDetails} className="py-3.5 rounded-xl border border-novaro-border hover:border-fuchsia-400/50 text-white text-xs uppercase tracking-widest font-semibold flex items-center justify-center space-x-2">
                  <Copy className="w-4 h-4" />
                  <span>{copied ? 'Copied!' : 'Copy Order Details'}</span>
                </button>
                <button onClick={continueToInstagram} className="py-3.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs uppercase tracking-widest font-semibold flex items-center justify-center space-x-2">
                  <ExternalLink className="w-4 h-4" />
                  <span>Continue to Instagram</span>
                </button>
              </div>
              <p className="text-[11px] text-novaro-muted text-center">Profile: {settings.instagramUrl}</p>
            </div>
          )}

          {flow === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3.5 bg-novaro-black/60 rounded-xl border border-novaro-border flex items-center justify-between text-xs">
                <div>
                  <span className="text-novaro-muted block">Items in Bag</span>
                  <span className="font-semibold text-white">{items.length} product(s)</span>
                </div>
                <div className="text-right">
                  <span className="text-novaro-muted block">Total Payable</span>
                  <span className="font-bold text-base text-white font-mono">{formatPKR(total)}</span>
                </div>
              </div>

              {errors.items && (
                <div className="p-3 rounded-xl border border-red-500/40 bg-red-950/30 text-[11px] text-red-300 flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 mt-0.5" />
                  <span>{errors.items}</span>
                </div>
              )}

              {errors.platform && (
                <div className="p-3 rounded-xl border border-red-500/40 bg-red-950/30 text-[11px] text-red-300 flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 mt-0.5" />
                  <span>{errors.platform}</span>
                </div>
              )}

              {errors.submit && (
                <div className="p-3 rounded-xl border border-red-500/40 bg-red-950/30 text-[11px] text-red-300 flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 mt-0.5" />
                  <span>{errors.submit}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="checkout-full-name" className="text-xs uppercase tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5"><User className="w-3.5 h-3.5 text-novaro-muted" /><span>Full Name *</span></label>
                <input id="checkout-full-name" type="text" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} placeholder="e.g. Hamza Tariq" className={`w-full bg-novaro-black/80 border ${errors.fullName ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors`} />
                {errors.fullName && <p className="text-[11px] text-red-400">{errors.fullName}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="checkout-phone" className="text-xs uppercase tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5"><Phone className="w-3.5 h-3.5 text-novaro-muted" /><span>Phone Number *</span></label>
                  <input id="checkout-phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="0312 2941385" className={`w-full bg-novaro-black/80 border ${errors.phone ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors`} />
                  {errors.phone && <p className="text-[11px] text-red-400">{errors.phone}</p>}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="checkout-city" className="text-xs uppercase tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5"><MapPin className="w-3.5 h-3.5 text-novaro-muted" /><span>City *</span></label>
                  <input id="checkout-city" type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} placeholder="Lahore, Karachi, Islamabad..." className={`w-full bg-novaro-black/80 border ${errors.city ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors`} />
                  {errors.city && <p className="text-[11px] text-red-400">{errors.city}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-address" className="text-xs uppercase tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5"><MapPin className="w-3.5 h-3.5 text-novaro-muted" /><span>Complete Address *</span></label>
                <textarea id="checkout-address" rows={2} value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="House/Apartment #, Street, Sector / Area" className={`w-full bg-novaro-black/80 border ${errors.address ? 'border-red-500' : 'border-novaro-border'} rounded-xl p-3 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors resize-none`} />
                {errors.address && <p className="text-[11px] text-red-400">{errors.address}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-order-notes" className="text-xs uppercase tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5"><FileText className="w-3.5 h-3.5 text-novaro-muted" /><span>Order Notes (Optional)</span></label>
                <input id="checkout-order-notes" type="text" value={formData.orderNotes} onChange={(e) => setFormData({ ...formData, orderNotes: e.target.value })} placeholder="e.g. Deliver between 2-6 PM, wide foot fit" className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors" />
              </div>

              <div className="pt-2">
                <button type="submit" disabled={isSubmitting} className={`w-full py-4 rounded-xl text-white font-bold text-xs uppercase tracking-[0.2em] shadow-lg transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed ${isInstagram ? 'bg-fuchsia-600 hover:bg-fuchsia-500 shadow-fuchsia-950/40' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/40'}`}>
                  {isInstagram ? <Instagram className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
                  <span>{isSubmitting ? 'Saving Order...' : isInstagram ? 'Continue with Instagram Order' : 'Send Order to WhatsApp'}</span>
                </button>
                <p className="text-[11px] text-novaro-muted text-center mt-2.5 leading-relaxed">
                  {isInstagram
                    ? 'Your order is saved immediately, then you get a copyable order summary and a button to open NOVARO on Instagram.'
                    : 'Your order is saved first. WhatsApp will open with a prefilled message; please press Send to submit your order.'}
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
