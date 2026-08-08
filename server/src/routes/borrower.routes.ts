import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import {
  breCheck,
  uploadSalarySlip,
  applyLoan,
  getMyLoans,
} from '../controllers/borrower.controller';

const router = Router();

// Multer config — store in memory for Cloudinary upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, and PNG files are allowed.'));
    }
  },
});

// All routes require authentication + borrower role
router.use(authenticate);
router.use(authorize('borrower'));

router.post('/bre-check', breCheck);
router.post('/upload-slip', upload.single('salarySlip'), uploadSalarySlip);
router.post('/apply', applyLoan);
router.get('/my-loans', getMyLoans);

export default router;
