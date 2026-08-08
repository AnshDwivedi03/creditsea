'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { LoanApplication, User, Payment } from '@/types';
import toast from 'react-hot-toast';
import {
  LucideLandmark, LucidePlus, LucideSearch, LucideX,
  LucideChevronDown, LucideChevronUp, LucideCheckCircle2
} from 'lucide-react';

export default function CollectionPage() {
  const [loans, setLoans] = useState<(LoanApplication & { payments?: Payment[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentModal, setPaymentModal] = useState<LoanApplication | null>(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [expandedLoan, setExpandedLoan] = useState<string | null>(null);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const response = await api.get('/dashboard/collection');
      setLoans(response.data.loans);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch loans.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!paymentModal) return;
    if (!utrNumber.trim() || !amount || !paymentDate) {
      toast.error('All fields are required.');
      return;
    }
    if (Number(amount) <= 0) {
      toast.error('Amount must be positive.');
      return;
    }

    setPaymentLoading(true);
    try {
      const response = await api.post(`/dashboard/collection/${paymentModal._id}/payment`, {
        utrNumber: utrNumber.trim(),
        amount: Number(amount),
        date: paymentDate,
      });
      toast.success(response.data.message);
      setPaymentModal(null);
      setUtrNumber('');
      setAmount('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      fetchLoans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to record payment.');
    } finally {
      setPaymentLoading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const getBorrower = (borrower: User | string): { name: string; email: string } => {
    if (typeof borrower === 'object' && borrower !== null) {
      return { name: borrower.fullName, email: borrower.email };
    }
    return { name: 'Unknown', email: '' };
  };

  const getProgressPercent = (loan: LoanApplication) => {
    if (loan.totalRepayment <= 0) return 0;
    return Math.min((loan.totalPaid / loan.totalRepayment) * 100, 100);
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
          <h1 className="text-2xl font-bold text-white mb-1">Collection — Payment Tracking</h1>
          <p className="text-slate-400 text-sm">Record borrower payments and track repayment progress.</p>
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
          <LucideLandmark className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Active Loans</h2>
          <p className="text-slate-400">No disbursed loans to collect on.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLoans.map((loan) => {
            const b = getBorrower(loan.borrower);
            const progress = getProgressPercent(loan);
            const isExpanded = expandedLoan === loan._id;

            return (
              <div key={loan._id} className="glass-card overflow-hidden">
                <div className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <p className="text-white font-semibold">{b.name}</p>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          loan.status === 'closed' ? 'status-closed' : 'status-disbursed'
                        }`}>
                          {loan.status === 'closed' ? 'Closed' : 'Active'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mb-3">{b.email}</p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-slate-400 text-xs">Loan Amount</p>
                          <p className="text-white font-medium">{formatCurrency(loan.loanAmount)}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Total Repayment</p>
                          <p className="text-teal-400 font-medium">{formatCurrency(loan.totalRepayment)}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Total Paid</p>
                          <p className="text-emerald-400 font-medium">{formatCurrency(loan.totalPaid)}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Outstanding</p>
                          <p className={`font-medium ${loan.outstandingBalance <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {formatCurrency(loan.outstandingBalance)}
                          </p>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="mt-4">
                        <div className="flex justify-between text-xs text-slate-500 mb-1">
                          <span>Repayment Progress</span>
                          <span>{progress.toFixed(1)}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              progress >= 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-teal-500 to-teal-400'
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {loan.status === 'disbursed' && (
                        <button
                          onClick={() => setPaymentModal(loan)}
                          className="btn-primary text-xs py-2 px-4"
                        >
                          <LucidePlus className="w-3 h-3" /> Record Payment
                        </button>
                      )}
                      {loan.status === 'closed' && (
                        <div className="flex items-center gap-1 text-emerald-400 text-sm font-medium">
                          <LucideCheckCircle2 className="w-4 h-4" /> Fully Paid
                        </div>
                      )}
                      <button
                        onClick={() => setExpandedLoan(isExpanded ? null : loan._id)}
                        className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
                      >
                        {isExpanded ? <LucideChevronUp className="w-4 h-4" /> : <LucideChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Payment history */}
                {isExpanded && loan.payments && loan.payments.length > 0 && (
                  <div className="border-t border-white/5 bg-white/[0.01]">
                    <div className="p-4">
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                        Payment History ({loan.payments.length})
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>UTR Number</th>
                              <th>Amount</th>
                              <th>Date</th>
                              <th>Recorded By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {loan.payments.map((payment) => (
                              <tr key={payment._id}>
                                <td className="font-mono text-xs text-teal-400">{payment.utrNumber}</td>
                                <td className="text-white font-medium">{formatCurrency(payment.amount)}</td>
                                <td>{formatDate(payment.date)}</td>
                                <td className="text-slate-400">
                                  {typeof payment.recordedBy === 'object' ? payment.recordedBy.fullName : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {isExpanded && (!loan.payments || loan.payments.length === 0) && (
                  <div className="border-t border-white/5 p-4 text-center text-sm text-slate-500">
                    No payments recorded yet.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Payment Modal */}
      {paymentModal && (
        <div className="modal-overlay" onClick={() => { setPaymentModal(null); setUtrNumber(''); setAmount(''); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">Record Payment</h2>
              <button onClick={() => { setPaymentModal(null); setUtrNumber(''); setAmount(''); }} className="p-1 rounded-lg hover:bg-white/10 text-slate-400">
                <LucideX className="w-5 h-5" />
              </button>
            </div>

            <div className="glass-card-light p-4 mb-6">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-slate-400 text-xs">Borrower</p>
                  <p className="text-white font-medium">{paymentModal.fullName}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Outstanding</p>
                  <p className="text-amber-400 font-semibold">{formatCurrency(paymentModal.outstandingBalance)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">UTR Number *</label>
                <input
                  type="text"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  className="input-field"
                  placeholder="Unique transaction reference"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Amount (₹) *</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-field"
                  placeholder="Payment amount"
                  min={1}
                  max={paymentModal.outstandingBalance}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Payment Date *</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => { setPaymentModal(null); setUtrNumber(''); setAmount(''); }} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={handleRecordPayment}
                disabled={paymentLoading || !utrNumber.trim() || !amount || !paymentDate}
                className="btn-primary flex-1"
              >
                {paymentLoading ? <div className="spinner" /> : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
