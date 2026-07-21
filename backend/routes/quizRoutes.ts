import { Router, Request, Response } from 'express';
import { Quiz } from '../models/models';
import { protect, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/quizzes - Get all quizzes
router.get('/', async (req: Request, res: Response) => {
  try {
    const quizzes = await Quiz.find();
    return res.status(200).json({ success: true, count: quizzes.length, quizzes });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/quizzes/class/:classLevel - Get quizzes by class
router.get('/class/:classLevel', async (req: Request, res: Response) => {
  try {
    const quizzes = await Quiz.find({ classLevel: req.params.classLevel });
    return res.status(200).json({ success: true, count: quizzes.length, quizzes });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/quizzes/:id - Get single quiz
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }
    return res.status(200).json({ success: true, quiz });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/quizzes - Create quiz (Instructor/Admin only)
router.post('/', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, subject, classLevel, timeLimit, questions } = req.body;

    if (!title || !subject || !classLevel || !timeLimit || !questions || !Array.isArray(questions)) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const quiz = await Quiz.create({
      title,
      description: description || '',
      subject,
      classLevel,
      timeLimit: Number(timeLimit),
      questions,
      createdBy: req.user?._id || 'admin',
    });

    return res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      quiz,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/quizzes/:id - Update quiz
router.put('/:id', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    const { title, description, subject, classLevel, timeLimit, questions } = req.body;

    const updated = await Quiz.findByIdAndUpdate(req.params.id, {
      $set: {
        title: title || quiz.title,
        description: description || quiz.description,
        subject: subject || quiz.subject,
        classLevel: classLevel || quiz.classLevel,
        timeLimit: timeLimit !== undefined ? Number(timeLimit) : quiz.timeLimit,
        questions: questions || quiz.questions,
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Quiz updated successfully',
      quiz: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/quizzes/:id - Delete quiz
router.delete('/:id', protect, authorize('instructor', 'admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    await Quiz.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
