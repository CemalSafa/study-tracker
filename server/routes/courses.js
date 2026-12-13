// Router for /api/courses. Paths here are relative: '/' means /api/courses.
// No try/catch: in Express 5 a rejected promise goes to the error handler by itself.

import express from 'express';
import HttpError from '../middleware/HttpError.js';
import Course from '../models/Course.js';
import Task from '../models/Task.js';

const router = express.Router();

// A malformed id makes findById throw a CastError (400); an unknown id gives null (404)
async function findCourse(id) {
  const course = await Course.findById(id);
  if (!course) throw new HttpError(404, 'Course not found');
  return course;
}

router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ code: 1 });
  res.json(courses);
});

router.get('/:id', async (req, res) => {
  res.json(await findCourse(req.params.id));
});

router.post('/', async (req, res) => {
  // Only these fields are taken from the body: id, createdAt and updatedAt are ignored
  const { name, code } = req.body ?? {};
  const course = await Course.create({ name, code });
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  const { name, code } = req.body ?? {};
  const course = await findCourse(req.params.id);
  if (name !== undefined) course.name = name;
  if (code !== undefined) course.code = code;
  await course.save(); // save() runs the schema validators
  res.json(course);
});

router.delete('/:id', async (req, res) => {
  const course = await findCourse(req.params.id);
  if (await Task.exists({ course: course._id })) {
    throw new HttpError(409, 'Cannot delete a course that still has tasks');
  }
  await course.deleteOne();
  // A task created between the check and the delete must not be left without its course
  await Task.deleteMany({ course: course._id });
  res.status(204).end();
});

export default router;
