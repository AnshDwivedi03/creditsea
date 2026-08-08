'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { LucideBanknote, LucideMail, LucideLock, LucideLogIn } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md slide-in-up">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-3 mb-8 hover:opacity-80 transition-opacity">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
            <LucideBanknote className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold text-white">CreditSea</span>
        </Link>

        {/* Card */}
        <div className="glass-card p-8 glow-teal">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-white mb-2">Welcome Back</h1>
            <p className="text-slate-400 text-sm">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email Address</label>
              <div className="relative">
                <LucideMail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-11"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
              <div className="relative">
                <LucideLock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-11"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? (
                <div className="spinner" />
              ) : (
                <>
                  <LucideLogIn className="w-4 h-4" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-teal-400 hover:text-teal-300 font-medium transition-colors">
              Sign Up
            </Link>
          </p>
        </div>

        {/* Demo credentials */}
        <div className="mt-6 glass-card-light p-4">
          <p className="text-xs font-medium text-slate-400 mb-3 text-center uppercase tracking-wider">Demo Auto-Login</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { role: 'Admin', email: 'admin@creditsea.com' },
              { role: 'Borrower', email: 'borrower@creditsea.com' },
              { role: 'Sales', email: 'sales@creditsea.com' },
              { role: 'Sanction', email: 'sanction@creditsea.com' },
              { role: 'Disbursement', email: 'disbursement@creditsea.com' },
              { role: 'Collection', email: 'collection@creditsea.com' },
            ].map((cred) => (
              <button
                key={cred.role}
                onClick={async (e) => {
                  e.preventDefault();
                  setEmail(cred.email);
                  setPassword(`${cred.role}@123`);
                  setLoading(true);
                  try {
                    await login(cred.email, `${cred.role}@123`);
                    toast.success(`Logged in as ${cred.role}!`);
                  } catch (error: any) {
                    toast.error(error.response?.data?.message || 'Login failed.');
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition-colors text-left disabled:opacity-50"
              >
                <span className="text-teal-400 font-medium">{cred.role}</span>
                <br />
                <span className="text-slate-500">{cred.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
