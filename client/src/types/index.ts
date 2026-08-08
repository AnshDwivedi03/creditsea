export type UserRole = 'admin' | 'sales' | 'sanction' | 'disbursement' | 'collection' | 'borrower';
export type LoanStatus = 'pending' | 'applied' | 'sanctioned' | 'rejected' | 'disbursed' | 'closed';
export type EmploymentMode = 'salaried' | 'self-employed' | 'unemployed';

export interface User {
  _id: string;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface LoanApplication {
  _id: string;
  borrower: User | string;
  fullName: string;
  pan: string;
  dateOfBirth: string;
  monthlySalary: number;
  employmentMode: EmploymentMode;
  breStatus: 'passed' | 'failed';
  breErrors: string[];
  salarySlipUrl: string;
  salarySlipPublicId: string;
  loanAmount: number;
  tenure: number;
  interestRate: number;
  simpleInterest: number;
  totalRepayment: number;
  status: LoanStatus;
  rejectionReason?: string;
  appliedAt: string;
  sanctionedAt?: string;
  disbursedAt?: string;
  closedAt?: string;
  totalPaid: number;
  outstandingBalance: number;
  createdAt: string;
  updatedAt: string;
  payments?: Payment[];
}

export interface Payment {
  _id: string;
  loan: string;
  utrNumber: string;
  amount: number;
  date: string;
  recordedBy: { _id: string; fullName: string } | string;
  createdAt: string;
}

export interface BREResult {
  passed: boolean;
  errors: string[];
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

// Application form data flowing through multi-step form
export interface ApplicationFormData {
  // Step 1 - Personal Details
  fullName: string;
  pan: string;
  dateOfBirth: string;
  monthlySalary: number | '';
  employmentMode: EmploymentMode | '';
  // BRE result
  breResult: BREResult | null;
  // Step 2 - Salary Slip
  salarySlipUrl: string;
  salarySlipPublicId: string;
  // Step 3 - Loan Config
  loanAmount: number;
  tenure: number;
}

export interface SalesLead extends User {
  hasApplied: boolean;
  loanCount: number;
}
