import 'dotenv/config.js';
import express from 'express';
import connectDB from './config/connection.js';
import passport from './config/passport.js';
import userRoutes from './routes/userRoutes.js';
import bookmarkRoutes from './routes/bookmarkRoutes.js';

const app = express();

app.use(express.json());
app.use(passport.initialize());

app.get('/', (req, res) => {
  res.send('Bookmark API is running!');
});

app.use('/api/users', userRoutes);
app.use('/api/bookmarks', bookmarkRoutes);

const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
});
