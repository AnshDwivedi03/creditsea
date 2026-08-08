import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { runBRE, BREInput } from '../services/bre.service';
import LoanApplication from '../models/LoanApplication';
import cloudinary from '../config/cloudinary';
import streamifier from 'streamifier';

/**
 * Run BRE eligibility check
 */
export const breCheck = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { fullName, pan, dateOfBirth, monthlySalary, employmentMode } = req.body;

    if (!fullName || !pan || !dateOfBirth || monthlySalary === undefined || !employmentMode) {
      res.status(400).json({ message: 'All personal details are required for eligibility check.' });
      return;
    }

    const breInput: BREInput = {
      fullName,
      pan,
      dateOfBirth,
      monthlySalary: Number(monthlySalary),
      employmentMode,
    };

    const result = runBRE(breInput);

    res.json({
      passed: result.passed,
      errors: result.errors,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error running eligibility check.', error: error.message });
  }
};

/**
 * Upload salary slip to Cloudinary
 */
export const uploadSalarySlip = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded. Please upload a salary slip (PDF/JPG/PNG, max 5MB).' });
      return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      res.status(400).json({ message: 'Invalid file type. Only PDF, JPG, and PNG are allowed.' });
      return;
    }

    // Validate file size (5MB)
    if (req.file.size > 5 * 1024 * 1024) {
      res.status(400).json({ message: 'File size exceeds 5MB limit.' });
      return;
    }

    // Upload to Cloudinary via stream
    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'creditsea-lms/salary-slips',
          resource_type: 'auto',
          allowed_formats: ['pdf', 'jpg', 'jpeg', 'png'],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      streamifier.createReadStream(req.file!.buffer).pipe(uploadStream);
    });

    res.json({
      message: 'Salary slip uploaded successfully.',
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error uploading salary slip.', error: error.message });
  }
};

/**
 * Submit loan application (Step 4)
 */
export const applyLoan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const {
      fullName,
      pan,
      dateOfBirth,
      monthlySalary,
      employmentMode,
      salarySlipUrl,
      salarySlipPublicId,
      loanAmount,
      tenure,
    } = req.body;

    // Validate required fields
    if (!fullName || !pan || !dateOfBirth || !monthlySalary || !employmentMode) {
      res.status(400).json({ message: 'All personal details are required.' });
      return;
    }
    if (!salarySlipUrl) {
      res.status(400).json({ message: 'Salary slip must be uploaded.' });
      return;
    }
    if (!loanAmount || !tenure) {
      res.status(400).json({ message: 'Loan amount and tenure are required.' });
      return;
    }

    // Validate loan amount and tenure ranges
    if (loanAmount < 50000 || loanAmount > 500000) {
      res.status(400).json({ message: 'Loan amount must be between ₹50,000 and ₹5,00,000.' });
      return;
    }
    if (tenure < 30 || tenure > 365) {
      res.status(400).json({ message: 'Tenure must be between 30 and 365 days.' });
      return;
    }

    // Run BRE check on server (authoritative)
    const breResult = runBRE({
      fullName,
      pan,
      dateOfBirth,
      monthlySalary: Number(monthlySalary),
      employmentMode,
    });

    if (!breResult.passed) {
      res.status(400).json({
        message: 'Eligibility check failed.',
        errors: breResult.errors,
      });
      return;
    }

    // Calculate Simple Interest: SI = (P × R × T) / (365 × 100)
    const P = Number(loanAmount);
    const R = 12; // 12% p.a.
    const T = Number(tenure); // in days
    const simpleInterest = (P * R * T) / (365 * 100);
    const totalRepayment = P + simpleInterest;

    // Create loan application
    const loan = await LoanApplication.create({
      borrower: req.user._id,
      fullName,
      pan: pan.toUpperCase().trim(),
      dateOfBirth: new Date(dateOfBirth),
      monthlySalary: Number(monthlySalary),
      employmentMode,
      breStatus: 'passed',
      breErrors: [],
      salarySlipUrl,
      salarySlipPublicId: salarySlipPublicId || '',
      loanAmount: P,
      tenure: T,
      interestRate: R,
      simpleInterest: Math.round(simpleInterest * 100) / 100,
      totalRepayment: Math.round(totalRepayment * 100) / 100,
      status: 'applied',
      totalPaid: 0,
      outstandingBalance: Math.round(totalRepayment * 100) / 100,
    });

    res.status(201).json({
      message: 'Loan application submitted successfully.',
      loan,
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error submitting loan application.', error: error.message });
  }
};

/**
 * Get borrower's own loans
 */
export const getMyLoans = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const loans = await LoanApplication.find({ borrower: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ loans });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching loans.', error: error.message });
  }
};
