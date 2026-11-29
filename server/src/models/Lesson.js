import mongoose from 'mongoose';

export const LESSON_TYPES = ['lesson', 'exam'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/; // 2026-11-29
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/; // 09:30

// A lesson or an exam (שיעור / מבחן) of one class, scheduled by its lecturer.
// Date and times are kept as plain strings ("2026-11-29", "09:30") so they
// never shift because of time zones, and they still sort correctly.
const lessonSchema = new mongoose.Schema(
  {
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    type: {
      type: String,
      enum: { values: LESSON_TYPES, message: 'Type must be lesson or exam' },
      default: 'lesson',
    },
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [DATE_RE, 'Date must look like 2026-11-29'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [TIME_RE, 'Start time must look like 09:30'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [TIME_RE, 'End time must look like 11:00'],
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.pre('validate', function () {
  // "HH:MM" strings compare correctly as text
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate('endTime', 'End time must be after the start time');
  }
});

lessonSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Lesson = mongoose.model('Lesson', lessonSchema);

export default Lesson;
