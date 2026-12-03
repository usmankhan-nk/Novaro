'use client';

import React from 'react';
import Image from 'next/image';
import { Instagram, ArrowUpRight } from 'lucide-react';
import { useStoreSettings } from '@/hooks/useStoreSettings';

export default function InstagramGallery() {
  const settings = useStoreSettings();
  const posts = [
    { id: 1, image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80', tag: '#NovaroPhantom' },
    { id: 2, image: 'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=800&q=80', tag: '#NovaroEclipse' },
    { id: 3, image: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80', tag: '#SovereignOxford' },
    { id: 4, image: 'https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=800&q=80', tag: '#ObsidianChelsea' },
    { id: 5, image: 'https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=800&q=80', tag: '#MonacoLoafer' },
    { id: 6, image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80', tag: '#ApexHighTop' },
  ];
  const usernameLabel = settings.instagramUsername ? `@${settings.instagramUsername}` : '@novaro.pk';

  return (
    <section className="py-20 bg-novaro-charcoal/30 border-t border-novaro-border relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10">
          <div>
            <div className="flex items-center space-x-2 text-xs uppercase tracking-[0.25em] text-novaro-silver mb-1.5">
              <Instagram className="w-4 h-4 text-white" />
              <span>Community & Visuals</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Follow Us on <span className="text-metallic">Instagram</span></h2>
          </div>
          <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="mt-4 sm:mt-0 inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-novaro-charcoal border border-novaro-border hover:border-novaro-silver/60 text-xs uppercase tracking-widest text-white transition-all group">
            <span>{usernameLabel}</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {posts.map((post) => (
            <a key={post.id} href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="group relative aspect-square rounded-xl overflow-hidden bg-novaro-darkgrey border border-novaro-border/60">
              <Image src={post.image} alt={post.tag} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw" className="object-cover group-hover:scale-110 transition-transform duration-500 ease-out" />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-center">
                <Instagram className="w-5 h-5 text-white mb-1" />
                <span className="text-[10px] text-novaro-silver font-mono">{post.tag}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
