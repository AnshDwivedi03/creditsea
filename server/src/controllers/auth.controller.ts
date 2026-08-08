import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { AuthRequest } from '../middleware/auth';

/**
 * Register a new borrower
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, fullName } = req.body;

    if (!email || !password || !fullName) {
      res.status(400).json({ message: 'Email, password, and full name are required.' });
      return;
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }

    // Create borrower account
    const user = await User.create({
      email,
      password,
      fullName,
      role: 'borrower',
    });

    // Generate JWT
    const token = generateToken(user._id.toString(), user.role);

    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toJSON(),
    });
  } catch (error: any) {
    if (error.code === 11000) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }
    res.status(500).json({ message: 'Server error during registration.', error: error.message });
  }
};

/**
 * Login user
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    // Generate JWT
    const token = generateToken(user._id.toString(), user.role);

    res.json({
      message: 'Login successful.',
      token,
      user: user.toJSON(),
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error during login.', error: error.message });
  }
};

/**
 * Get current user profile
 */
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }
    res.json({ user: req.user.toJSON() });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * Generate JWT token
 */
const generateToken = (userId: string, role: string): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined');
  }
  return jwt.sign({ userId, role }, secret, { expiresIn: '7d' });
};
