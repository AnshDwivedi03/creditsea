import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import {
  getSalesLeads,
  getSanctionLoans,
  sanctionLoan,
  getDisbursementLoans,
  disburseLoan,
  getCollectionLoans,
  recordPayment,
} from '../controllers/dashboard.controller';

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

// SALES MODULE — Sales + Admin
router.get('/sales', authorize('sales'), getSalesLeads);

// SANCTION MODULE — Sanction + Admin
router.get('/sanction', authorize('sanction'), getSanctionLoans);
router.patch('/sanction/:id', authorize('sanction'), sanctionLoan);

// DISBURSEMENT MODULE — Disbursement + Admin
router.get('/disbursement', authorize('disbursement'), getDisbursementLoans);
router.patch('/disbursement/:id', authorize('disbursement'), disburseLoan);

// COLLECTION MODULE — Collection + Admin
router.get('/collection', authorize('collection'), getCollectionLoans);
router.post('/collection/:id/payment', authorize('collection'), recordPayment);

export default router;
