import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Lesson } from '../models/models';
import { protect, authorize, AuthRequest } from '../middleware/auth';
import { uploadVideo } from '../middleware/upload';

const router = Router();

// GET /api/lessons - Get all lessons
router.get('/', async (req: Request, res: Response) => {
  try {
    const lessons = await Lesson.find();
    return res.status(200).json({ success: true, count: lessons.length, lessons });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/lessons/:classLevel - Get lessons by class
router.get('/class/:classLevel', async (req: Request, res: Response) => {
  try {
    const lessons = await Lesson.find({ classLevel: req.params.classLevel });
    return res.status(200).json({ success: true, count: lessons.length, lessons });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/lessons/upload - Upload a video lesson (Instructor only)
router.post('/upload', protect, authorize('instructor', 'admin'), (req: AuthRequest, res: Response) => {
  uploadVideo.single('video')(req, res, async (err: any) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    try {
      const { title, subject, classLevel, category, duration, description, instructorName } = req.body;

      if (!title || !subject || !classLevel || !category || !duration) {
        // If file was uploaded but validation failed, clean it up
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ success: false, message: 'Please provide all required fields' });
      }

      const videoUrl = req.file ? `/uploads/videos/${req.file.filename}` : '';

      const lesson = await Lesson.create({
        title,
        subject,
        classLevel,
        category,
        duration,
        description: description || '',
        videoUrl,
        instructorName: instructorName || req.user?.name || 'Instructor',
        uploadedBy: req.user?._id || 'admin',
      });

      return res.status(201).json({
        success: true,
        message: 'Lesson uploaded successfully',
        lesson,
      });
    } catch (error: any) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({ success: false, message: error.message });
    }
  });
});

// PUT /api/lessons/:id - Update lesson metadata
router.put('/:id', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lesson not found' });
    }

    const { title, subject, classLevel, category, duration, description } = req.body;

    const updated = await Lesson.findByIdAndUpdate(req.params.id, {
      $set: {
        title: title || lesson.title,
        subject: subject || lesson.subject,
        classLevel: classLevel || lesson.classLevel,
        category: category || lesson.category,
        duration: duration || lesson.duration,
        description: description || lesson.description,
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Lesson updated successfully',
      lesson: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/lessons/:id - Delete a lesson and its file
router.delete('/:id', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lesson not found' });
    }

    // Delete the file if it exists
    if (lesson.videoUrl && lesson.videoUrl.startsWith('/uploads/')) {
      const filePath = path.join(process.cwd(), lesson.videoUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Lesson.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
