import { Router } from 'express';
import { verifyPaymentHandler } from './payment.controller.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';

const router = Router();

router.post(
  '/razorpay/verify',
  optionalAuthenticate,
  (req, res, next) => verifyPaymentHandler(req, res).catch(next),
);

export default router;
