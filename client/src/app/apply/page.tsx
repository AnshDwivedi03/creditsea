'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { runClientBRE, calculateSI } from '@/lib/bre';
import { ApplicationFormData } from '@/types';
import toast from 'react-hot-toast';
import {
  LucideUser, LucideFileText, LucideCalculator, LucideCheck,
  LucideArrowRight, LucideArrowLeft, LucideUpload, LucideAlertCircle,
  LucideCheckCircle2, LucideXCircle, LucideBanknote, LucideLogOut,
  LucideClipboardList
} from 'lucide-react';

const STEPS = [
  { label: 'Personal Details', icon: LucideUser },
  { label: 'Upload Salary Slip', icon: LucideFileText },
  { label: 'Loan Configuration', icon: LucideCalculator },
];

const initialFormData: ApplicationFormData = {
  fullName: '',
  pan: '',
  dateOfBirth: '',
  monthlySalary: '',
  employmentMode: '',
  breResult: null,
  salarySlipUrl: '',
  salarySlipPublicId: '',
  loanAmount: 100000,
  tenure: 90,
};

export default function ApplyPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<ApplicationFormData>(initialFormData);
  const [breLoading, setBRELoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [fileName, setFileName] = useState('');

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (!authLoading && user && user.role !== 'borrower') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  // Calculate SI live
  const loanCalc = calculateSI(formData.loanAmount, formData.tenure);

  // ─── Step 1: Personal Details + BRE ───────────────────
  const handleBRECheck = async () => {
    // Client-side check first
    const clientResult = runClientBRE({
      fullName: formData.fullName,
      pan: formData.pan,
      dateOfBirth: formData.dateOfBirth,
      monthlySalary: Number(formData.monthlySalary),
      employmentMode: formData.employmentMode || 'unemployed',
    });

    if (!clientResult.passed) {
      setFormData((prev) => ({ ...prev, breResult: clientResult }));
      return;
    }

    // Server-side check (authoritative)
    setBRELoading(true);
    try {
      const response = await api.post('/borrower/bre-check', {
        fullName: formData.fullName,
        pan: formData.pan,
        dateOfBirth: formData.dateOfBirth,
        monthlySalary: Number(formData.monthlySalary),
        employmentMode: formData.employmentMode,
      });
      const result = { passed: response.data.passed, errors: response.data.errors };
      setFormData((prev) => ({ ...prev, breResult: result }));
      if (result.passed) {
        toast.success('Eligibility check passed!');
        setStep(1);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error checking eligibility.');
    } finally {
      setBRELoading(false);
    }
  };

  const isStep1Valid = formData.fullName && formData.pan && formData.dateOfBirth && formData.monthlySalary && formData.employmentMode;

  // ─── Step 2: Salary Slip Upload ───────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only PDF, JPG, and PNG files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB.');
      return;
    }

    setUploadLoading(true);
    setFileName(file.name);

    try {
      const fd = new FormData();
      fd.append('salarySlip', file);

      const response = await api.post('/borrower/upload-slip', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setFormData((prev) => ({
        ...prev,
        salarySlipUrl: response.data.url,
        salarySlipPublicId: response.data.publicId,
      }));
      toast.success('Salary slip uploaded!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Upload failed.');
      setFileName('');
    } finally {
      setUploadLoading(false);
    }
  };

  // ─── Step 3: Apply ───────────────────
  const handleApply = async () => {
    setApplyLoading(true);
    try {
      await api.post('/borrower/apply', {
        fullName: formData.fullName,
        pan: formData.pan,
        dateOfBirth: formData.dateOfBirth,
        monthlySalary: Number(formData.monthlySalary),
        employmentMode: formData.employmentMode,
        salarySlipUrl: formData.salarySlipUrl,
        salarySlipPublicId: formData.salarySlipPublicId,
        loanAmount: formData.loanAmount,
        tenure: formData.tenure,
      });
      toast.success('Loan application submitted successfully!');
      router.push('/my-loans');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit application.');
    } finally {
      setApplyLoading(false);
    }
  };

  const formatCurrency = useCallback((amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  }, []);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner-lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      {/* Top bar */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-4 border-b border-white/5 mb-8">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
            <LucideBanknote className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold text-white">CreditSea</span>
        </Link>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/my-loans')} className="btn-secondary text-sm py-2 px-4">
            <LucideClipboardList className="w-4 h-4" /> My Loans
          </button>
          <button onClick={logout} className="btn-secondary text-sm py-2 px-4">
            <LucideLogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4">
        {/* Step Indicator */}
        <div className="step-indicator mb-10">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center">
              {i > 0 && <div className={`step-line ${i <= step ? 'active' : 'inactive'}`} />}
              <div className="flex flex-col items-center gap-2">
                <div className={`step-dot ${i === step ? 'active' : i < step ? 'completed' : 'inactive'}`}>
                  {i < step ? <LucideCheck className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${i <= step ? 'text-teal-400' : 'text-slate-500'}`}>
                  {s.label}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="glass-card p-8 slide-in-up">
          {/* ─── STEP 1: Personal Details ─── */}
          {step === 0 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Personal Details</h2>
              <p className="text-sm text-slate-400 mb-6">We&apos;ll verify your eligibility based on this information.</p>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Full Name</label>
                  <input
                    id="apply-fullname"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="input-field"
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">PAN Number</label>
                  <input
                    id="apply-pan"
                    type="text"
                    value={formData.pan}
                    onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                    className="input-field uppercase"
                    placeholder="ABCDE1234F"
                    maxLength={10}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Date of Birth</label>
                  <input
                    id="apply-dob"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Monthly Salary (₹)</label>
                  <input
                    id="apply-salary"
                    type="number"
                    value={formData.monthlySalary}
                    onChange={(e) => setFormData({ ...formData, monthlySalary: e.target.value ? Number(e.target.value) : '' })}
                    className="input-field"
                    placeholder="e.g., 50000"
                    min={0}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Employment Mode</label>
                  <select
                    id="apply-employment"
                    value={formData.employmentMode}
                    onChange={(e) => setFormData({ ...formData, employmentMode: e.target.value as any })}
                    className="select-field"
                  >
                    <option value="">Select employment type</option>
                    <option value="salaried">Salaried</option>
                    <option value="self-employed">Self-Employed</option>
                    <option value="unemployed">Unemployed</option>
                  </select>
                </div>
              </div>

              {/* BRE Result */}
              {formData.breResult && !formData.breResult.passed && (
                <div className="mt-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <LucideXCircle className="w-5 h-5 text-rose-400" />
                    <span className="font-semibold text-rose-300">Eligibility Check Failed</span>
                  </div>
                  <ul className="space-y-1">
                    {formData.breResult.errors.map((err, i) => (
                      <li key={i} className="text-sm text-rose-300/80 flex items-start gap-2">
                        <span className="mt-1.5 w-1 h-1 rounded-full bg-rose-400 flex-shrink-0" />
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-8 flex justify-end">
                <button
                  id="apply-bre-check"
                  onClick={handleBRECheck}
                  disabled={!isStep1Valid || breLoading}
                  className="btn-primary"
                >
                  {breLoading ? <div className="spinner" /> : (
                    <>Check Eligibility <LucideArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ─── STEP 2: Upload Salary Slip ─── */}
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Upload Salary Slip</h2>
              <p className="text-sm text-slate-400 mb-6">Upload your latest salary slip for verification.</p>

              <label htmlFor="salary-slip-input" className={`upload-zone block ${formData.salarySlipUrl ? 'active' : ''}`}>
                <input
                  id="salary-slip-input"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                {uploadLoading ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="spinner-lg" />
                    <p className="text-sm text-slate-400">Uploading {fileName}...</p>
                  </div>
                ) : formData.salarySlipUrl ? (
                  <div className="flex flex-col items-center gap-3">
                    <LucideCheckCircle2 className="w-12 h-12 text-teal-400" />
                    <p className="text-sm text-teal-300 font-medium">{fileName} uploaded</p>
                    <p className="text-xs text-slate-500">Click to replace</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <LucideUpload className="w-12 h-12 text-slate-500" />
                    <p className="text-sm text-slate-300">Click to upload salary slip</p>
                    <p className="text-xs text-slate-500">PDF, JPG, or PNG — Max 5MB</p>
                  </div>
                )}
              </label>

              <div className="mt-8 flex justify-between">
                <button onClick={() => setStep(0)} className="btn-secondary">
                  <LucideArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  id="apply-step2-next"
                  onClick={() => setStep(2)}
                  disabled={!formData.salarySlipUrl}
                  className="btn-primary"
                >
                  Continue <LucideArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ─── STEP 3: Loan Configuration ─── */}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Loan Configuration</h2>
              <p className="text-sm text-slate-400 mb-6">Configure your loan amount and tenure. Interest rate is fixed at 12% p.a.</p>

              <div className="space-y-8">
                {/* Loan Amount Slider */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-slate-300">Loan Amount</label>
                    <span className="text-lg font-bold text-teal-400">{formatCurrency(formData.loanAmount)}</span>
                  </div>
                  <input
                    id="apply-loan-amount"
                    type="range"
                    min={50000}
                    max={500000}
                    step={10000}
                    value={formData.loanAmount}
                    onChange={(e) => setFormData({ ...formData, loanAmount: Number(e.target.value) })}
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>₹50,000</span>
                    <span>₹5,00,000</span>
                  </div>
                </div>

                {/* Tenure Slider */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-slate-300">Tenure (Days)</label>
                    <span className="text-lg font-bold text-teal-400">{formData.tenure} days</span>
                  </div>
                  <input
                    id="apply-tenure"
                    type="range"
                    min={30}
                    max={365}
                    step={1}
                    value={formData.tenure}
                    onChange={(e) => setFormData({ ...formData, tenure: Number(e.target.value) })}
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>30 days</span>
                    <span>365 days</span>
                  </div>
                </div>

                {/* Live Calculation Panel */}
                <div className="glass-card-light p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Loan Summary</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-400">Principal Amount</span>
                      <span className="text-white font-medium">{formatCurrency(formData.loanAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-400">Interest Rate</span>
                      <span className="text-white font-medium">12% p.a.</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-400">Tenure</span>
                      <span className="text-white font-medium">{formData.tenure} days</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-400">Simple Interest</span>
                      <span className="text-amber-400 font-medium">{formatCurrency(loanCalc.simpleInterest)}</span>
                    </div>
                    <div className="h-px bg-white/10" />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-white">Total Repayment</span>
                      <span className="text-lg font-bold gradient-text">{formatCurrency(loanCalc.totalRepayment)}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Formula: SI = (P × R × T) / (365 × 100)
                  </p>
                </div>
              </div>

              <div className="mt-8 flex justify-between">
                <button onClick={() => setStep(1)} className="btn-secondary">
                  <LucideArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  id="apply-submit"
                  onClick={handleApply}
                  disabled={applyLoading}
                  className="btn-success text-base px-8"
                >
                  {applyLoading ? <div className="spinner" /> : (
                    <>
                      <LucideCheck className="w-4 h-4" /> Submit Application
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
