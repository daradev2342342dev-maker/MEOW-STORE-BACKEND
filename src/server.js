import { startReconciliation } from './orders/localOrders.js';
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5050;

const host = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true' ? '0.0.0.0' : 'localhost';
app.listen(PORT, host, () => {
  startReconciliation();
  console.log(`🐾 MEOW STORE API running on port ${PORT}`);
});
