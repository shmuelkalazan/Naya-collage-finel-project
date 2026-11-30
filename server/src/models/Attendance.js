import mongoose from 'mongoose';

export const ATTENDANCE_STATUSES = ['present', 'late', 'absent'];

// Attendance (נוכחות) of one student in one lesson
const attendanceSchema = new mongoose.Schema(
  {
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: { values: ATTENDANCE_STATUSES, message: 'Invalid attendance status' },
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// One record per student per lesson
attendanceSchema.index({ lesson: 1, student: 1 }, { unique: true });

attendanceSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;
