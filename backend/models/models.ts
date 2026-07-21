import bcrypt from 'bcryptjs';
import { createModel } from '../db';

export const UserModel = createModel('users');
export const LessonModel = createModel('lessons');
export const NoteModel = createModel('notes');
export const QuizModel = createModel('quizzes');
export const ProgressModel = createModel('progress');
export const DoubtModel = createModel('doubts');

// Enhanced User model operations to support password hashing and validation
export const User = {
  ...UserModel,
  
  async create(userData: any) {
    const copy = { ...userData };
    if (copy.password) {
      const salt = await bcrypt.genSalt(10);
      copy.password = await bcrypt.hash(copy.password, salt);
    }
    if (copy.profileCompleted === undefined) {
      copy.profileCompleted = false;
    }
    if (copy.isApproved === undefined) {
      copy.isApproved = copy.role === 'admin';
    }
    return UserModel.create(copy);
  },

  async comparePassword(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  },

  async updateProfile(userId: string, profileData: any) {
    return UserModel.findByIdAndUpdate(userId, {
      $set: {
        ...profileData,
        profileCompleted: true
      }
    });
  }
};

export const Lesson = LessonModel;
export const Note = NoteModel;
export const Quiz = QuizModel;
export const Progress = ProgressModel;
export const Doubt = DoubtModel;
