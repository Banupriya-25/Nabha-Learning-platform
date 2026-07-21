import { Router, Request, Response } from 'express';
import { Progress } from '../models/models';
import { protect, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/progress/:studentId - Get all progress logs for a student
router.get('/:studentId', protect, async (req: AuthRequest, res: Response) => {
  try {
    // Return student's own progress (or let instructor/admin query other students)
    const studentId = req.params.studentId;
    
    const progressList = await Progress.find({ studentId }).populate('lessonId').populate('quizId');
    return res.status(200).json({
      success: true,
      count: progressList.length,
      progress: progressList,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/progress - Record new progress (Student completes a video or passes a quiz)
router.post('/', protect, async (req: AuthRequest, res: Response) => {
  try {
    const { studentId, lessonId, quizId, completionPercentage, score } = req.body;

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'Please provide studentId' });
    }

    // Check if progress for this lesson or quiz already exists, and update it
    let existing;
    if (lessonId) {
      existing = await Progress.findOne({ studentId, lessonId });
    } else if (quizId) {
      existing = await Progress.findOne({ studentId, quizId });
    }

    let progressEntry;
    if (existing) {
      progressEntry = await Progress.findByIdAndUpdate(existing._id, {
        $set: {
          completionPercentage: completionPercentage !== undefined ? Number(completionPercentage) : existing.completionPercentage,
          score: score !== undefined ? Number(score) : existing.score,
          completedAt: new Date().toISOString(),
        }
      });
    } else {
      progressEntry = await Progress.create({
        studentId,
        lessonId: lessonId || undefined,
        quizId: quizId || undefined,
        completionPercentage: completionPercentage !== undefined ? Number(completionPercentage) : 100,
        score: score !== undefined ? Number(score) : 0,
        completedAt: new Date().toISOString(),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Progress recorded successfully',
      progress: progressEntry,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
