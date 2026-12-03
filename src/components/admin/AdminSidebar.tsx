'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  MessageSquare,
  Package,
  PlusCircle,
  FolderTree,
  Boxes,
  Settings,
  Globe,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  UserCog,
  Database,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface AdminSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function AdminSidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!isMobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobile();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileOpen, onCloseMobile]);

  const links = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Orders', href: '/admin/orders', icon: ShoppingCart },
    { name: 'Messages', href: '/admin/messages', icon: MessageSquare },
    { name: 'Products', href: '/admin/products', icon: Package },
    { name: 'Add Product', href: '/admin/products/new', icon: PlusCircle },
    { name: 'Categories', href: '/admin/categories', icon: FolderTree },
    { name: 'Inventory', href: '/admin/inventory', icon: Boxes },
    { name: 'Store Settings', href: '/admin/settings', icon: Settings },
    { name: 'Homepage Hero', href: '/admin/settings/hero', icon: Sparkles },
    { name: 'Account Settings', href: '/admin/account', icon: UserCog },
    { name: 'Data Migration', href: '/admin/migration', icon: Database },
  ];

  const activeHref = links.reduce<string | null>((best, link) => {
    const matches =
      link.href === '/admin'
        ? pathname === '/admin'
        : pathname === link.href || pathname.startsWith(`${link.href}/`);
    if (!matches) return best;
    return best === null || link.href.length > best.length ? link.href : best;
  }, null);

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-4 bg-novaro-charcoal border-r border-novaro-border">
      {/* Brand & Toggle */}
      <div>
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-novaro-border/80">
          {!isCollapsed && (
            <Link href="/admin" className="flex items-center space-x-2">
              <span className="text-xl font-black tracking-[0.2em] text-metallic">
                NOVARO
              </span>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-white text-black font-bold">
                Admin
              </span>
            </Link>
          )}

          {isCollapsed && (
            <span className="mx-auto text-xl font-black text-white">N</span>
          )}

          {/* Desktop Collapse Button */}
          <button
            onClick={onToggleCollapse}
            aria-label="Toggle Sidebar"
            className="hidden lg:flex w-7 h-7 rounded-lg border border-novaro-border hover:border-novaro-silver items-center justify-center text-novaro-silver hover:text-white transition-colors"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = link.href === activeHref;

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onCloseMobile}
                title={isCollapsed ? link.name : undefined}
                className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs uppercase font-medium tracking-wider transition-all ${
                  isActive
                    ? 'bg-novaro-white text-novaro-black font-bold shadow-glow-sm'
                    : 'text-novaro-silver/80 hover:bg-novaro-darkgrey hover:text-white'
                } ${isCollapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-black' : 'text-novaro-silver'}`} />
                {!isCollapsed && <span>{link.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Footer Actions */}
      <div className="pt-4 border-t border-novaro-border/80 space-y-1.5">
        <Link
          href="/"
          target="_blank"
          title={isCollapsed ? 'View Website' : undefined}
          className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs uppercase font-medium tracking-wider text-novaro-silver hover:bg-novaro-darkgrey hover:text-white transition-all ${
            isCollapsed ? 'justify-center px-2' : ''
          }`}
        >
          <Globe className="w-4 h-4 flex-shrink-0" />
          {!isCollapsed && <span>View Storefront</span>}
        </Link>

        <button
          onClick={logout}
          title={isCollapsed ? 'Logout' : undefined}
          className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs uppercase font-medium tracking-wider text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-all ${
            isCollapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>

        {!isCollapsed && user && (
          <div className="pt-3 px-1">
            <div className="text-[11px] font-semibold text-white truncate">
              {user.fullName}
            </div>
            <div className="text-[10px] text-novaro-muted truncate">
              {user.email}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 left-0 bottom-0 z-30 transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative w-64 h-full z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
