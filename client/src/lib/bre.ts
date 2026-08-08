/**
 * Client-side BRE — mirrors server-side validation for instant UX feedback.
 * The server is the source of truth; this is only for UI responsiveness.
 */

export interface BREInput {
  fullName: string;
  pan: string;
  dateOfBirth: string;
  monthlySalary: number;
  employmentMode: 'salaried' | 'self-employed' | 'unemployed' | '';
}

export interface BREResult {
  passed: boolean;
  errors: string[];
}

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const calculateAge = (dob: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

export const runClientBRE = (input: BREInput): BREResult => {
  const errors: string[] = [];

  // Rule 1: Age 23–50
  if (input.dateOfBirth) {
    const dob = new Date(input.dateOfBirth);
    if (!isNaN(dob.getTime())) {
      const age = calculateAge(dob);
      if (age < 23 || age > 50) {
        errors.push(`Age must be between 23 and 50 years. Current age: ${age}.`);
      }
    }
  }

  // Rule 2: Salary >= 25,000
  if (input.monthlySalary && input.monthlySalary < 25000) {
    errors.push('Monthly salary must be at least ₹25,000.');
  }

  // Rule 3: Valid PAN
  if (input.pan) {
    const panUpper = input.pan.toUpperCase().trim();
    if (!PAN_REGEX.test(panUpper)) {
      errors.push('Invalid PAN format. Expected format: ABCDE1234F.');
    }
  }

  // Rule 4: Not unemployed
  if (input.employmentMode === 'unemployed') {
    errors.push('Unemployed applicants are not eligible for a loan.');
  }

  return {
    passed: errors.length === 0,
    errors,
  };
};

/**
 * Calculate Simple Interest
 * SI = (P × R × T) / (365 × 100) where T = tenure in days
 */
export const calculateSI = (principal: number, tenure: number, rate: number = 12): {
  simpleInterest: number;
  totalRepayment: number;
  monthlyEMI: number;
} => {
  const si = (principal * rate * tenure) / (365 * 100);
  const total = principal + si;
  const monthlyEMI = total / (tenure / 30);
  return {
    simpleInterest: Math.round(si * 100) / 100,
    totalRepayment: Math.round(total * 100) / 100,
    monthlyEMI: Math.round(monthlyEMI * 100) / 100,
  };
};
