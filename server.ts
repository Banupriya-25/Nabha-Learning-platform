import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

import authRoutes from './backend/routes/authRoutes';
import lessonRoutes from './backend/routes/lessonRoutes';
import noteRoutes from './backend/routes/noteRoutes';
import quizRoutes from './backend/routes/quizRoutes';
import progressRoutes from './backend/routes/progressRoutes';
import doubtRoutes from './backend/routes/doubtRoutes';

import { seedDatabase } from './backend/seeder';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Pre-seed databases
  await seedDatabase();

  // Basic Middlewares
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Create upload folders if not exists
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.mkdirSync(path.join(uploadsDir, 'videos'), { recursive: true });
    fs.mkdirSync(path.join(uploadsDir, 'notes'), { recursive: true });
  }

  // Serve static files from the uploads directory
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/lessons', lessonRoutes);
  app.use('/api/notes', noteRoutes);
  app.use('/api/quizzes', quizRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/doubts', doubtRoutes);

  // Serve vanilla HTML files from the respective folders
  // We can mount static directories for Student, Instructor, and Admin
  app.use('/Student', express.static(path.join(process.cwd(), 'Student')));
  app.use('/Instructor', express.static(path.join(process.cwd(), 'Instructor')));
  app.use('/Admin', express.static(path.join(process.cwd(), 'Admin')));

  // For development with Vite, we mount Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production serving of static build
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Nabha School LMS Server] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start full-stack server:', err);
});
