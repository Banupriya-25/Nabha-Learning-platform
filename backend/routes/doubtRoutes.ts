import { Router, Request, Response } from 'express';
import { Doubt } from '../models/models';
import { protect, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/doubts - Get all doubts (Instructors and Admins)
router.get('/', protect, async (req: AuthRequest, res: Response) => {
  try {
    const doubts = await Doubt.find();
    return res.status(200).json({ success: true, count: doubts.length, doubts });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/doubts/student/:studentId - Get doubts for a specific student
router.get('/student/:studentId', protect, async (req: AuthRequest, res: Response) => {
  try {
    const doubts = await Doubt.find({ studentId: req.params.studentId });
    return res.status(200).json({ success: true, count: doubts.length, doubts });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/doubts - Submit a doubt (Student only)
router.post('/', protect, async (req: AuthRequest, res: Response) => {
  try {
    const { studentId, studentName, studentClass, question, category, priority, image } = req.body;

    if (!question || !category) {
      return res.status(400).json({ success: false, message: 'Please provide question and category' });
    }

    const doubt = await Doubt.create({
      studentId: studentId || req.user?._id,
      studentName: studentName || req.user?.name || 'Student',
      studentClass: studentClass || req.user?.grade || 'Class 10',
      question,
      category,
      priority: priority || 'Normal',
      status: 'Pending',
      reply: '',
      image: image || '',
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      message: 'Doubt submitted successfully',
      doubt,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/doubts/:id/reply - Reply to a doubt (Instructor/Admin only)
router.put('/:id/reply', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) {
      return res.status(404).json({ success: false, message: 'Doubt not found' });
    }

    const { reply } = req.body;
    if (!reply) {
      return res.status(400).json({ success: false, message: 'Please provide a reply' });
    }

    const updated = await Doubt.findByIdAndUpdate(req.params.id, {
      $set: {
        reply,
        status: 'Answered',
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Reply saved successfully',
      doubt: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
