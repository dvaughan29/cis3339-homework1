const path = require('path');

require('dotenv').config({
  path: path.join(__dirname, '.env')
});

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const { Student, Course, Enrollment } = require('./models');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Serialize writes in this single-server application so enrollment
// creation cannot overlap student/course deletion.
let writeQueue = Promise.resolve();

function writeRoute(handler) {
  return async (req, res) => {
    const operation = writeQueue.then(() => handler(req, res));
    writeQueue = operation.catch(() => {});
    await operation;
  };
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function requiredText(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw httpError(400, `${label} is required and must be text.`);
  }

  return value.trim();
}

function validObjectId(value, label) {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw httpError(400, `${label} is invalid.`);
  }

  return value;
}

async function getStudent(objectId) {
  validObjectId(objectId, 'Student reference');

  const student = await Student.findById(objectId);

  if (!student) {
    throw httpError(404, 'Student not found.');
  }

  return student;
}

async function getCourse(objectId) {
  validObjectId(objectId, 'Course reference');

  const course = await Course.findById(objectId);

  if (!course) {
    throw httpError(404, 'Course not found.');
  }

  return course;
}

async function createStudent(req, res) {
  const body = req.body || {};

  const student = await Student.create({
    name: requiredText(body.name, 'Student name'),
    id: requiredText(body.id, 'Student ID'),
    phone: requiredText(body.phone, 'Phone number'),
    zip: requiredText(body.zip, 'ZIP code')
  });

  res.status(201).json({
    message: 'Student added successfully!',
    student
  });
}

async function removeStudent(student) {
  await Enrollment.deleteMany({ student: student._id });
  await Student.deleteOne({ _id: student._id });
}

// ---------- Health check ----------

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    message: connected
      ? 'API is running and MongoDB is connected.'
      : 'MongoDB is unavailable.',
    database: mongoose.connection.name || null
  });
});

// Return useful feedback if the database connection is lost.
app.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is unavailable. Please try again shortly.'
    });
  }

  next();
});

// ---------- Students ----------

// List all students, or search by name with ?name=John.
app.get('/api/students', async (req, res) => {
  const filter = {};

  if (req.query.name !== undefined) {
    const name = requiredText(req.query.name, 'Search name');

    // Escape special characters so the input is treated as literal text.
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    filter.name = {
      $regex: escapedName,
      $options: 'i'
    };
  }

  const students = await Student.find(filter)
    .sort({ name: 1, id: 1 });

  res.json(students);
});

app.post('/api/students', writeRoute(createStudent));

app.delete('/api/students/:studentId', writeRoute(async (req, res) => {
  const student = await getStudent(req.params.studentId);

  await removeStudent(student);

  res.json({
    message: 'Student and associated enrollments deleted successfully.',
    student
  });
}));

// ---------- Courses ----------

app.get('/api/courses', async (req, res) => {
  const courses = await Course.find().sort({ courseId: 1 });

  res.json(courses);
});

app.post('/api/courses', writeRoute(async (req, res) => {
  const body = req.body || {};

  const course = await Course.create({
    courseId: requiredText(body.courseId, 'Course ID'),
    courseName: requiredText(body.courseName, 'Course name')
  });

  res.status(201).json({
    message: 'Course added successfully!',
    course
  });
}));

app.delete('/api/courses/:courseId', writeRoute(async (req, res) => {
  const course = await getCourse(req.params.courseId);

  await Enrollment.deleteMany({ course: course._id });
  await Course.deleteOne({ _id: course._id });

  res.json({
    message: 'Course and associated enrollments deleted successfully.',
    course
  });
}));

// ---------- Enrollments ----------

app.get('/api/enrollments', async (req, res) => {
  const enrollments = await Enrollment.find()
    .populate('student')
    .populate('course')
    .sort({ createdAt: -1 });

  res.json(enrollments);
});

app.post('/api/enrollments', writeRoute(async (req, res) => {
  const body = req.body || {};

  const student = await getStudent(body.studentId);
  const course = await getCourse(body.courseId);

  const enrollment = await Enrollment.create({
    student: student._id,
    course: course._id
  });

  await enrollment.populate(['student', 'course']);

  res.status(201).json({
    message: 'Student enrolled successfully!',
    enrollment
  });
}));

// List the students enrolled in one course.
app.get('/api/courses/:courseId/students', async (req, res) => {
  const course = await getCourse(req.params.courseId);

  const enrollments = await Enrollment.find({
    course: course._id
  }).populate('student');

  const students = enrollments
    .map((enrollment) => enrollment.student)
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));

  res.json({
    course,
    students
  });
});

// ---------- Starter frontend compatibility ----------

app.post('/add-student', writeRoute(createStudent));

app.post('/find-student', async (req, res) => {
  const name = requiredText(req.body?.name, 'Student name');

  const student = await Student.findOne({ name }).sort({ id: 1 });

  if (!student) {
    throw httpError(404, 'Student not found.');
  }

  res.json(student);
});

app.post('/delete-student', writeRoute(async (req, res) => {
  const name = requiredText(req.body?.name, 'Student name');

  const student = await Student.findOne({ name }).sort({ id: 1 });

  if (!student) {
    throw httpError(404, 'Student not found.');
  }

  // The legacy page identifies students by name.
  // The new Vue frontend will delete using the unique MongoDB _id.
  const matchingNames = await Student.countDocuments({ name });

  if (matchingNames > 1) {
    throw httpError(
      409,
      'Multiple students have this name. Delete by unique student reference.'
    );
  }

  await removeStudent(student);

  res.json({
    message: 'Student deleted successfully.',
    student
  });
}));

// ---------- Production Vue frontend ----------

const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');

// Serve the files generated by the frontend build.
app.use(express.static(frontendDist));

// Return the Vue application for frontend routes.
// Keep unknown API routes as JSON 404 responses.
app.get(/.*/, (req, res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return next();
  }

  if (!req.accepts('html')) {
    return next();
  }

  res.sendFile(path.join(frontendDist, 'index.html'), (error) => {
    if (error) {
      next(error);
    }
  });
});


app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found.'
  });
});

// ---------- Central error handling ----------

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === 11000) {
    const fields = error.keyPattern || {};
    let message = 'This record already exists.';

    if ('student' in fields && 'course' in fields) {
      message = 'This student is already enrolled in this course.';
    } else if ('id' in fields) {
      message = 'A student with this student ID already exists.';
    } else if ('courseId' in fields) {
      message = 'A course with this course ID already exists.';
    }

    return res.status(409).json({ error: message });
  }

  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors)
      .map((item) => item.message);

    return res.status(400).json({
      error: messages.join(' ')
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid record reference or field value.'
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Request body must contain valid JSON.'
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request body is too large.'
    });
  }

  if (
    error.name === 'MongoServerSelectionError' ||
    error.name === 'MongooseServerSelectionError' ||
    error.name === 'MongoNetworkError'
  ) {
    return res.status(503).json({
      error: 'Database connection error. Please try again shortly.'
    });
  }

  if (error.status && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({
      error: error.message
    });
  }

  console.error('Unexpected server error:', error);

  res.status(500).json({
    error: 'An unexpected server error occurred.'
  });
});

// ---------- Startup ----------

async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing from backend/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });

    // Initialize collections and wait for unique indexes.
    await Promise.all([
      Student.init(),
      Course.init(),
      Enrollment.init()
    ]);

    console.log('MongoDB connected successfully!');
    console.log('Database:', mongoose.connection.name);

    const server = app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    server.on('error', async (error) => {
      console.error('Unable to start HTTP server:', error.message);
      await mongoose.disconnect();
      process.exitCode = 1;
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    await mongoose.disconnect();
    process.exitCode = 1;
  }
}

startServer();