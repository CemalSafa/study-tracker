import mongoose from 'mongoose';
import toJSON from './toJSON.js';

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Code is required'],
      trim: true,
      uppercase: true, // "web101" is stored as "WEB101"
      unique: true, // builds a unique index; MongoDB itself refuses duplicates (error 11000)
    },
  },
  { timestamps: true, toJSON }, // timestamps: createdAt and updatedAt
);

export default mongoose.model('Course', courseSchema);
