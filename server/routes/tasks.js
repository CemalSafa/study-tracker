// Router for /api/tasks. Paths here are relative: '/' means /api/tasks.

import express from 'express';
import mongoose from 'mongoose';
import HttpError from '../middleware/HttpError.js';
import Course from '../models/Course.js';
import Task, { TASK_STATUSES } from '../models/Task.js';

const router = express.Router();

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const COURSE_FIELDS = 'name code'; // what a task shows of its course (plus the id)

async function findTask(id) {
  const task = await Task.findById(id);
  if (!task) throw new HttpError(404, 'Task not found');
  return task;
}

// Query values arrive as text: "2" becomes 2, anything that is not a whole number becomes NaN
function toWholeNumber(text) {
  return /^\d{1,9}$/.test(text) ? Number(text) : NaN;
}

// Checks ?status= &course= &page= &limit= and reports every problem at once
function readListQuery(query) {
  const details = [];
  const filter = {};

  if (query.status !== undefined) {
    if (TASK_STATUSES.includes(query.status)) filter.status = query.status;
    else details.push({ field: 'status', message: 'Status must be todo, doing or done' });
  }

  if (query.course !== undefined) {
    if (mongoose.isObjectIdOrHexString(query.course)) filter.course = query.course;
    else details.push({ field: 'course', message: 'Must be a valid id' });
  }

  const page = query.page === undefined ? 1 : toWholeNumber(query.page);
  if (!(page >= 1)) {
    details.push({ field: 'page', message: 'Page must be a whole number from 1' });
  }

  const limit = query.limit === undefined ? DEFAULT_LIMIT : toWholeNumber(query.limit);
  if (!(limit >= 1 && limit <= MAX_LIMIT)) {
    details.push({ field: 'limit', message: `Limit must be a whole number from 1 to ${MAX_LIMIT}` });
  }

  if (details.length > 0) throw new HttpError(400, 'Validation failed', details);
  return { filter, page, limit };
}

router.get('/', async (req, res) => {
  const { filter, page, limit } = readListQuery(req.query);

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // newest first; _id decides between equal times
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('course', COURSE_FIELDS),
    Task.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total });
});

router.get('/:id', async (req, res) => {
  const task = await findTask(req.params.id);
  res.json(await task.populate('course', COURSE_FIELDS));
});

router.post('/', async (req, res) => {
  // Only these fields are taken from the body: id, createdAt and updatedAt are ignored
  const { title, course, status, dueDate } = req.body ?? {};
  const task = new Task({ title, course, status, dueDate });
  await task.validate();

  if (!(await Course.exists({ _id: task.course }))) throw new HttpError(404, 'Course not found');
  await task.save();

  // The course may have been deleted while the task was being saved: undo in that case
  if (!(await Course.exists({ _id: task.course }))) {
    await task.deleteOne();
    throw new HttpError(404, 'Course not found');
  }

  res.status(201).json(await task.populate('course', COURSE_FIELDS));
});

router.patch('/:id', async (req, res) => {
  const { title, status, dueDate } = req.body ?? {};
  const task = await findTask(req.params.id);
  if (title !== undefined) task.title = title;
  if (status !== undefined) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate; // null removes the date
  await task.save(); // save() runs the schema validators
  res.json(await task.populate('course', COURSE_FIELDS));
});

router.delete('/:id', async (req, res) => {
  const task = await findTask(req.params.id);
  await task.deleteOne();
  res.status(204).end();
});

export default router;
