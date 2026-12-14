const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Cấu hình phục vụ các tệp tĩnh từ thư mục client
app.use(express.static(path.join(__dirname, '../client')));

// MongoDB Connection
const mongoURI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  'mongodb://localhost:27017/spendwise';

let cachedDbPromise = null;
async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!cachedDbPromise) {
    cachedDbPromise = mongoose
      .connect(mongoURI)
      .then((conn) => {
        console.log('MongoDB connected successfully');
        return conn;
      })
      .catch((err) => {
        cachedDbPromise = null;
        console.error('MongoDB connection error:', err);
        throw err;
      });
  }
  return cachedDbPromise;
}

// Đảm bảo đã kết nối MongoDB trước khi xử lý các API route
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Database connection error' });
  }
});

// Route definitions
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const chatRoutes = require('./routes/chatRoutes');
const aiRoutes = require('./routes/aiTransactionRoutes');

// Mount API routes
app.use('/api', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ai', aiRoutes);

// Định nghĩa Route mặc định để khi vào / sẽ tự động mở trang chào mừng
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/welcome_page/welcome_spendwise.html'));
});

if (require.main === module) {
  connectDB().catch(() => {});
  app.listen(PORT, () => {
    console.log(`Server SpendWise đang chạy tại: http://localhost:${PORT}`);
    console.log(`Truy cập giao diện tại: http://localhost:${PORT}/welcome_page/welcome_spendwise.html`);
  });
}

module.exports = app;