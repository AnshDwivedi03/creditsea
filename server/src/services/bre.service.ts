/**
 * Business Rule Engine (BRE)
 * Validates borrower eligibility before loan application.
 * Runs on the server as the authoritative check.
 * Client mirrors these rules for instant UX feedback.
 */

export interface BREInput {
  fullName: string;
  pan: string;
  dateOfBirth: string; // ISO date string
  monthlySalary: number;
  employmentMode: 'salaried' | 'self-employed' | 'unemployed';
}

export interface BREResult {
  passed: boolean;
  errors: string[];
}

// Valid PAN format: 5 uppercase letters, 4 digits, 1 uppercase letter
// e.g., ABCDE1234F
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

/**
 * Calculate age from date of birth
 */
const calculateAge = (dob: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

/**
 * Run all BRE rules and return result
 */
export const runBRE = (input: BREInput): BREResult => {
  const errors: string[] = [];

  // Rule 1: Age must be between 23 and 50
  const dob = new Date(input.dateOfBirth);
  if (isNaN(dob.getTime())) {
    errors.push('Invalid date of birth.');
  } else {
    const age = calculateAge(dob);
    if (age < 23 || age > 50) {
      errors.push(`Age must be between 23 and 50 years. Current age: ${age}.`);
    }
  }

  // Rule 2: Monthly salary must be at least ₹25,000
  if (input.monthlySalary < 25000) {
    errors.push('Monthly salary must be at least ₹25,000.');
  }

  // Rule 3: PAN must match valid format
  const panUpper = input.pan.toUpperCase().trim();
  if (!PAN_REGEX.test(panUpper)) {
    errors.push('Invalid PAN format. Expected format: ABCDE1234F.');
  }

  // Rule 4: Applicant must not be unemployed
  if (input.employmentMode === 'unemployed') {
    errors.push('Unemployed applicants are not eligible for a loan.');
  }

  return {
    passed: errors.length === 0,
    errors,
  };
};
