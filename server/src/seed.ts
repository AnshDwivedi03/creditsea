import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import connectDB from './config/db';
import User from './models/User';

interface SeedUser {
  email: string;
  password: string;
  fullName: string;
  role: string;
}

const seedUsers: SeedUser[] = [
  {
    email: 'admin@creditsea.com',
    password: 'Admin@123',
    fullName: 'Admin User',
    role: 'admin',
  },
  {
    email: 'sales@creditsea.com',
    password: 'Sales@123',
    fullName: 'Sales Executive',
    role: 'sales',
  },
  {
    email: 'sanction@creditsea.com',
    password: 'Sanction@123',
    fullName: 'Sanction Executive',
    role: 'sanction',
  },
  {
    email: 'disbursement@creditsea.com',
    password: 'Disbursement@123',
    fullName: 'Disbursement Executive',
    role: 'disbursement',
  },
  {
    email: 'collection@creditsea.com',
    password: 'Collection@123',
    fullName: 'Collection Executive',
    role: 'collection',
  },
  {
    email: 'borrower@creditsea.com',
    password: 'Borrower@123',
    fullName: 'Test Borrower',
    role: 'borrower',
  },
];

const seed = async (): Promise<void> => {
  try {
    await connectDB();
    console.log('\n🌱 Starting seed process...\n');

    for (const userData of seedUsers) {
      const existing = await User.findOne({ email: userData.email });
      if (existing) {
        console.log(`⏭️  Skipping ${userData.role}: ${userData.email} (already exists)`);
      } else {
        await User.create(userData);
        console.log(`✅ Created ${userData.role}: ${userData.email} / ${userData.password}`);
      }
    }

    console.log('\n🎉 Seed completed!\n');
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║                    LOGIN CREDENTIALS                        ║');
    console.log('╠══════════════════════════════════════════════════════════════╣');
    seedUsers.forEach((u) => {
      const role = u.role.padEnd(14);
      const email = u.email.padEnd(28);
      console.log(`║  ${role} │ ${email} │ ${u.password.padEnd(10)} ║`);
    });
    console.log('╚══════════════════════════════════════════════════════════════╝\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seed();
