import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import User from '../models/User';
import LoanApplication from '../models/LoanApplication';
import Payment from '../models/Payment';

/**
 * SALES MODULE
 * Get all registered borrowers (leads) — users who signed up
 */
export const getSalesLeads = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const borrowers = await User.find({ role: 'borrower' })
      .select('-password')
      .sort({ createdAt: -1 });

    // For each borrower, check if they have any loan applications
    const leadsWithStatus = await Promise.all(
      borrowers.map(async (borrower) => {
        const loanCount = await LoanApplication.countDocuments({ borrower: borrower._id });
        return {
          ...borrower.toJSON(),
          hasApplied: loanCount > 0,
          loanCount,
        };
      })
    );

    res.json({ leads: leadsWithStatus });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching sales leads.', error: error.message });
  }
};

/**
 * SANCTION MODULE
 * Get all applied loans (waiting for sanction)
 */
export const getSanctionLoans = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const loans = await LoanApplication.find({ status: 'applied' })
      .populate('borrower', 'fullName email')
      .sort({ appliedAt: -1 });

    res.json({ loans });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching sanction loans.', error: error.message });
  }
};

/**
 * SANCTION MODULE
 * Approve or reject a loan
 */
export const sanctionLoan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { action, rejectionReason } = req.body;

    if (!action || !['approve', 'reject'].includes(action)) {
      res.status(400).json({ message: 'Action must be "approve" or "reject".' });
      return;
    }

    const loan = await LoanApplication.findById(id);
    if (!loan) {
      res.status(404).json({ message: 'Loan application not found.' });
      return;
    }

    if (loan.status !== 'applied') {
      res.status(400).json({ message: `Cannot sanction a loan with status "${loan.status}". Only "applied" loans can be sanctioned.` });
      return;
    }

    if (action === 'approve') {
      loan.status = 'sanctioned';
      loan.sanctionedAt = new Date();
    } else {
      if (!rejectionReason || rejectionReason.trim() === '') {
        res.status(400).json({ message: 'Rejection reason is required.' });
        return;
      }
      loan.status = 'rejected';
      loan.rejectionReason = rejectionReason.trim();
    }

    await loan.save();

    res.json({
      message: `Loan ${action === 'approve' ? 'approved' : 'rejected'} successfully.`,
      loan,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error processing sanction action.', error: error.message });
  }
};

/**
 * DISBURSEMENT MODULE
 * Get all sanctioned loans (ready for disbursement)
 */
export const getDisbursementLoans = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const loans = await LoanApplication.find({ status: 'sanctioned' })
      .populate('borrower', 'fullName email')
      .sort({ sanctionedAt: -1 });

    res.json({ loans });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching disbursement loans.', error: error.message });
  }
};

/**
 * DISBURSEMENT MODULE
 * Mark a loan as disbursed
 */
export const disburseLoan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const loan = await LoanApplication.findById(id);
    if (!loan) {
      res.status(404).json({ message: 'Loan application not found.' });
      return;
    }

    if (loan.status !== 'sanctioned') {
      res.status(400).json({ message: `Cannot disburse a loan with status "${loan.status}". Only "sanctioned" loans can be disbursed.` });
      return;
    }

    loan.status = 'disbursed';
    loan.disbursedAt = new Date();
    await loan.save();

    res.json({
      message: 'Loan disbursed successfully.',
      loan,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error disbursing loan.', error: error.message });
  }
};

/**
 * COLLECTION MODULE
 * Get all disbursed (active) loans
 */
export const getCollectionLoans = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const loans = await LoanApplication.find({ status: { $in: ['disbursed', 'closed'] } })
      .populate('borrower', 'fullName email')
      .sort({ disbursedAt: -1 });

    // Attach payments to each loan
    const loansWithPayments = await Promise.all(
      loans.map(async (loan) => {
        const payments = await Payment.find({ loan: loan._id })
          .populate('recordedBy', 'fullName')
          .sort({ date: -1 });
        return {
          ...loan.toJSON(),
          payments,
        };
      })
    );

    res.json({ loans: loansWithPayments });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching collection loans.', error: error.message });
  }
};

/**
 * COLLECTION MODULE
 * Record a payment for a disbursed loan
 */
export const recordPayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const { id } = req.params;
    const { utrNumber, amount, date } = req.body;

    // Validate inputs
    if (!utrNumber || !amount || !date) {
      res.status(400).json({ message: 'UTR number, amount, and date are required.' });
      return;
    }

    if (Number(amount) <= 0) {
      res.status(400).json({ message: 'Payment amount must be positive.' });
      return;
    }

    // Check for duplicate UTR
    const existingPayment = await Payment.findOne({ utrNumber: utrNumber.trim() });
    if (existingPayment) {
      res.status(409).json({ message: 'A payment with this UTR number already exists.' });
      return;
    }

    // Find the loan
    const loan = await LoanApplication.findById(id);
    if (!loan) {
      res.status(404).json({ message: 'Loan not found.' });
      return;
    }

    if (loan.status !== 'disbursed') {
      res.status(400).json({ message: `Cannot record payment for a loan with status "${loan.status}". Only "disbursed" loans accept payments.` });
      return;
    }

    // Validate payment amount doesn't exceed outstanding balance
    const paymentAmount = Number(amount);
    if (paymentAmount > loan.outstandingBalance) {
      res.status(400).json({
        message: `Payment amount (₹${paymentAmount.toLocaleString()}) exceeds outstanding balance (₹${loan.outstandingBalance.toLocaleString()}).`,
      });
      return;
    }

    // Create payment record
    const payment = await Payment.create({
      loan: loan._id,
      utrNumber: utrNumber.trim(),
      amount: paymentAmount,
      date: new Date(date),
      recordedBy: req.user._id,
    });

    // Update loan payment tracking
    loan.totalPaid = Math.round((loan.totalPaid + paymentAmount) * 100) / 100;
    loan.outstandingBalance = Math.round((loan.totalRepayment - loan.totalPaid) * 100) / 100;

    // Auto-close if fully paid
    if (loan.outstandingBalance <= 0) {
      loan.status = 'closed';
      loan.closedAt = new Date();
      loan.outstandingBalance = 0;
    }

    await loan.save();

    res.status(201).json({
      message: loan.status === 'closed'
        ? 'Payment recorded. Loan is now fully paid and closed!'
        : 'Payment recorded successfully.',
      payment,
      loan,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error recording payment.', error: error.message });
  }
};
