import mongoose from 'mongoose';

// A student's grade (ציון) in one exam (a Lesson with type "exam")
const gradeSchema = new mongoose.Schema(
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
    score: {
      type: Number,
      required: [true, 'Score is required'],
      min: [0, 'Score must be between 0 and 100'],
      max: [100, 'Score must be between 0 and 100'],
    },
  },
  {
    timestamps: true,
  }
);

// One grade per student per exam
gradeSchema.index({ lesson: 1, student: 1 }, { unique: true });

gradeSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Grade = mongoose.model('Grade', gradeSchema);

export default Grade;
