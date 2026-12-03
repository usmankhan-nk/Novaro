'use client';

import React from 'react';
import Image from 'next/image';
import { Compass, ShieldCheck, Cpu, Feather } from 'lucide-react';

export default function BrandPhilosophy() {
  const pillars = [
    {
      icon: <ShieldCheck className="w-5 h-5 text-white" />,
      title: 'Full-Grain Leather',
      desc: 'Selected from certified European tanneries, hand-buffed and burnished for a rich patina that deepens with wear.',
    },
    {
      icon: <Cpu className="w-5 h-5 text-white" />,
      title: 'Modern Architecture',
      desc: 'Engineered with carbon-fiber stabilizers and shock-absorbing internal cores to elevate all-day posture.',
    },
    {
      icon: <Feather className="w-5 h-5 text-white" />,
      title: 'Weightless Comfort',
      desc: 'Precision balanced density ensures zero fatigue without ever compromising structural integrity.',
    },
    {
      icon: <Compass className="w-5 h-5 text-white" />,
      title: 'Handcrafted in Pakistan',
      desc: 'Crafted by multi-generational master cobblers in Lahore, merging heritage techniques with futuristic aesthetics.',
    },
  ];

  return (
    <section className="py-24 bg-novaro-black relative overflow-hidden border-t border-novaro-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Text / Brand Statement */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center space-x-2 text-xs uppercase tracking-[0.25em] text-novaro-silver">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              <span>The NOVARO Standard</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-tight">
              An Obsession With <br />
              <span className="text-metallic">Form & Function.</span>
            </h2>

            <p className="text-sm sm:text-base text-novaro-silver/80 leading-relaxed font-light">
              NOVARO was born from a desire to redefine luxury footwear in Pakistan. We bridge the world between bespoke artisanal cordwaining and futuristic industrial design. Every pair is cut, molded, and hand-inspected to empower the modern pioneer.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
              {pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-novaro-charcoal/60 border border-novaro-border hover:border-novaro-silver/40 transition-colors space-y-2"
                >
                  <div className="w-9 h-9 rounded-lg bg-novaro-darkgrey flex items-center justify-center border border-novaro-border/60">
                    {pillar.icon}
                  </div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                    {pillar.title}
                  </h4>
                  <p className="text-xs text-novaro-silver/70 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Visual Image Composition */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-novaro-border shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1200&q=80"
                alt="NOVARO Craftsmanship"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-novaro-black via-transparent to-transparent opacity-80" />

              {/* Floating quote badge */}
              <div className="absolute bottom-6 left-6 right-6 p-5 rounded-2xl bg-novaro-black/80 backdrop-blur-md border border-novaro-border space-y-2">
                <p className="text-xs italic text-novaro-lightSilver leading-relaxed">
                  &ldquo;Footwear is not mere utility; it is the foundation upon which you stand and declare your presence.&rdquo;
                </p>
                <div className="text-[10px] uppercase font-mono tracking-widest text-novaro-silver">
                  — NOVARO Design Studio, Lahore
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
