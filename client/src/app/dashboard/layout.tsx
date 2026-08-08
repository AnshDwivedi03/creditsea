'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import {
  LucideBanknote, LucideLogOut, LucideUsers, LucideShieldCheck,
  LucideWallet, LucideLandmark, LucideLayoutDashboard, LucideMenu, LucideX
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: LucideLayoutDashboard, roles: ['admin', 'sales', 'sanction', 'disbursement', 'collection'] },
  { href: '/dashboard/sales', label: 'Sales', icon: LucideUsers, roles: ['admin', 'sales'] },
  { href: '/dashboard/sanction', label: 'Sanction', icon: LucideShieldCheck, roles: ['admin', 'sanction'] },
  { href: '/dashboard/disbursement', label: 'Disbursement', icon: LucideWallet, roles: ['admin', 'disbursement'] },
  { href: '/dashboard/collection', label: 'Collection', icon: LucideLandmark, roles: ['admin', 'collection'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, isRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
    if (!loading && user && user.role === 'borrower') {
      router.push('/my-loans');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner-lg" />
      </div>
    );
  }

  const filteredNav = navItems.filter((item) =>
    user.role === 'admin' || item.roles.includes(user.role)
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#080d1a]/80 backdrop-blur-xl sticky top-0 z-20">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
            <LucideBanknote className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold text-white">CreditSea</span>
        </Link>
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 -mr-2 text-slate-400 hover:text-white"
        >
          <LucideMenu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        w-64 border-r border-white/5 bg-[#080d1a] md:bg-[#080d1a]/80 md:backdrop-blur-xl 
        flex flex-col fixed h-full z-40 transition-transform duration-300
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Logo (Desktop) & Close (Mobile) */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
              <LucideBanknote className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white">CreditSea</span>
          </Link>
          <button 
            className="md:hidden p-1 text-slate-400 hover:text-white"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <LucideX className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {filteredNav.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User info */}
        <div className="border-t border-white/5 p-4 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-teal-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.fullName}</p>
              <p className="text-xs text-slate-400 capitalize">{user.role}</p>
            </div>
          </div>
          <button onClick={logout} className="btn-secondary w-full text-sm py-2">
            <LucideLogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 w-full md:ml-64 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
