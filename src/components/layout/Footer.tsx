'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Instagram, Send, ArrowUpRight, Check, Heart, MessageCircle } from 'lucide-react';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { formatWhatsAppDisplay, normalizePakistanWhatsAppNumber } from '@/lib/utils';

export default function Footer() {
  const settings = useStoreSettings();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;
    setSubscribed(true);
    setTimeout(() => setEmail(''), 2000);
  };

  const isInstagram = settings.orderPlatform === 'instagram';
  const waNumber = normalizePakistanWhatsAppNumber(settings.whatsappNumber);
  const orderHref = isInstagram ? settings.instagramUrl : `https://wa.me/${waNumber}`;
  const orderLabel = isInstagram ? `@${settings.instagramUsername}` : (formatWhatsAppDisplay(waNumber) || settings.supportPhone);
  const OrderIcon = isInstagram ? Instagram : MessageCircle;

  return (
    <footer className="bg-novaro-charcoal/80 border-t border-novaro-border pt-16 pb-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="space-y-4">
            <Link href="/" className="inline-block"><span className="text-3xl font-black tracking-[0.25em] text-metallic">NOVARO</span></Link>
            <p className="text-sm text-novaro-silver/80 leading-relaxed max-w-sm">STEP INTO YOUR IDENTITY. Premium Pakistani footwear engineered with architectural precision, Italian leather craft, and futuristic silhouettes.</p>
            <div className="pt-2 flex items-center space-x-4">
              <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-2 text-xs uppercase tracking-wider text-novaro-silver hover:text-white px-3 py-2 rounded-full border border-novaro-border hover:border-novaro-silver/50 transition-all group">
                <Instagram className="w-4 h-4 text-novaro-silver group-hover:text-white transition-colors" />
                <span>@{settings.instagramUsername}</span>
                <ArrowUpRight className="w-3 h-3 opacity-60" />
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs uppercase tracking-[0.25em] font-bold text-novaro-white">Navigation</h4>
            <ul className="space-y-2.5 text-sm text-novaro-silver/80">
              <li><Link href="/" className="hover:text-white transition-colors">Home Overview</Link></li>
              <li><Link href="/categories" className="hover:text-white transition-colors">All Collections & Shop</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">Brand Philosophy & Story</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact & Concierge</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs uppercase tracking-[0.25em] font-bold text-novaro-white">Client Concierge</h4>
            <ul className="space-y-2.5 text-sm text-novaro-silver/80">
              <li>
                <span className="block text-xs text-novaro-muted">{isInstagram ? 'Instagram Orders' : 'WhatsApp Orders'}</span>
                <a href={orderHref} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors font-mono inline-flex items-center space-x-1.5"><OrderIcon className="w-3.5 h-3.5" /><span>{orderLabel}</span></a>
              </li>
              <li><span className="block text-xs text-novaro-muted">Official Inquiries</span><a href={`mailto:${settings.contactEmail}`} className="hover:text-white transition-colors">{settings.contactEmail}</a></li>
              <li><span className="block text-xs text-novaro-muted">Studio Location</span><span>{settings.storeAddress}, {settings.city}</span></li>
              <li><span className="block text-xs text-novaro-muted">Currency</span><span className="text-xs font-mono text-novaro-white">{settings.currency} (Pakistani Rupee)</span></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs uppercase tracking-[0.25em] font-bold text-novaro-white">Privilege Access</h4>
            <p className="text-xs text-novaro-silver/70 leading-relaxed">Receive private invitations to limited-edition capsule drops and private footwear releases.</p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="relative">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email address" required className="w-full bg-novaro-black/80 border border-novaro-border rounded-lg px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver/60 transition-colors" />
                <button type="submit" aria-label="Subscribe" className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-novaro-darkgrey hover:bg-novaro-silver hover:text-novaro-black text-novaro-white rounded-md text-xs font-medium transition-all flex items-center justify-center">
                  {subscribed ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </div>
              {subscribed && <p className="text-[11px] text-green-400 font-medium">Welcome to the NOVARO inner circle.</p>}
            </form>
          </div>
        </div>

        <div className="pt-8 border-t border-novaro-border/60 flex flex-col sm:flex-row items-center justify-between text-xs text-novaro-muted space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-3">
            <div>&copy; {new Date().getFullYear()} NOVARO Footwear Pakistan. All rights reserved.</div>
            <Link
              href="/admin/login"
              prefetch={false}
              title="Admin Access"
              aria-label="Admin Access"
              className="inline-flex w-[18px] h-[18px] flex-shrink-0 items-center justify-center rounded-full border border-novaro-border/70 text-[9px] font-black leading-none text-novaro-silver/40 hover:border-novaro-silver/50 hover:text-novaro-silver transition-colors"
            >
              <span aria-hidden="true">N</span>
              <span className="sr-only">Admin Access</span>
            </Link>
          </div>
          <div className="flex items-center space-x-1"><span>Crafted with pride in</span><span className="text-white font-medium">Pakistan</span><Heart className="w-3 h-3 text-red-500 fill-current inline ml-0.5" /></div>
        </div>
      </div>
    </footer>
  );
}
