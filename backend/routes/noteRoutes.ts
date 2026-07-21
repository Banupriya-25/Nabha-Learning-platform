import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Note } from '../models/models';
import { protect, authorize, AuthRequest } from '../middleware/auth';
import { uploadNote } from '../middleware/upload';

const router = Router();

// GET /api/notes - Get all notes
router.get('/', async (req: Request, res: Response) => {
  try {
    const notes = await Note.find();
    return res.status(200).json({ success: true, count: notes.length, notes });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/notes/class/:classLevel - Get notes by class
router.get('/class/:classLevel', async (req: Request, res: Response) => {
  try {
    const notes = await Note.find({ classLevel: req.params.classLevel });
    return res.status(200).json({ success: true, count: notes.length, notes });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/notes/upload - Upload a note (Instructor/Admin only)
router.post('/upload', protect, authorize('instructor', 'admin'), (req: AuthRequest, res: Response) => {
  uploadNote.single('noteFile')(req, res, async (err: any) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    try {
      const { title, subject, classLevel, category, chapter, description } = req.body;

      if (!title || !subject || !classLevel || !category || !chapter) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ success: false, message: 'Please provide all required fields' });
      }

      const fileUrl = req.file ? `/uploads/notes/${req.file.filename}` : '';

      const note = await Note.create({
        title,
        subject,
        classLevel,
        category,
        chapter,
        description: description || '',
        fileUrl,
        uploadedBy: req.user?._id || 'admin',
      });

      return res.status(201).json({
        success: true,
        message: 'Note uploaded successfully',
        note,
      });
    } catch (error: any) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({ success: false, message: error.message });
    }
  });
});

// PUT /api/notes/:id - Update note metadata
router.put('/:id', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const { title, subject, classLevel, category, chapter, description } = req.body;

    const updated = await Note.findByIdAndUpdate(req.params.id, {
      $set: {
        title: title || note.title,
        subject: subject || note.subject,
        classLevel: classLevel || note.classLevel,
        category: category || note.category,
        chapter: chapter || note.chapter,
        description: description || note.description,
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Note updated successfully',
      note: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/notes/:id - Delete a note and its file
router.delete('/:id', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (note.fileUrl && note.fileUrl.startsWith('/uploads/')) {
      const filePath = path.join(process.cwd(), note.fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Note.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Note deleted successfully',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
