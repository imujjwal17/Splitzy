import dotenv from 'dotenv';
import express from 'express';
import connectDB from './src/db/index.js';
import authRoutes from './src/routes/authRoutes.js';

const app = express();

dotenv.config();
const PORT = process.env.PORT || 8001;

app.use(express.json());

app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Database connection and server startup
const startServer = async () => {
  try {
    await connectDB();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📚 Connected to MongoDB`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();