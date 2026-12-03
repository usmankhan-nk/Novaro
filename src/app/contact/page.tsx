'use client';

import React, { useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { MessageCircle, Instagram, Mail, MapPin, Clock, Send, CheckCircle2, Sparkles, ArrowUpRight } from 'lucide-react';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { formatWhatsAppDisplay, normalizePakistanWhatsAppNumber } from '@/lib/utils';

export default function ContactPage() {
  const settings = useStoreSettings();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Bespoke Sizing / Fit Guidance',
    message: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [submitted, setSubmitted] = useState(false);

  const waNumber = normalizePakistanWhatsAppNumber(settings.whatsappNumber);
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent('Hello NOVARO Concierge. I have an inquiry regarding your footwear collection.')}`;

  const validate = () => {
    const errs: { [key: string]: string } = {};
    if (!form.name.trim()) errs.name = 'Full name is required';
    if (!form.email.trim() || !form.email.includes('@')) errs.email = 'Valid email is required';
    if (!form.message.trim() || form.message.length < 10) errs.message = 'Please provide at least 10 characters in your message';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitted(true);
    setForm({ name: '', email: '', phone: '', subject: 'Bespoke Sizing / Fit Guidance', message: '' });
  };

  return (
    <>
      <Navbar />
      <main className="flex-1 pt-28 pb-20 bg-novaro-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-novaro-charcoal border border-novaro-border text-xs uppercase tracking-[0.25em] text-novaro-silver mb-4">
              <Sparkles className="w-3.5 h-3.5 text-white" />
              <span>Direct Concierge</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-white">Connect With <span className="text-metallic">NOVARO</span></h1>
            <p className="mt-4 text-sm sm:text-base text-novaro-silver/80 font-light">{settings.contactIntro}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="group p-6 rounded-2xl bg-gradient-to-br from-emerald-950/40 to-novaro-charcoal border border-emerald-500/30 hover:border-emerald-500/60 transition-all block space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-full bg-emerald-950 border border-emerald-500/50 flex items-center justify-center text-emerald-400"><MessageCircle className="w-5 h-5" /></div>
                  <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 flex items-center space-x-1"><span>Direct WhatsApp</span><ArrowUpRight className="w-3.5 h-3.5" /></span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">Instant WhatsApp Consultation</h3>
                  <p className="text-xs text-novaro-silver/80 mt-1 leading-relaxed">Connect directly with our team for live size advice, bespoke requests, and order inquiries.</p>
                </div>
                <div className="text-xs font-mono text-emerald-300 font-semibold pt-1">{formatWhatsAppDisplay(waNumber) || settings.supportPhone}</div>
              </a>

              <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="group p-6 rounded-2xl bg-novaro-charcoal border border-novaro-border hover:border-novaro-silver/60 transition-all block space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-full bg-novaro-darkgrey border border-novaro-border flex items-center justify-center text-white"><Instagram className="w-5 h-5" /></div>
                  <span className="text-xs uppercase font-mono tracking-widest text-novaro-silver flex items-center space-x-1"><span>Follow @{settings.instagramUsername}</span><ArrowUpRight className="w-3.5 h-3.5" /></span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-metallic transition-colors">Official Instagram</h3>
                  <p className="text-xs text-novaro-silver/80 mt-1 leading-relaxed">Explore daily editorial lookbooks, runway drops, and customer stories on our verified channel.</p>
                </div>
              </a>

              <div className="p-6 rounded-2xl bg-novaro-card border border-novaro-border space-y-4 text-xs text-novaro-silver/90">
                <div className="flex items-start space-x-3"><Mail className="w-4 h-4 text-white flex-shrink-0 mt-0.5" /><div><span className="block text-white font-medium">Inquiry Email</span><a href={`mailto:${settings.contactEmail}`} className="hover:text-white transition-colors">{settings.contactEmail}</a></div></div>
                <div className="flex items-start space-x-3"><MapPin className="w-4 h-4 text-white flex-shrink-0 mt-0.5" /><div><span className="block text-white font-medium">Studio Flagship</span><span>{settings.storeAddress}, {settings.city}, {settings.country}</span></div></div>
                <div className="flex items-start space-x-3"><Clock className="w-4 h-4 text-white flex-shrink-0 mt-0.5" /><div><span className="block text-white font-medium">Concierge Hours</span><span>Monday &ndash; Saturday: 11:00 AM &ndash; 10:00 PM PKT</span></div></div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="p-8 sm:p-10 rounded-3xl bg-novaro-card/90 border border-novaro-border shadow-2xl relative">
                {submitted ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center mx-auto text-emerald-400"><CheckCircle2 className="w-8 h-8" /></div>
                    <h3 className="text-2xl font-bold text-white uppercase tracking-tight">Inquiry Received</h3>
                    <p className="text-xs sm:text-sm text-novaro-silver/80 max-w-md mx-auto leading-relaxed">Thank you for contacting NOVARO. Our team has received your message and will respond within 24 hours.</p>
                    <button onClick={() => setSubmitted(false)} className="px-6 py-3 rounded-full bg-novaro-charcoal border border-novaro-border hover:border-novaro-silver text-xs uppercase tracking-widest text-white transition-all">Send Another Message</button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Send An Inquiry</h3>
                      <p className="text-xs text-novaro-silver/70 mt-1">Please provide your contact information and requirements below.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs uppercase tracking-wider text-novaro-silver font-medium">Your Name *</label>
                        <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Zayn Ahmed" className={`w-full bg-novaro-black/80 border ${errors.name ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-3 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors`} />
                        {errors.name && <p className="text-[11px] text-red-400">{errors.name}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs uppercase tracking-wider text-novaro-silver font-medium">Email Address *</label>
                        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="zayn@example.com" className={`w-full bg-novaro-black/80 border ${errors.email ? 'border-red-500' : 'border-novaro-border'} rounded-xl px-4 py-3 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors`} />
                        {errors.email && <p className="text-[11px] text-red-400">{errors.email}</p>}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs uppercase tracking-wider text-novaro-silver font-medium">WhatsApp / Phone (Optional)</label>
                        <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0300 0000000" className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-3 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs uppercase tracking-wider text-novaro-silver font-medium">Inquiry Subject</label>
                        <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors">
                          <option value="Bespoke Sizing / Fit Guidance">Bespoke Sizing / Fit Guidance</option>
                          <option value="Order Tracking & Status">Order Tracking & Status</option>
                          <option value="Exchange & Sizing Swap">Exchange & Sizing Swap</option>
                          <option value="Wholesale & Corporate Inquiries">Wholesale & Corporate Inquiries</option>
                          <option value="General Feedback">General Feedback</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs uppercase tracking-wider text-novaro-silver font-medium">Message Details *</label>
                      <textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Detail your inquiry, intended footwear model, or specific measurements..." className={`w-full bg-novaro-black/80 border ${errors.message ? 'border-red-500' : 'border-novaro-border'} rounded-xl p-4 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors resize-none`} />
                      {errors.message && <p className="text-[11px] text-red-400">{errors.message}</p>}
                    </div>
                    <button type="submit" className="w-full py-4 rounded-xl bg-novaro-white text-novaro-black font-bold text-xs uppercase tracking-[0.2em] hover:bg-novaro-silver transition-all shadow-glow-sm flex items-center justify-center space-x-2"><Send className="w-4 h-4" /><span>Transmit Inquiry</span></button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
