// Puts a few example courses and tasks into the database.
// Safe to run again and again: it only adds what is missing and never changes or
// deletes existing data. A course is recognised by its code, a task by its title
// within the course.
//
// development: npm run seed          (reads server/.env)
// Compose:     docker compose exec api node seed.js

import mongoose from 'mongoose';
import config from './config.js';
import Course from './models/Course.js';
import Task from './models/Task.js';

const examples = [
  {
    name: 'Web Programming',
    code: 'WEB101',
    tasks: [
      { title: 'Read the Express routing guide', status: 'done' },
      { title: 'Split the API into routers', status: 'done' },
      { title: 'Write the central error handler', status: 'doing' },
      { title: 'Build the React client', status: 'todo' },
      { title: 'Run the whole stack with Docker Compose', status: 'todo', dueDate: '2026-12-17' },
    ],
  },
  {
    name: 'Database Systems',
    code: 'DB201',
    tasks: [
      { title: 'Review primary and foreign keys', status: 'done' },
      { title: 'Practise aggregation queries', status: 'doing' },
      { title: 'Compare SQL and document databases', status: 'todo' },
      { title: 'Prepare for the final exam', status: 'todo', dueDate: '2027-01-11' },
    ],
  },
  {
    name: 'Operating Systems',
    code: 'OS301',
    tasks: [
      { title: 'Summarise process scheduling', status: 'doing' },
      { title: 'Solve the deadlock exercises', status: 'todo', dueDate: '2026-12-22' },
      { title: 'Read about virtual memory', status: 'todo' },
    ],
  },
];

await mongoose.connect(config.mongodbUri);

let coursesAdded = 0;
let tasksAdded = 0;

for (const { name, code, tasks } of examples) {
  let course = await Course.findOne({ code });
  if (!course) {
    course = await Course.create({ name, code });
    coursesAdded += 1;
  }

  for (const task of tasks) {
    const exists = await Task.exists({ title: task.title, course: course._id });
    if (!exists) {
      await Task.create({ ...task, course: course._id });
      tasksAdded += 1;
    }
  }
}

console.log(`Seed finished: ${coursesAdded} course(s) and ${tasksAdded} task(s) added.`);
await mongoose.disconnect(); // without this the open connection keeps the process running
