'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { LoanApplication, User } from '@/types';
import toast from 'react-hot-toast';
import {
  LucideShieldCheck, LucideCheckCircle2, LucideXCircle,
  LucideEye, LucideSearch, LucideX
} from 'lucide-react';

export default function SanctionPage() {
  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<LoanApplication | null>(null);
  const [rejectModal, setRejectModal] = useState<LoanApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const response = await api.get('/dashboard/sanction');
      setLoans(response.data.loans);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch loans.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (loanId: string) => {
    setActionLoading(true);
    try {
      await api.patch(`/dashboard/sanction/${loanId}`, { action: 'approve' });
      toast.success('Loan approved successfully!');
      setSelectedLoan(null);
      fetchLoans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve loan.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason.');
      return;
    }
    setActionLoading(true);
    try {
      await api.patch(`/dashboard/sanction/${rejectModal._id}`, {
        action: 'reject',
        rejectionReason: rejectionReason.trim(),
      });
      toast.success('Loan rejected.');
      setRejectModal(null);
      setRejectionReason('');
      setSelectedLoan(null);
      fetchLoans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject loan.');
    } finally {
      setActionLoading(false);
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
           b.email.toLowerCase().includes(search.toLowerCase()) ||
           loan.pan.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Sanction — Loan Review</h1>
          <p className="text-slate-400 text-sm">Review and approve or reject applied loans.</p>
        </div>
        <div className="relative w-full md:w-72">
          <LucideSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 text-sm"
            placeholder="Search by name, email, PAN..."
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="spinner-lg" /></div>
      ) : filteredLoans.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <LucideShieldCheck className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Pending Loans</h2>
          <p className="text-slate-400">All applied loans have been reviewed.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Borrower</th>
                  <th>PAN</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Repayment</th>
                  <th>Applied</th>
                  <th>Actions</th>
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
                      <td className="font-mono text-xs">{loan.pan}</td>
                      <td className="text-white font-medium">{formatCurrency(loan.loanAmount)}</td>
                      <td>{loan.tenure} days</td>
                      <td className="text-teal-400">{formatCurrency(loan.totalRepayment)}</td>
                      <td>{formatDate(loan.appliedAt)}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedLoan(loan)}
                            className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
                            title="View Details"
                          >
                            <LucideEye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleApprove(loan._id)}
                            disabled={actionLoading}
                            className="p-2 rounded-lg hover:bg-emerald-500/10 text-emerald-400 transition-colors"
                            title="Approve"
                          >
                            <LucideCheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setRejectModal(loan)}
                            className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-400 transition-colors"
                            title="Reject"
                          >
                            <LucideXCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedLoan && (
        <div className="modal-overlay" onClick={() => setSelectedLoan(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">Loan Application Details</h2>
              <button onClick={() => setSelectedLoan(null)} className="p-1 rounded-lg hover:bg-white/10 text-slate-400">
                <LucideX className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400">Borrower</p>
                  <p className="text-white font-medium">{selectedLoan.fullName}</p>
                </div>
                <div>
                  <p className="text-slate-400">PAN</p>
                  <p className="text-white font-mono">{selectedLoan.pan}</p>
                </div>
                <div>
                  <p className="text-slate-400">Date of Birth</p>
                  <p className="text-white">{formatDate(selectedLoan.dateOfBirth)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Monthly Salary</p>
                  <p className="text-white">{formatCurrency(selectedLoan.monthlySalary)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Employment</p>
                  <p className="text-white capitalize">{selectedLoan.employmentMode}</p>
                </div>
                <div>
                  <p className="text-slate-400">BRE Status</p>
                  <p className="text-emerald-400 font-medium capitalize">{selectedLoan.breStatus}</p>
                </div>
              </div>

              <div className="h-px bg-white/10" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400">Loan Amount</p>
                  <p className="text-white font-semibold">{formatCurrency(selectedLoan.loanAmount)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Tenure</p>
                  <p className="text-white">{selectedLoan.tenure} days</p>
                </div>
                <div>
                  <p className="text-slate-400">Interest</p>
                  <p className="text-amber-400">{formatCurrency(selectedLoan.simpleInterest)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Total Repayment</p>
                  <p className="text-teal-400 font-semibold">{formatCurrency(selectedLoan.totalRepayment)}</p>
                </div>
              </div>

              {selectedLoan.salarySlipUrl && (
                <>
                  <div className="h-px bg-white/10" />
                  <div>
                    <p className="text-slate-400 mb-2">Salary Slip</p>
                    <a
                      href={selectedLoan.salarySlipUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-teal-400 hover:text-teal-300 text-sm underline"
                    >
                      View Uploaded Document →
                    </a>
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => handleApprove(selectedLoan._id)}
                disabled={actionLoading}
                className="btn-success flex-1"
              >
                {actionLoading ? <div className="spinner" /> : <><LucideCheckCircle2 className="w-4 h-4" /> Approve</>}
              </button>
              <button
                onClick={() => { setRejectModal(selectedLoan); setSelectedLoan(null); }}
                className="btn-danger flex-1"
              >
                <LucideXCircle className="w-4 h-4" /> Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => { setRejectModal(null); setRejectionReason(''); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">Reject Loan</h2>
              <button onClick={() => { setRejectModal(null); setRejectionReason(''); }} className="p-1 rounded-lg hover:bg-white/10 text-slate-400">
                <LucideX className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-400 mb-4">
              Rejecting loan for <span className="text-white font-medium">{rejectModal.fullName}</span> — {formatCurrency(rejectModal.loanAmount)}.
            </p>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Rejection Reason *</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="input-field min-h-[100px] resize-none"
                placeholder="Provide a reason for rejection..."
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => { setRejectModal(null); setRejectionReason(''); }} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading || !rejectionReason.trim()}
                className="btn-danger flex-1"
              >
                {actionLoading ? <div className="spinner" /> : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
