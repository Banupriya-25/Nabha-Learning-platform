import fs from 'fs';
import path from 'path';
import mongoose, { Schema } from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readCollection(name: string): any[] {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeCollection(name: string, data: any[]) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// ---------------- MongoDB / Mongoose Connection ----------------
const MONGO_URI = process.env.MONGO_URI;
export let isMongoConnected = false;

if (MONGO_URI) {
  console.log('[Database] MONGO_URI detected. Connecting to MongoDB...');
  mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 3000
  })
    .then(() => {
      console.log('[Database] MongoDB connected successfully!');
      isMongoConnected = true;
    })
    .catch((err) => {
      console.error('[Database] MongoDB connection error:', err);
      console.log('[Database] Operating with local JSON file fallback...');
    });
} else {
  console.log('[Database] MONGO_URI is not defined in environment secrets. Using local JSON files under /data directory.');
}

// ---------------- Mongoose Schema Definitions ----------------
const Schemas: { [key: string]: Schema } = {
  users: new Schema({
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, required: true },
    profileCompleted: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
    designation: { type: String },
    phone: { type: String },
    address: { type: String },
    subject: { type: String },
    qualification: { type: String },
    experience: { type: Number },
    bio: { type: String },
    grade: { type: String },
    employeeId: { type: String },
    roll: { type: String },
    section: { type: String },
    guardianName: { type: String },
    resetPasswordToken: { type: String },
    resetPasswordExpire: { type: Number }
  }, { timestamps: true, versionKey: false }),

  lessons: new Schema({
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    title: { type: String, required: true },
    subject: { type: String, required: true },
    classLevel: { type: String, required: true },
    category: { type: String },
    duration: { type: String },
    description: { type: String },
    videoUrl: { type: String },
    instructorName: { type: String },
    uploadedBy: { type: String, ref: 'users' }
  }, { timestamps: true, versionKey: false }),

  notes: new Schema({
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    title: { type: String, required: true },
    chapter: { type: String },
    subject: { type: String, required: true },
    classLevel: { type: String, required: true },
    category: { type: String },
    description: { type: String },
    pdfUrl: { type: String },
    uploadedBy: { type: String, ref: 'users' }
  }, { timestamps: true, versionKey: false }),

  quizzes: new Schema({
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    title: { type: String, required: true },
    description: { type: String },
    subject: { type: String, required: true },
    classLevel: { type: String, required: true },
    timeLimit: { type: Number },
    passMark: { type: Number, default: 50 },
    questions: [{
      type: { type: String, default: 'mcq' },
      text: { type: String, required: true },
      options: [{ type: String }],
      correctAnswer: { type: String, required: true }
    }],
    createdBy: { type: String, ref: 'users' }
  }, { timestamps: true, versionKey: false }),

  progress: new Schema({
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    studentId: { type: String, ref: 'users', required: true },
    quizId: { type: String, ref: 'quizzes', required: true },
    score: { type: Number, required: true },
    completionPercentage: { type: Number, default: 100 },
    completedAt: { type: Date, default: Date.now }
  }, { timestamps: true, versionKey: false }),

  doubts: new Schema({
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    studentId: { type: String, ref: 'users', required: true },
    subject: { type: String, required: true },
    question: { type: String, required: true },
    status: { type: String, default: 'pending' },
    answer: { type: String },
    answeredBy: { type: String, ref: 'users' }
  }, { timestamps: true, versionKey: false })
};

// ---------------- Mock Query Helper for JSON fallback ----------------
export class QueryPromise<T> extends Promise<T> {
  private execFn: () => Promise<T>;

  constructor(execFn: () => Promise<T>) {
    let resolveRef: any;
    super((resolve) => {
      resolveRef = resolve;
    });
    this.execFn = async () => {
      const val = await execFn();
      resolveRef(val);
      return val;
    };
  }

  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execFn().then(onfulfilled, onrejected);
  }

  select(fields: string) {
    return this;
  }

  populate(pathStr: string) {
    return new QueryPromise<any>(async () => {
      const result = await this.execFn();
      if (!result) return result;

      const populateField = async (item: any) => {
        if (!item || typeof item !== 'object') return item;
        
        const fieldsToPopulate = [
          { field: 'uploadedBy', coll: 'users' },
          { field: 'createdBy', coll: 'users' },
          { field: 'studentId', coll: 'users' },
          { field: 'lessonId', coll: 'lessons' },
          { field: 'quizId', coll: 'quizzes' }
        ];

        for (const config of fieldsToPopulate) {
          const val = item[config.field];
          if (val && typeof val === 'string') {
            const collData = readCollection(config.coll);
            const found = collData.find(x => x._id === val || x.id === val);
            if (found) {
              const copy = { ...found };
              delete copy.password;
              item[config.field] = copy;
            }
          }
        }
        return item;
      };

      if (Array.isArray(result)) {
        return Promise.all(result.map(populateField));
      } else {
        return populateField(result);
      }
    });
  }
}

// ---------------- Hybrid Dual-Mode Adapter Creator ----------------
export function createModel(collectionName: string) {
  const name = collectionName.toLowerCase();
  
  // Define/get mongoose model if MONGO_URI is defined
  let mongoModel: mongoose.Model<any> | null = null;
  if (MONGO_URI) {
    const schema = Schemas[name];
    if (schema) {
      mongoModel = mongoose.models[name] || mongoose.model(name, schema);
    }
  }

  const getCollection = () => readCollection(name);
  const saveCollection = (data: any[]) => writeCollection(name, data);

  return {
    find(query: any = {}) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.find(query).lean();
      }
      return new QueryPromise<any[]>(async () => {
        let list = getCollection();
        list = list.filter(item => {
          for (const key in query) {
            if (query[key] !== undefined) {
              if (item[key] !== query[key]) return false;
            }
          }
          return true;
        });
        return list;
      });
    },

    findOne(query: any = {}) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.findOne(query).lean();
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        const found = list.find(item => {
          for (const key in query) {
            if (query[key] !== undefined) {
              if (item[key] !== query[key]) return false;
            }
          }
          return true;
        });
        return found || null;
      });
    },

    findById(id: string) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.findById(id).lean();
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        const found = list.find(item => item._id === id || item.id === id);
        return found || null;
      });
    },

    create(doc: any) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.create(doc).then(res => res ? (res.toObject ? res.toObject() : res) : null);
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        const newDoc = {
          _id: Math.random().toString(36).substr(2, 9),
          createdAt: new Date().toISOString(),
          ...doc
        };
        list.push(newDoc);
        saveCollection(list);
        return newDoc;
      });
    },

    findByIdAndUpdate(id: string, update: any, options: any = {}) {
      if (isMongoConnected && mongoModel) {
        const updateData = update.$set || update;
        return mongoModel.findByIdAndUpdate(id, { $set: updateData }, { new: true, ...options }).lean();
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        const idx = list.findIndex(item => item._id === id || item.id === id);
        if (idx === -1) return null;

        const current = list[idx];
        const updated = { ...current };

        const updateData = update.$set || update;
        for (const key in updateData) {
          updated[key] = updateData[key];
        }

        list[idx] = updated;
        saveCollection(list);
        return updated;
      });
    },

    findByIdAndDelete(id: string) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.findByIdAndDelete(id).lean();
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        const found = list.find(item => item._id === id || item.id === id);
        const filtered = list.filter(item => item._id !== id && item.id !== id);
        saveCollection(filtered);
        return found || null;
      });
    },

    deleteOne(query: any = {}) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.deleteOne(query);
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        const idx = list.findIndex(item => {
          for (const key in query) {
            if (item[key] !== query[key]) return false;
          }
          return true;
        });
        if (idx === -1) return { deletedCount: 0 };
        list.splice(idx, 1);
        saveCollection(list);
        return { deletedCount: 1 };
      });
    },

    deleteMany(query: any = {}) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.deleteMany(query);
      }
      return new QueryPromise<any>(async () => {
        const list = getCollection();
        let deletedCount = 0;
        const filtered = list.filter(item => {
          let match = true;
          for (const key in query) {
            if (item[key] !== query[key]) {
              match = false;
              break;
            }
          }
          if (match) deletedCount++;
          return !match;
        });
        saveCollection(filtered);
        return { deletedCount };
      });
    },

    countDocuments(query: any = {}) {
      if (isMongoConnected && mongoModel) {
        return mongoModel.countDocuments(query);
      }
      return new QueryPromise<number>(async () => {
        const list = getCollection();
        const filtered = list.filter(item => {
          for (const key in query) {
            if (item[key] !== query[key]) return false;
          }
          return true;
        });
        return filtered.length;
      });
    }
  };
}
