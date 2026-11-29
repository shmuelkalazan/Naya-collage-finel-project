import mongoose from 'mongoose';

// A class (כיתה): one lecturer teaches a group of students.
const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      trim: true,
      unique: true,
      minlength: [2, 'Class name must be at least 2 characters'],
      maxlength: [60, 'Class name must be at most 60 characters'],
    },
    // null = no lecturer assigned yet
    lecturer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true, // "my classes" for a lecturer
    },
    students: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      index: true, // "the classes I'm in" for a student
    },
    // Instead of deleting: an archived (finished) class is frozen and hidden from
    // lecturers and schedules, but students keep its grades and attendance.
    archivedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

classSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Class = mongoose.model('Class', classSchema);

export default Class;
