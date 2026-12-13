import mongoose from 'mongoose';
import toJSON from './toJSON.js';

// Also used by the tasks router to check the ?status= filter
export const TASK_STATUSES = ['todo', 'doing', 'done'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [1, 'Title must be at least 1 character'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    // Stores only the course's id; populate() replaces it with the course itself
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    status: {
      type: String,
      required: [true, 'Status is required'], // enum alone would accept null
      enum: { values: TASK_STATUSES, message: 'Status must be todo, doing or done' },
      default: 'todo',
    },
    dueDate: Date, // optional
  },
  { timestamps: true, toJSON },
);

export default mongoose.model('Task', taskSchema);
