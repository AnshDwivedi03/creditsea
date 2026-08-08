import mongoose, { Document, Schema } from 'mongoose';

export type LoanStatus = 'pending' | 'applied' | 'sanctioned' | 'rejected' | 'disbursed' | 'closed';
export type EmploymentMode = 'salaried' | 'self-employed' | 'unemployed';

export interface ILoanApplication extends Document {
  _id: mongoose.Types.ObjectId;
  borrower: mongoose.Types.ObjectId;
  // Personal details (Step 2)
  fullName: string;
  pan: string;
  dateOfBirth: Date;
  monthlySalary: number;
  employmentMode: EmploymentMode;
  // BRE result
  breStatus: 'passed' | 'failed';
  breErrors: string[];
  // File upload (Step 3)
  salarySlipUrl: string;
  salarySlipPublicId: string;
  // Loan config (Step 4)
  loanAmount: number;
  tenure: number;
  interestRate: number;
  simpleInterest: number;
  totalRepayment: number;
  // Status tracking
  status: LoanStatus;
  rejectionReason?: string;
  // Timestamps
  appliedAt: Date;
  sanctionedAt?: Date;
  disbursedAt?: Date;
  closedAt?: Date;
  // Payment tracking
  totalPaid: number;
  outstandingBalance: number;
  createdAt: Date;
  updatedAt: Date;
}

const loanApplicationSchema = new Schema<ILoanApplication>(
  {
    borrower: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Personal details
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    pan: {
      type: String,
      required: [true, 'PAN is required'],
      uppercase: true,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    monthlySalary: {
      type: Number,
      required: [true, 'Monthly salary is required'],
      min: 0,
    },
    employmentMode: {
      type: String,
      enum: ['salaried', 'self-employed', 'unemployed'],
      required: [true, 'Employment mode is required'],
    },
    // BRE
    breStatus: {
      type: String,
      enum: ['passed', 'failed'],
      required: true,
    },
    breErrors: {
      type: [String],
      default: [],
    },
    // File upload
    salarySlipUrl: {
      type: String,
      required: [true, 'Salary slip is required'],
    },
    salarySlipPublicId: {
      type: String,
      default: '',
    },
    // Loan config
    loanAmount: {
      type: Number,
      required: [true, 'Loan amount is required'],
      min: 50000,
      max: 500000,
    },
    tenure: {
      type: Number,
      required: [true, 'Tenure is required'],
      min: 30,
      max: 365,
    },
    interestRate: {
      type: Number,
      default: 12,
    },
    simpleInterest: {
      type: Number,
      required: true,
    },
    totalRepayment: {
      type: Number,
      required: true,
    },
    // Status
    status: {
      type: String,
      enum: ['pending', 'applied', 'sanctioned', 'rejected', 'disbursed', 'closed'],
      default: 'applied',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    // Timestamps
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    sanctionedAt: Date,
    disbursedAt: Date,
    closedAt: Date,
    // Payment tracking
    totalPaid: {
      type: Number,
      default: 0,
    },
    outstandingBalance: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Set outstanding balance before saving
loanApplicationSchema.pre('save', function (next) {
  if (this.isNew || this.isModified('totalRepayment') || this.isModified('totalPaid')) {
    this.outstandingBalance = this.totalRepayment - this.totalPaid;
  }
  next();
});

const LoanApplication = mongoose.model<ILoanApplication>('LoanApplication', loanApplicationSchema);
export default LoanApplication;
