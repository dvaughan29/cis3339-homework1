const mongoose = require('mongoose');

const { Schema } = mongoose;

// Student IDs, phone numbers, and ZIP codes are stored as strings.
const studentSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true
    },
    id: {
      type: String,
      required: [true, 'Student ID is required'],
      trim: true,
      unique: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true
    },
    zip: {
      type: String,
      required: [true, 'ZIP code is required'],
      trim: true
    }
  },
  { timestamps: true }
);

const courseSchema = new Schema(
  {
    courseId: {
      type: String,
      required: [true, 'Course ID is required'],
      trim: true,
      uppercase: true,
      unique: true
    },
    courseName: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true
    }
  },
  { timestamps: true }
);

const enrollmentSchema = new Schema(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required']
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required']
    }
  },
  { timestamps: true }
);

// The same student cannot enroll in the same course twice.
enrollmentSchema.index(
  { student: 1, course: 1 },
  { unique: true }
);

const Student = mongoose.model('Student', studentSchema);
const Course = mongoose.model('Course', courseSchema);
const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

module.exports = {
  Student,
  Course,
  Enrollment
};