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
    },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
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
