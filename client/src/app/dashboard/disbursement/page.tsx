'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { LoanApplication, User } from '@/types';
import toast from 'react-hot-toast';
import { LucideWallet, LucideSend, LucideSearch } from 'lucide-react';

export default function DisbursementPage() {
  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const response = await api.get('/dashboard/disbursement');
      setLoans(response.data.loans);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch loans.');
    } finally {
      setLoading(false);
    }
  };

  const handleDisburse = async (loanId: string) => {
    setActionLoading(loanId);
    try {
      await api.patch(`/dashboard/disbursement/${loanId}`);
      toast.success('Loan disbursed — funds released!');
      fetchLoans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to disburse loan.');
    } finally {
      setActionLoading(null);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const getBorrower = (borrower: User | string): { name: string; email: string } => {
    if (typeof borrower === 'object' && borrower !== null) {
      return { name: borrower.fullName, email: borrower.email };
    }
    return { name: 'Unknown', email: '' };
  };

  const filteredLoans = loans.filter((loan) => {
    const b = getBorrower(loan.borrower);
    return b.name.toLowerCase().includes(search.toLowerCase()) ||
           b.email.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Disbursement — Fund Release</h1>
          <p className="text-slate-400 text-sm">Release funds for sanctioned loans.</p>
        </div>
        <div className="relative w-full md:w-72">
          <LucideSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 text-sm"
            placeholder="Search..."
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="spinner-lg" /></div>
      ) : filteredLoans.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <LucideWallet className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Sanctioned Loans</h2>
          <p className="text-slate-400">No loans pending disbursement.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Borrower</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Total Repayment</th>
                  <th>Sanctioned</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLoans.map((loan, i) => {
                  const b = getBorrower(loan.borrower);
                  return (
                    <tr key={loan._id}>
                      <td className="text-slate-500">{i + 1}</td>
                      <td>
                        <div>
                          <p className="text-white font-medium">{b.name}</p>
                          <p className="text-xs text-slate-500">{b.email}</p>
                        </div>
                      </td>
                      <td className="text-white font-medium">{formatCurrency(loan.loanAmount)}</td>
                      <td>{loan.tenure} days</td>
                      <td className="text-teal-400">{formatCurrency(loan.totalRepayment)}</td>
                      <td>{loan.sanctionedAt ? formatDate(loan.sanctionedAt) : '—'}</td>
                      <td>
                        <button
                          onClick={() => handleDisburse(loan._id)}
                          disabled={actionLoading === loan._id}
                          className="btn-primary text-xs py-2 px-4"
                        >
                          {actionLoading === loan._id ? (
                            <div className="spinner" />
                          ) : (
                            <><LucideSend className="w-3 h-3" /> Disburse</>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
