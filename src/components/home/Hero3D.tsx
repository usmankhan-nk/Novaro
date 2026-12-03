'use client';

import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { useHeroConfig } from '@/hooks/useHeroConfig';

interface BoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: BoundaryProps) {
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function useWebGLSupport() {
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      setSupported(Boolean(gl));
    } catch {
      setSupported(false);
    }
  }, []);

  return supported;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return isMobile;
}

function SceneImage({ showLabel }: { showLabel: boolean }) {
  return (
    <div className="relative w-full h-[450px] flex items-center justify-center">
      <Image
        src="https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1200&q=80"
        alt="NOVARO Premium Sneaker"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-contain drop-shadow-2xl animate-float"
      />
      {showLabel && (
        <div className="absolute bottom-4 right-4 pointer-events-none flex items-center space-x-2 text-[11px] uppercase tracking-wider text-novaro-silver/70 bg-novaro-black/70 backdrop-blur-md px-3 py-1.5 rounded-full border border-novaro-border">
          <span>3D fallback image</span>
        </div>
      )}
    </div>
  );
}

function FallbackImage() {
  return <SceneImage showLabel />;
}

const AnimatedModel = lazy(() =>
  import('@/components/home/Hero3DScene').then((module) => ({ default: module.AnimatedModel }))
);

export default function Hero3D() {
  const { config } = useHeroConfig();
  const hasWebGL = useWebGLSupport();
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);
  const showModel = config.enabled;

  useEffect(() => {
    setMounted(true);
  }, []);
  const showPlaceholderLabel = showModel && !config.modelUrl;

  return (
    <section className="relative min-h-[90vh] lg:min-h-screen flex items-center justify-center pt-24 pb-16 overflow-hidden bg-gradient-to-b from-novaro-black via-novaro-charcoal/50 to-novaro-black">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-novaro-silver/10 to-transparent rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-novaro-charcoal border border-novaro-border text-xs uppercase tracking-[0.25em] text-novaro-silver"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span>Pakistani Luxury Footwear</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-4xl sm:text-6xl xl:text-7xl font-black tracking-tight uppercase leading-[1.05]"
            >
              <span className="text-white block">Step Into</span>
              <span className="text-metallic block">Your Identity.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="text-base sm:text-lg text-novaro-silver/80 font-light leading-relaxed max-w-xl mx-auto lg:mx-0"
            >
              Architectural luxury footwear designed for the vanguard. Hand-crafted premium leathers and futuristic silhouettes engineered for unrivaled presence.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4"
            >
              <Link
                href="/categories"
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-novaro-white text-novaro-black font-semibold text-xs uppercase tracking-[0.2em] hover:bg-novaro-silver hover:shadow-glow-md transition-all flex items-center justify-center space-x-2 group"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/about"
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-novaro-charcoal/80 border border-novaro-border hover:border-novaro-silver/60 text-novaro-white text-xs uppercase tracking-[0.2em] font-medium transition-all text-center"
              >
                Brand Philosophy
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="pt-6 border-t border-novaro-border/60 grid grid-cols-3 gap-4 text-center lg:text-left"
            >
              <div>
                <span className="block text-lg font-bold text-white">Grade A</span>
                <span className="text-xs text-novaro-muted uppercase tracking-wider">Italian Leather</span>
              </div>
              <div>
                <span className="block text-lg font-bold text-white">Handmade</span>
                <span className="text-xs text-novaro-muted uppercase tracking-wider">In Pakistan</span>
              </div>
              <div>
                <span className="block text-lg font-bold text-white">Expedited</span>
                <span className="text-xs text-novaro-muted uppercase tracking-wider">Nationwide</span>
              </div>
            </motion.div>
          </div>

          <div className="lg:col-span-6 relative flex items-center justify-center">
            <div className="w-full max-w-lg lg:max-w-none relative">
              {mounted && hasWebGL && showModel ? (
                <div className="w-full h-[450px] sm:h-[520px] lg:h-[600px] relative cursor-grab active:cursor-grabbing">
                  <SceneErrorBoundary fallback={<FallbackImage />}>
                    <Suspense fallback={<SceneImage showLabel={false} />}>
                      <AnimatedModel config={config} isMobile={isMobile} />
                    </Suspense>
                  </SceneErrorBoundary>
                  <div className="absolute bottom-4 right-4 pointer-events-none flex items-center space-x-2 text-[11px] uppercase tracking-wider text-novaro-silver/70 bg-novaro-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-novaro-border max-w-[90%]">
                    <Sparkles className="w-3 h-3 text-novaro-silver flex-shrink-0" />
                    <span>{showPlaceholderLabel ? 'Licensed GLB model pending — admin can upload in Storefront Settings' : 'Interactive 3D Preview'}</span>
                  </div>
                </div>
              ) : (
                <FallbackImage />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center space-y-1 text-novaro-muted hover:text-white transition-colors">
        <span className="text-[10px] uppercase tracking-[0.3em]">Scroll</span>
        <ChevronDown className="w-4 h-4 animate-bounce" />
      </div>
    </section>
  );
}
