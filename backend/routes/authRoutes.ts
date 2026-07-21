import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/models';
import { JWT_SECRET } from '../middleware/auth';

const router = Router();

// POST /api/auth/signup
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Please fill in all fields' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      profileCompleted: false,
    });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      userId: user._id,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await User.comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Verify admin approval for non-admin accounts (instructors and students)
    if (user.role !== 'admin' && user.isApproved !== true) {
      return res.status(403).json({ success: false, message: 'Your account is pending admin approval. Please contact the administrator.' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: '30d',
    });

    return res.status(200).json({
      success: true,
      token,
      userId: user._id,
      role: user.role,
      profileCompleted: user.profileCompleted || false,
      name: user.name,
      email: user.email,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide your email' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Generate a simple mock reset token
    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    await User.findByIdAndUpdate(user._id, {
      $set: {
        resetPasswordToken: resetToken,
        resetPasswordExpire: Date.now() + 3600000 // 1 hour
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset email sent (simulated). Use token to reset.',
      resetToken,
      resetLink: `${req.protocol}://${req.get('host')}/reset-password?token=${resetToken}`
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/update-profile
router.post('/update-profile', async (req: Request, res: Response) => {
  try {
    const { userId, role, profileData } = req.body;

    if (!userId || !role || !profileData) {
      return res.status(400).json({ success: false, message: 'Missing required parameters' });
    }

    const updatedUser = await User.updateProfile(userId, profileData);
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile completed successfully',
      user: updatedUser,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/auth/profile/:userId
router.get('/profile/:userId', async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Return profile data excluding password
    const userCopy = { ...user };
    delete userCopy.password;

    return res.status(200).json({
      success: true,
      profile: userCopy,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/profile/:userId
router.put('/profile/:userId', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, dob, address, employeeId, designation, subjects, roll, grade, section } = req.body;

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updated = await User.findByIdAndUpdate(req.params.userId, {
      $set: {
        name: name || user.name,
        email: email || user.email,
        phone: phone || user.phone,
        dob: dob || user.dob,
        address: address || user.address,
        employeeId: employeeId || user.employeeId,
        designation: designation || user.designation,
        subjects: subjects || user.subjects,
        roll: roll || user.roll,
        grade: grade || user.grade,
        section: section || user.section,
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      profile: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/auth/users (Admin Route to fetch all students & instructors)
router.get('/users', async (req: Request, res: Response) => {
  try {
    const users = await User.find({});
    // Remove passwords before sending
    const safeUsers = users.map(user => {
      const copy = { ...user };
      delete copy.password;
      return copy;
    });
    return res.status(200).json({ success: true, users: safeUsers });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/auth/users/:id (Admin Route to delete user account)
router.delete('/users/:id', async (req: Request, res: Response) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/users/:id/approve (Admin Route to approve user account)
router.put('/users/:id/approve', async (req: Request, res: Response) => {
  try {
    const updated = await User.findByIdAndUpdate(req.params.id, { $set: { isApproved: true } });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({ success: true, message: 'User approved successfully', user: updated });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/users/:id/disapprove (Admin Route to revoke user approval)
router.put('/users/:id/disapprove', async (req: Request, res: Response) => {
  try {
    const updated = await User.findByIdAndUpdate(req.params.id, { $set: { isApproved: false } });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({ success: true, message: 'User disapproval updated successfully', user: updated });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
