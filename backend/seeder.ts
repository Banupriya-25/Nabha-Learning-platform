import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User, UserModel, Lesson, Note, Quiz, Progress } from './models/models';

const DATA_DIR = path.join(process.cwd(), 'data');

export async function seedDatabase() {
  console.log('[Seeder] Checking and pre-populating Nabha School databases...');

  // Ensure local DATA_DIR exists for file fallback
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const loadCollection = (name: string): any[] => {
    const filePath = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(filePath)) return [];
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      return [];
    }
  };

  const saveCollection = (name: string, data: any[]) => {
    const filePath = path.join(DATA_DIR, `${name}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  };

  // Wait for MongoDB to connect if MONGO_URI is set
  const MONGO_URI = process.env.MONGO_URI;
  let useMongo = false;
  if (MONGO_URI) {
    if ((mongoose.connection.readyState as any) !== 1) {
      console.log('[Seeder] Waiting for MongoDB connection to be established...');
      for (let i = 0; i < 50; i++) {
        if ((mongoose.connection.readyState as any) === 1) {
          useMongo = true;
          break;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } else {
      useMongo = true;
    }
    if (useMongo) {
      console.log('[Seeder] MongoDB connection active. Seeding MongoDB directly!');
    } else {
      console.log('[Seeder] MongoDB connection timed out. Falling back to JSON database files for seed.');
    }
  }

  // Define passwords
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const regularPasswordHash = await bcrypt.hash('password123', 10);

  // 1. Seed Users
  let usersToSeed = [
    {
      _id: 'admin_user',
      name: 'Administrator',
      email: 'admin@nabhaschool.com',
      password: adminPasswordHash,
      role: 'admin',
      profileCompleted: true,
      isApproved: true,
      designation: 'Patiala District Board Inspector',
      phone: '+91 98765 43210',
      address: 'Nabha Secretariat, Patiala District, Punjab',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'admin_user_2',
      name: 'Admin Principal',
      email: 'admin@nabha.edu.in',
      password: adminPasswordHash,
      role: 'admin',
      profileCompleted: true,
      isApproved: true,
      designation: 'School Principal',
      phone: '+91 98765 00000',
      address: 'Main Campus, Nabha, Punjab',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'teacher_user_1',
      name: 'Mrs. Balwinder Sharma',
      email: 'teacher1@nabhaschool.com',
      password: regularPasswordHash,
      role: 'instructor',
      profileCompleted: true,
      isApproved: true,
      subject: 'Mathematics',
      qualification: 'M.Sc (Mathematics), B.Ed',
      experience: 12,
      bio: 'Dedicated to simplifying concepts for students in rural Nabha region. Bilingual instructions specialist.',
      grade: 'High (9-10)',
      employeeId: 'EP-1002',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'teacher_user_2',
      name: 'S. Sukhdev Singh',
      email: 'teacher2@nabhaschool.com',
      password: regularPasswordHash,
      role: 'instructor',
      profileCompleted: true,
      isApproved: true,
      subject: 'Science',
      qualification: 'M.Sc (Physics), B.Ed',
      experience: 8,
      bio: 'Passionate physics and chemistry mentor. Focused on PSEB and board preparations.',
      grade: 'Senior Secondary (11-12)',
      employeeId: 'EP-1003',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'student_user_1',
      name: 'Harmanpreet Singh',
      email: 'student@nabhaschool.com',
      password: regularPasswordHash,
      role: 'student',
      profileCompleted: true,
      isApproved: true,
      roll: '10401',
      grade: 'Class 10',
      section: 'Section A',
      guardianName: 'S. Jagtar Singh',
      phone: '+91 99887 76655',
      createdAt: new Date().toISOString()
    }
  ];

  if (useMongo) {
    for (const u of usersToSeed) {
      const existing = await User.findOne({ email: u.email });
      if (existing) {
        await User.findByIdAndUpdate(existing._id, {
          $set: {
            password: u.password,
            isApproved: true,
            role: u.role,
            profileCompleted: true
          }
        });
      } else {
        await UserModel.create(u);
      }
    }
    console.log('[Seeder] Sync/seeded users in MongoDB.');
  } else {
    let users = loadCollection('users');
    for (const u of usersToSeed) {
      const idx = users.findIndex(x => x.email === u.email || x._id === u._id);
      if (idx !== -1) {
        users[idx].password = u.password;
        users[idx].isApproved = true;
        users[idx].profileCompleted = true;
      } else {
        users.push(u);
      }
    }
    saveCollection('users', users);
    console.log('[Seeder] Sync/seeded users in local JSON file.');
  }

  // 2. Seed Lessons
  const subjects = ['Mathematics', 'Science', 'English', 'Punjabi', 'Social Studies', 'Hindi', 'Computer Science'];
  const classes = [
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12'
  ];

  const sampleYtLinks = [
    'https://www.youtube.com/watch?v=9WBy-8A7S_4', // Real Numbers
    'https://www.youtube.com/watch?v=kYF_g8vU-Zk', // Quadratic
    'https://www.youtube.com/watch?v=zJZL_ZqB0s8', // Chemical
    'https://www.youtube.com/watch?v=R_w4WbS5Hoo', // English
    'https://www.youtube.com/watch?v=B_9U3U30yA4', // Punjabi
    'https://www.youtube.com/watch?v=A_WBy-8A7S4', // Computer
    'https://www.youtube.com/watch?v=7uV8ZqB0s8A'  // Social
  ];

  let lessonsToSeed: any[] = [];
  let counter = 1;
  classes.forEach((classLvl) => {
    for (let i = 1; i <= 5; i++) {
      const sub = subjects[(i - 1) % subjects.length];
      const ytLink = sampleYtLinks[(counter - 1) % sampleYtLinks.length];
      lessonsToSeed.push({
        _id: `seed_lesson_${counter}`,
        title: `${sub} - ${classLvl} Syllabus Chapter ${i}`,
        subject: sub,
        classLevel: classLvl,
        category: 'Core Curriculum',
        duration: `${20 + (i * 3)} Mins`,
        description: `Chapter lesson detailing crucial state guidelines and textbook chapters for ${sub} (${classLvl}). Highly recommended for PSEB Board revisions and annual preparations.`,
        videoUrl: ytLink,
        instructorName: i % 2 === 0 ? 'Mrs. Balwinder Sharma' : 'S. Sukhdev Singh',
        uploadedBy: i % 2 === 0 ? 'teacher_user_1' : 'teacher_user_2',
        createdAt: new Date(Date.now() - (counter * 3600000)).toISOString()
      });
      counter++;
    }
  });

  if (useMongo) {
    const existingCount = await Lesson.countDocuments({});
    if (existingCount === 0) {
      await Lesson.deleteMany({});
      for (const l of lessonsToSeed) {
        await Lesson.create(l);
      }
      console.log(`[Seeder] Seeded ${lessonsToSeed.length} lessons into MongoDB.`);
    } else {
      console.log('[Seeder] Lessons already exist in MongoDB.');
    }
  } else {
    let lessons = loadCollection('lessons');
    if (lessons.length === 0) {
      saveCollection('lessons', lessonsToSeed);
      console.log(`[Seeder] Seeded ${lessonsToSeed.length} core learning lessons in local JSON file.`);
    }
  }

  // 3. Seed Revision Notes
  const notesToSeed = [
    {
      _id: 'seed_note_1',
      title: 'Class 10 Trigonometry Formula Sheet',
      chapter: 'Chapter 8',
      subject: 'Mathematics',
      classLevel: 'Class 10',
      category: 'Formula Sheet',
      description: 'Complete board-recommended revision formula index for trigonometric ratios, complementary angles, and identities.',
      pdfUrl: 'https://images.unsplash.com/photo-1517842645767-c639042777db?q=80&w=1000',
      uploadedBy: 'teacher_user_1',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'seed_note_2',
      title: 'Class 10 Acid Base Salts Quick Revision',
      chapter: 'Chapter 2',
      subject: 'Science',
      classLevel: 'Class 10',
      category: 'Revision Guide',
      description: 'PSEB curriculum core guide on neutralisation reactions, pH values, and chemical compound equations.',
      pdfUrl: 'https://images.unsplash.com/photo-1517842645767-c639042777db?q=80&w=1000',
      uploadedBy: 'teacher_user_2',
      createdAt: new Date().toISOString()
    }
  ];

  if (useMongo) {
    const existingCount = await Note.countDocuments({});
    if (existingCount === 0) {
      await Note.deleteMany({});
      for (const n of notesToSeed) {
        await Note.create(n);
      }
      console.log('[Seeder] Seeded revision notes into MongoDB.');
    } else {
      console.log('[Seeder] Revision notes already exist in MongoDB.');
    }
  } else {
    let notes = loadCollection('notes');
    if (notes.length === 0) {
      saveCollection('notes', notesToSeed);
      console.log('[Seeder] Seeded sample revision notes in local JSON file.');
    }
  }

  // 4. Seed Quizzes
  const quizzesToSeed = [
    {
      _id: 'seed_quiz_1',
      title: 'Class 10 Mathematics - Real Numbers Diagnostic',
      description: 'Test your understanding on HCF, LCM, Euclid Division, and Irrational proofs.',
      subject: 'Mathematics',
      classLevel: 'Class 10',
      timeLimit: 15,
      passMark: 50,
      createdBy: 'teacher_user_1',
      questions: [
        {
          type: 'mcq',
          text: 'Which of the following is an irrational number?',
          options: ['√4', '3.14', '√2', '2/3'],
          correctAnswer: '√2'
        },
        {
          type: 'mcq',
          text: 'The HCF of 135 and 225 is:',
          options: ['15', '30', '45', '60'],
          correctAnswer: '45'
        }
      ],
      createdAt: new Date().toISOString()
    }
  ];

  if (useMongo) {
    const existingCount = await Quiz.countDocuments({});
    if (existingCount === 0) {
      await Quiz.deleteMany({});
      for (const q of quizzesToSeed) {
        await Quiz.create(q);
      }
      console.log('[Seeder] Seeded board quizzes into MongoDB.');
    } else {
      console.log('[Seeder] Board quizzes already exist in MongoDB.');
    }
  } else {
    let quizzes = loadCollection('quizzes');
    if (quizzes.length === 0) {
      saveCollection('quizzes', quizzesToSeed);
      console.log('[Seeder] Seeded board quizzes in local JSON file.');
    }
  }

  // 5. Seed Progress
  const progressToSeed = [
    {
      _id: 'seed_prog_1',
      studentId: 'student_user_1',
      quizId: 'seed_quiz_1',
      score: 100,
      completionPercentage: 100,
      completedAt: new Date().toISOString()
    }
  ];

  if (useMongo) {
    const existingCount = await Progress.countDocuments({});
    if (existingCount === 0) {
      await Progress.deleteMany({});
      for (const p of progressToSeed) {
        await Progress.create(p);
      }
      console.log('[Seeder] Seeded student performance progress logs into MongoDB.');
    } else {
      console.log('[Seeder] Progress logs already exist in MongoDB.');
    }
  } else {
    let progress = loadCollection('progress');
    if (progress.length === 0) {
      saveCollection('progress', progressToSeed);
      console.log('[Seeder] Seeded student performance progress logs in local JSON file.');
    }
  }

  console.log('[Seeder] Database checks and seeding completed successfully!');
}
