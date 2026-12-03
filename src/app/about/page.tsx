'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { ShieldCheck, Compass, Target, Sparkles, Feather, Cpu, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  const settings = useStoreSettings();
  const titleLines = (settings.aboutHeroTitle || '').split('\n');

  const pillars = [
    {
      title: 'Our Mission',
      icon: <Target className="w-5 h-5 text-white" />,
      desc: settings.aboutMissionText,
    },
    {
      title: 'Our Vision',
      icon: <Compass className="w-5 h-5 text-white" />,
      desc: settings.aboutVisionText,
    },
    {
      title: 'Uncompromising Quality',
      icon: <ShieldCheck className="w-5 h-5 text-white" />,
      desc: 'Every skin is hand-selected from certified European tanneries. We reject faux-leathers and synthetic shortcuts in favor of full-grain calfskins, vegetable-tanned outsoles, and durable welt stitching.',
    },
    {
      title: 'Ergonomic Architecture',
      icon: <Cpu className="w-5 h-5 text-white" />,
      desc: 'True luxury must be wearable from dawn to dusk. Our silhouettes integrate custom-molded EVA heel stabilizers, internal carbon shank plates, and breathable aerated linings.',
    },
  ];

  return (
    <>
      <Navbar />
      <main className="flex-1 pt-28 pb-20 bg-novaro-black">
        {/* Hero Header */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20 text-center">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-novaro-charcoal border border-novaro-border text-xs uppercase tracking-[0.25em] text-novaro-silver mb-4">
            <Sparkles className="w-3.5 h-3.5 text-white" />
            <span>The NOVARO Ethos</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-white max-w-4xl mx-auto leading-tight">
            {titleLines.map((line, idx) => (
              <span key={idx} className={`block ${idx === 0 ? 'text-white' : 'text-metallic'}`}>
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-6 text-base sm:text-lg text-novaro-silver/80 max-w-2xl mx-auto leading-relaxed font-light">
            {settings.aboutHeroSubtitle}
          </p>
        </div>

        {/* Narrative & Image Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 relative aspect-square rounded-3xl overflow-hidden border border-novaro-border shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=1200&q=80"
                alt="NOVARO Leather Crafting"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-novaro-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 text-xs font-mono uppercase tracking-widest text-novaro-silver bg-novaro-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-novaro-border">
                Precision Hand-Burnishing
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs font-mono uppercase tracking-[0.25em] text-novaro-silver">
                Brand Philosophy
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white leading-snug">
                {settings.aboutStoryTitle}
              </h2>
              <p className="text-sm sm:text-base text-novaro-silver/80 leading-relaxed font-light">
                {settings.aboutStoryParagraphOne}
              </p>
              <p className="text-sm sm:text-base text-novaro-silver/80 leading-relaxed font-light">
                {settings.aboutStoryParagraphTwo}
              </p>
              <div className="pt-2">
                <Link
                  href="/categories"
                  className="inline-flex items-center space-x-2 text-xs uppercase tracking-[0.2em] font-semibold text-white bg-novaro-charcoal border border-novaro-border hover:border-novaro-silver px-6 py-3.5 rounded-full transition-all group"
                >
                  <span>Explore The Result</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Pillars Grid */}
        <section className="bg-novaro-charcoal/40 border-y border-novaro-border py-24 mb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-16 space-y-2">
              <span className="text-xs uppercase font-mono tracking-widest text-novaro-silver">
                Core Foundations
              </span>
              <h3 className="text-2xl sm:text-4xl font-black uppercase text-white">
                Engineered For <span className="text-metallic">Excellence</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {pillars.map((item, idx) => (
                <div
                  key={idx}
                  className="p-8 rounded-2xl bg-novaro-card/90 border border-novaro-border hover:border-novaro-silver/40 transition-all space-y-4 shadow-card"
                >
                  <div className="w-10 h-10 rounded-xl bg-novaro-darkgrey border border-novaro-border/60 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <h4 className="text-xl font-bold uppercase text-white tracking-wide">
                    {item.title}
                  </h4>
                  <p className="text-sm text-novaro-silver/80 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quality & Comfort Highlight */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="p-10 sm:p-16 rounded-3xl bg-gradient-to-br from-novaro-charcoal via-novaro-card to-novaro-black border border-novaro-border space-y-6 max-w-4xl mx-auto">
            <Feather className="w-8 h-8 text-white mx-auto" />
            <h3 className="text-2xl sm:text-4xl font-black uppercase text-white tracking-tight">
              Wear Your Distinction Daily.
            </h3>
            <p className="text-sm sm:text-base text-novaro-silver/80 max-w-xl mx-auto leading-relaxed">
              Experience the difference of calibrated balance, premium calfskin, and tailored Pakistani craftsmanship. Welcome to NOVARO.
            </p>
            <div className="pt-2">
              <Link
                href="/categories"
                className="px-8 py-4 rounded-full bg-white text-novaro-black font-bold text-xs uppercase tracking-[0.2em] hover:bg-novaro-silver transition-all shadow-glow-sm inline-block"
              >
                Shop Footwear
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
