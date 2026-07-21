import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure upload directories exist
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const VIDEOS_DIR = path.join(UPLOAD_DIR, 'videos');
const NOTES_DIR = path.join(UPLOAD_DIR, 'notes');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
if (!fs.existsSync(VIDEOS_DIR)) {
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
}
if (!fs.existsSync(NOTES_DIR)) {
  fs.mkdirSync(NOTES_DIR, { recursive: true });
}

// Config for Video uploads (Max 500MB, Video files only)
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, VIDEOS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const videoFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only video files are allowed!') as any, false);
  }
};

export const uploadVideo = multer({
  storage: videoStorage,
  fileFilter: videoFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
  },
});

// Config for Note (PDF) uploads (Max 50MB, PDF only)
const noteStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, NOTES_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const noteFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed!') as any, false);
  }
};

export const uploadNote = multer({
  storage: noteStorage,
  fileFilter: noteFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});
