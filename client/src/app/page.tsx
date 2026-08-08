'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import Link from 'next/link';
import { LucideShield, LucideArrowRight, LucideTrendingUp, LucideUsers, LucideBanknote } from 'lucide-react';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (user.role === 'borrower') {
        router.push('/apply');
      } else {
        router.push('/dashboard');
      }
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner-lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/5">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
            <LucideBanknote className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">CreditSea</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/login" className="btn-secondary text-sm">
            Log In
          </Link>
          <Link href="/register" className="btn-primary text-sm">
            Get Started <LucideArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-grow flex flex-col items-center justify-center px-6 py-20 text-center w-full">
        <div className="slide-in-up max-w-4xl mx-auto w-full">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass-card-light text-sm font-medium text-teal-300 mb-10">
            <LucideShield className="w-4 h-4" />
            Secure & Fast Loan Processing
          </div>

          <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight mb-8">
            Lending Made
            <span className="gradient-text"> Simple & Smart</span>
          </h1>

          <p className="text-lg md:text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Apply for loans in minutes, track your application in real-time, and manage the entire lending lifecycle from a single platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-24">
            <Link href="/register" className="btn-primary text-base px-8 py-3.5 shadow-lg shadow-teal-500/20">
              Apply for a Loan <LucideArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/login" className="btn-secondary text-base px-8 py-3.5">
              Executive Login
            </Link>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              {
                icon: <LucideTrendingUp className="w-7 h-7 text-teal-400" />,
                title: '12% p.a.',
                desc: 'Competitive fixed interest rate',
              },
              {
                icon: <LucideUsers className="w-7 h-7 text-violet-400" />,
                title: 'Quick Approval',
                desc: 'Real-time eligibility check via BRE',
              },
              {
                icon: <LucideShield className="w-7 h-7 text-emerald-400" />,
                title: 'Secure Process',
                desc: 'End-to-end encrypted application',
              },
            ].map((feature, i) => (
              <div key={i} className="glass-card p-8 text-left hover:border-white/15 transition-all duration-300 hover:-translate-y-1">
                <div className="mb-4 bg-white/5 w-14 h-14 rounded-2xl flex items-center justify-center">{feature.icon}</div>
                <h3 className="text-lg text-white font-bold mb-2">{feature.title}</h3>
                <p className="text-slate-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 text-center text-sm text-slate-500 border-t border-white/5">
        © 2026 CreditSea LMS. All rights reserved.
      </footer>
    </div>
  );
}
