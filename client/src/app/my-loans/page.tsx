'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { LoanApplication } from '@/types';
import toast from 'react-hot-toast';
import {
  LucideBanknote, LucideLogOut, LucidePlus, LucideFileText,
  LucideCalendar, LucideIndianRupee, LucideClock
} from 'lucide-react';

const statusConfig: Record<string, { label: string; class: string }> = {
  applied: { label: 'Applied', class: 'status-applied' },
  sanctioned: { label: 'Sanctioned', class: 'status-sanctioned' },
  rejected: { label: 'Rejected', class: 'status-rejected' },
  disbursed: { label: 'Disbursed', class: 'status-disbursed' },
  closed: { label: 'Closed', class: 'status-closed' },
  pending: { label: 'Pending', class: 'status-pending' },
};

export default function MyLoansPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (!authLoading && user && user.role !== 'borrower') {
      router.push('/dashboard');
      return;
    }
    if (!authLoading && user) {
      fetchLoans();
    }
  }, [user, authLoading]);

  const fetchLoans = async () => {
    try {
      const response = await api.get('/borrower/my-loans');
      setLoans(response.data.loans);
    } catch (error: any) {
      toast.error('Failed to fetch loans.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner-lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-4 border-b border-white/5 mb-8">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
            <LucideBanknote className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold text-white">CreditSea</span>
        </Link>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/apply')} className="btn-primary text-sm py-2 px-4">
            <LucidePlus className="w-4 h-4" /> New Loan
          </button>
          <button onClick={logout} className="btn-secondary text-sm py-2 px-4">
            <LucideLogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-white mb-6">My Loan Applications</h1>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="spinner-lg" />
          </div>
        ) : loans.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <LucideFileText className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">No Applications Yet</h2>
            <p className="text-slate-400 mb-6">You haven&apos;t applied for any loans. Start your application now!</p>
            <button onClick={() => router.push('/apply')} className="btn-primary">
              <LucidePlus className="w-4 h-4" /> Apply for a Loan
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {loans.map((loan, i) => (
              <div key={loan._id} className="glass-card p-6 slide-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusConfig[loan.status]?.class || 'status-pending'}`}>
                        {statusConfig[loan.status]?.label || loan.status}
                      </span>
                      <span className="text-xs text-slate-500">
                        Applied {formatDate(loan.appliedAt)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <LucideIndianRupee className="w-3 h-3" /> Loan Amount
                        </p>
                        <p className="text-white font-semibold">{formatCurrency(loan.loanAmount)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <LucideClock className="w-3 h-3" /> Tenure
                        </p>
                        <p className="text-white font-semibold">{loan.tenure} days</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Total Repayment</p>
                        <p className="text-teal-400 font-semibold">{formatCurrency(loan.totalRepayment)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Outstanding</p>
                        <p className={`font-semibold ${loan.outstandingBalance <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {formatCurrency(loan.outstandingBalance)}
                        </p>
                      </div>
                    </div>

                    {loan.status === 'rejected' && loan.rejectionReason && (
                      <div className="mt-3 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
                        <p className="text-xs text-rose-300">
                          <span className="font-semibold">Rejection Reason:</span> {loan.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
