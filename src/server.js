import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5050;

app.listen(PORT, process.env.NODE_ENV === 'production' ? undefined : 'localhost', () => {
  console.log(`🐾 MEOW STORE API running on http://localhost:${PORT}`);
});
