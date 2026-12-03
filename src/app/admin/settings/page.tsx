'use client';

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Settings,
  Save,
  RotateCcw,
  CheckCircle2,
  MessageCircle,
  Instagram,
  Mail,
  Truck,
  ExternalLink,
  AlertCircle,
  LayoutGrid,
  Type,
  Image as ImageIcon,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { DEFAULT_STORE_CONFIG } from '@/config/store';
import { StoreSettings, OrderPlatform } from '@/types/settings';
import { Product } from '@/types/product';
import { SettingsService } from '@/services/settings-service';
import { ProductService } from '@/services/product-service';
import {
  normalizePakistanWhatsAppNumber,
  isValidPakistanWhatsAppNumber,
  formatWhatsAppDisplay,
  extractInstagramUsername,
  buildInstagramProfileUrl,
  isValidInstagramInput,
} from '@/lib/utils';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_CONFIG);
  const [activeProducts, setActiveProducts] = useState<Product[]>([]);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSaving, setIsSaving] = useState(false);

  useIsomorphicLayoutEffect(() => {
    setSettings(SettingsService.getSettings());
    const unsub = SettingsService.subscribe((updated) => setSettings(updated));
    return () => unsub();
  }, []);

  useEffect(() => {
    const loadProducts = () => setActiveProducts(ProductService.getActive());
    loadProducts();
    const unsub = ProductService.subscribe(loadProducts);
    return () => unsub();
  }, []);

  const handleChange = (field: keyof StoreSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field as string];
      return next;
    });
  };

  const selectPlatform = (platform: OrderPlatform) => {
    handleChange('orderPlatform', platform);
  };

  const selectedFeaturedIds = settings.featuredProductIds || [];

  const sectionToggles: Array<{ field: keyof StoreSettings; label: string }> = [
    { field: 'showFeaturedSection', label: 'Featured Products' },
    { field: 'showCategoriesSection', label: 'Categories' },
    { field: 'showNewArrivalsSection', label: 'New Arrivals' },
    { field: 'showBestsellersSection', label: 'Bestsellers' },
    { field: 'showInstagramSection', label: 'Instagram Gallery' },
  ];

  const toggleFeaturedProduct = (id: string) => {
    handleChange(
      'featuredProductIds',
      selectedFeaturedIds.includes(id)
        ? selectedFeaturedIds.filter((productId) => productId !== id)
        : [...selectedFeaturedIds, id]
    );
  };

  const moveFeaturedProduct = (id: string, direction: -1 | 1) => {
    const reordered = [...selectedFeaturedIds];
    const index = reordered.indexOf(id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= reordered.length) return;
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    handleChange('featuredProductIds', reordered);
  };

  const validate = () => {
    const next: { [key: string]: string } = {};
    if (!isValidPakistanWhatsAppNumber(settings.whatsappNumber)) {
      next.whatsappNumber = 'Enter a valid Pakistani WhatsApp number (e.g. 03122941385 or 923122941385).';
    }
    if (!extractInstagramUsername(settings.instagramUsername)) {
      next.instagramUsername = 'Instagram username is required.';
    }
    if (!isValidInstagramInput(settings.instagramUsername, settings.instagramUrl)) {
      next.instagramUrl = 'Enter a valid Instagram profile URL (e.g. https://www.instagram.com/novaro.pk/).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const normalizedWa = useMemo(() => normalizePakistanWhatsAppNumber(settings.whatsappNumber), [settings.whatsappNumber]);
  const derivedInstagramUrl = useMemo(
    () => settings.instagramUrl?.trim() || buildInstagramProfileUrl(settings.instagramUsername),
    [settings.instagramUrl, settings.instagramUsername]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const toSave: StoreSettings = {
      ...settings,
      whatsappNumber: normalizedWa || settings.whatsappNumber,
      instagramUsername: extractInstagramUsername(settings.instagramUsername),
      instagramUrl: derivedInstagramUrl,
      featuredProductIds: Array.from(new Set(selectedFeaturedIds)),
    };

    setIsSaving(true);
    setErrors((previous) => ({ ...previous, submit: '' }));
    try {
      const updated = await SettingsService.updateSettings(toSave);
      setSettings(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        submit: error instanceof Error ? error.message : 'Store settings could not be saved.',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset store configuration to initial default values?')) return;

    setIsSaving(true);
    setErrors((previous) => ({ ...previous, submit: '' }));
    try {
      const reset = await SettingsService.resetToDefaults();
      setSettings(reset);
      setErrors({});
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        submit: error instanceof Error ? error.message : 'Store settings could not be reset.',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const testWhatsApp = () => {
    const normalized = normalizePakistanWhatsAppNumber(settings.whatsappNumber);
    if (!/^923\d{9}$/.test(normalized)) {
      setErrors((prev) => ({ ...prev, whatsappNumber: 'Enter a valid Pakistani WhatsApp number before testing.' }));
      return;
    }
    const url = `https://wa.me/${normalized}?text=${encodeURIComponent('NOVARO order receiving test message.')}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openInstagram = () => {
    const url = derivedInstagramUrl;
    if (!isValidInstagramInput(settings.instagramUsername, url)) {
      setErrors((prev) => ({ ...prev, instagramUrl: 'Enter a valid Instagram username/URL before opening.' }));
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 max-w-5xl pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Store <span className="text-metallic">Settings</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Configure order receiving platform, contact destinations, and delivery logistics.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 self-start sm:self-auto">
          <Link
            href="/admin/settings/hero"
            className="px-4 py-2 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs font-mono text-novaro-silver hover:text-white flex items-center justify-center space-x-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Homepage 3D Hero</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs font-mono text-novaro-silver hover:text-white flex items-center justify-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {saved && (
        <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Store settings saved and synchronized to the storefront.</span>
        </div>
      )}

      {errors.submit && (
        <div className="p-3.5 bg-red-950/80 border border-red-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errors.submit}</span>
        </div>
      )}


      <form onSubmit={handleSave} className="space-y-6">
        {/* Order Receiving Method */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-novaro-border/60 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center space-x-2">
              <Settings className="w-4 h-4 text-novaro-silver" />
              <span>Order Receiving Method</span>
            </h2>
            <span className="text-[11px] px-2.5 py-1 rounded-full border border-novaro-border bg-novaro-black/70 text-novaro-silver">
              Active: <span className="text-white font-semibold uppercase">{settings.orderPlatform}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => selectPlatform('whatsapp')}
              className={`text-left p-4 rounded-2xl border transition-all ${
                settings.orderPlatform === 'whatsapp'
                  ? 'border-emerald-500/60 bg-emerald-950/20 shadow-glow-sm'
                  : 'border-novaro-border bg-novaro-black/40 hover:border-novaro-silver/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2 text-white font-semibold">
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>WhatsApp</span>
                </div>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${settings.orderPlatform === 'whatsapp' ? 'border-emerald-400' : 'border-novaro-border'}`}>
                  {settings.orderPlatform === 'whatsapp' && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                </span>
              </div>
              <p className="text-xs text-novaro-silver/80">Send prefilled order inquiries directly to your configured WhatsApp number.</p>
            </button>

            <button
              type="button"
              onClick={() => selectPlatform('instagram')}
              className={`text-left p-4 rounded-2xl border transition-all ${
                settings.orderPlatform === 'instagram'
                  ? 'border-fuchsia-500/50 bg-fuchsia-950/20 shadow-glow-sm'
                  : 'border-novaro-border bg-novaro-black/40 hover:border-novaro-silver/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2 text-white font-semibold">
                  <Instagram className="w-4 h-4 text-fuchsia-300" />
                  <span>Instagram</span>
                </div>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${settings.orderPlatform === 'instagram' ? 'border-fuchsia-300' : 'border-novaro-border'}`}>
                  {settings.orderPlatform === 'instagram' && <span className="w-2 h-2 rounded-full bg-fuchsia-300" />}
                </span>
              </div>
              <p className="text-xs text-novaro-silver/80">Open your Instagram profile and provide a copyable order summary for DM.</p>
            </button>
          </div>

          {/* WhatsApp Settings */}
          <div className={`p-4 sm:p-5 rounded-2xl border ${settings.orderPlatform === 'whatsapp' ? 'border-emerald-500/30 bg-novaro-black/50' : 'border-novaro-border bg-novaro-black/30 opacity-80'}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-wider font-bold text-emerald-300 flex items-center space-x-2">
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Settings</span>
              </h3>
              <button type="button" onClick={testWhatsApp} className="text-[11px] px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/40 flex items-center space-x-1.5">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Test WhatsApp</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">WhatsApp Number</label>
                <input
                  type="text"
                  value={settings.whatsappNumber}
                  onChange={(e) => handleChange('whatsappNumber', e.target.value)}
                  placeholder="03122941385"
                  className={`w-full bg-novaro-black/80 border ${errors.whatsappNumber ? 'border-red-500' : 'border-emerald-500/40'} rounded-xl px-4 py-2.5 text-xs text-white font-mono`}
                />
                {errors.whatsappNumber && <p className="text-[11px] text-red-400 flex items-center space-x-1"><AlertCircle className="w-3 h-3" /><span>{errors.whatsappNumber}</span></p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Current Configured Number</label>
                <div className="w-full bg-novaro-charcoal/70 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono">
                  <div>{formatWhatsAppDisplay(normalizedWa || settings.whatsappNumber) || 'Not configured'}</div>
                  <div className="text-[11px] text-novaro-muted mt-1">Normalized for wa.me: {normalizedWa || '—'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Instagram Settings */}
          <div className={`p-4 sm:p-5 rounded-2xl border ${settings.orderPlatform === 'instagram' ? 'border-fuchsia-500/30 bg-novaro-black/50' : 'border-novaro-border bg-novaro-black/30 opacity-80'}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-wider font-bold text-fuchsia-300 flex items-center space-x-2">
                <Instagram className="w-4 h-4" />
                <span>Instagram Settings</span>
              </h3>
              <button type="button" onClick={openInstagram} className="text-[11px] px-3 py-1.5 rounded-lg border border-fuchsia-500/40 text-fuchsia-300 hover:bg-fuchsia-950/30 flex items-center space-x-1.5">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Instagram</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Instagram Username</label>
                <input
                  type="text"
                  value={settings.instagramUsername}
                  onChange={(e) => {
                    const username = extractInstagramUsername(e.target.value) || e.target.value.replace(/^@/, '');
                    handleChange('instagramUsername', username);
                    if (username) handleChange('instagramUrl', buildInstagramProfileUrl(username));
                  }}
                  placeholder="novaro.pk"
                  className={`w-full bg-novaro-black/80 border ${errors.instagramUsername ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-2.5 text-xs text-white`}
                />
                {errors.instagramUsername && <p className="text-[11px] text-red-400">{errors.instagramUsername}</p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Instagram Profile URL</label>
                <input
                  type="url"
                  value={settings.instagramUrl}
                  onChange={(e) => handleChange('instagramUrl', e.target.value)}
                  placeholder="https://www.instagram.com/novaro.pk/"
                  className={`w-full bg-novaro-black/80 border ${errors.instagramUrl ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-2.5 text-xs text-white`}
                />
                {errors.instagramUrl && <p className="text-[11px] text-red-400">{errors.instagramUrl}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Brand & Contact */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3 flex items-center space-x-2">
            <Mail className="w-4 h-4 text-novaro-silver" />
            <span>Brand & Contact</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Brand Name</label>
              <input type="text" required value={settings.brandName} onChange={(e) => handleChange('brandName', e.target.value)} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Tagline / Slogan</label>
              <input type="text" required value={settings.tagline} onChange={(e) => handleChange('tagline', e.target.value)} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Display Phone Number</label>
              <input type="text" required value={settings.supportPhone} onChange={(e) => handleChange('supportPhone', e.target.value)} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Contact Email</label>
              <input type="email" required value={settings.contactEmail} onChange={(e) => handleChange('contactEmail', e.target.value)} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white" />
            </div>
          </div>
        </div>

        {/* Delivery & Currency */}
        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3 flex items-center space-x-2">
            <Truck className="w-4 h-4 text-novaro-silver" />
            <span>Delivery & Currency Logistics</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Store Currency</label>
              <input type="text" required value={settings.currency} onChange={(e) => handleChange('currency', e.target.value)} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono uppercase" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Delivery Charge (PKR)</label>
              <input type="number" min={0} required value={settings.deliveryCharge} onChange={(e) => handleChange('deliveryCharge', Number(e.target.value))} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Free Delivery Above (PKR)</label>
              <input type="number" min={0} required value={settings.freeDeliveryThreshold} onChange={(e) => handleChange('freeDeliveryThreshold', Number(e.target.value))} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Storefront Address</label>
              <input type="text" value={settings.storeAddress} onChange={(e) => handleChange('storeAddress', e.target.value)} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">City / Country</label>
              <input
                type="text"
                value={`${settings.city}, ${settings.country}`}
                onChange={(e) => {
                  const parts = e.target.value.split(',');
                  handleChange('city', parts[0]?.trim() || 'Lahore');
                  handleChange('country', parts[1]?.trim() || 'Pakistan');
                }}
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
              />
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3 flex items-center space-x-2">
            <LayoutGrid className="w-4 h-4 text-novaro-silver" />
            <span>Storefront Content</span>
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Promo Strip Text</label>
            <input
              type="text"
              value={settings.promoText || ''}
              onChange={(e) => handleChange('promoText', e.target.value)}
              placeholder="Complimentary nationwide delivery on orders above PKR 7,500"
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
            />
            <p className="text-[11px] text-novaro-muted">Leave blank to hide the promo strip above the hero.</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-xs uppercase tracking-wider font-bold text-white">
              <Type className="w-4 h-4 text-novaro-silver" />
              <span>Home Section Visibility</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sectionToggles.map((toggle) => (
                <label key={toggle.field} className="p-4 rounded-2xl bg-novaro-black/60 border border-novaro-border flex items-center justify-between cursor-pointer hover:border-novaro-silver/50 transition-all">
                  <span className="text-xs uppercase font-mono font-medium text-white">{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[toggle.field])}
                    onChange={(e) => handleChange(toggle.field, e.target.checked)}
                    className="w-4 h-4 rounded bg-novaro-charcoal accent-white cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-novaro-border/60">
            <div className="flex items-center space-x-2 text-xs uppercase tracking-wider font-bold text-white">
              <ImageIcon className="w-4 h-4 text-novaro-silver" />
              <span>Featured Product Selection</span>
            </div>
            <p className="text-[11px] text-novaro-muted">
              Choose active products for the home page. Leave all unchecked to keep using each product&rsquo;s Featured flag.
            </p>
            {selectedFeaturedIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedFeaturedIds.map((id, idx) => {
                  const selectedProduct = activeProducts.find((product) => product.id === id);
                  return (
                    <span key={id} className="px-3 py-1.5 rounded-full bg-novaro-black border border-novaro-border text-xs text-novaro-silver flex items-center space-x-2">
                      <span className="font-mono text-[10px] text-novaro-muted">{idx + 1}</span>
                      <span className="max-w-[180px] truncate text-white">{selectedProduct?.name || id}</span>
                      <button type="button" onClick={() => moveFeaturedProduct(id, -1)} disabled={idx === 0} aria-label="Move earlier" className="hover:text-white disabled:opacity-30">
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => moveFeaturedProduct(id, 1)} disabled={idx === selectedFeaturedIds.length - 1} aria-label="Move later" className="hover:text-white disabled:opacity-30">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => toggleFeaturedProduct(id)} aria-label="Remove product" className="hover:text-red-400">
                        &times;
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
            {activeProducts.length === 0 ? (
              <p className="text-xs text-novaro-muted">No active products available. Publish a product to select it here.</p>
            ) : (
              <div className="max-h-64 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
                {activeProducts.map((product) => (
                  <label
                    key={product.id}
                    className={`p-3 rounded-xl bg-novaro-black/60 border flex items-center justify-between gap-3 cursor-pointer hover:border-novaro-silver/50 transition-all ${
                      selectedFeaturedIds.includes(product.id) ? 'border-white/50' : 'border-novaro-border'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-xs text-white truncate">{product.name}</span>
                      <span className="block text-[10px] font-mono text-novaro-muted truncate">{product.sku} &middot; {product.category}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={selectedFeaturedIds.includes(product.id)}
                      onChange={() => toggleFeaturedProduct(product.id)}
                      className="w-4 h-4 rounded bg-novaro-charcoal accent-white cursor-pointer flex-shrink-0"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 pt-2 border-t border-novaro-border/60">
            <div className="flex items-center space-x-2 text-xs uppercase tracking-wider font-bold text-white">
              <Mail className="w-4 h-4 text-novaro-silver" />
              <span>About & Contact Page Content</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">About Hero Title</label>
                <textarea
                  rows={2}
                  value={settings.aboutHeroTitle || ''}
                  onChange={(e) => handleChange('aboutHeroTitle', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
                <p className="text-[11px] text-novaro-muted">Use a line break to split white and metallic title lines.</p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">About Hero Subtitle</label>
                <textarea
                  rows={3}
                  value={settings.aboutHeroSubtitle || ''}
                  onChange={(e) => handleChange('aboutHeroSubtitle', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">About Story Title</label>
                <input
                  type="text"
                  value={settings.aboutStoryTitle || ''}
                  onChange={(e) => handleChange('aboutStoryTitle', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Story Paragraph One</label>
                <textarea
                  rows={4}
                  value={settings.aboutStoryParagraphOne || ''}
                  onChange={(e) => handleChange('aboutStoryParagraphOne', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Story Paragraph Two</label>
                <textarea
                  rows={4}
                  value={settings.aboutStoryParagraphTwo || ''}
                  onChange={(e) => handleChange('aboutStoryParagraphTwo', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Mission Text</label>
                <textarea
                  rows={4}
                  value={settings.aboutMissionText || ''}
                  onChange={(e) => handleChange('aboutMissionText', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Vision Text</label>
                <textarea
                  rows={4}
                  value={settings.aboutVisionText || ''}
                  onChange={(e) => handleChange('aboutVisionText', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Contact Page Intro</label>
                <textarea
                  rows={3}
                  value={settings.contactIntro || ''}
                  onChange={(e) => handleChange('contactIntro', e.target.value)}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-8 py-3.5 rounded-xl bg-white hover:bg-novaro-silver text-black text-xs uppercase font-bold tracking-[0.2em] transition-all shadow-glow-sm flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
