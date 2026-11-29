import Lesson from '../models/Lesson.js';
import Attendance from '../models/Attendance.js';
import Grade from '../models/Grade.js';

// Delete lessons together with their attendance and grades,
// so no records are left pointing at a lesson that no longer exists.
export async function deleteLessons(filter) {
  const lessonIds = await Lesson.find(filter).distinct('_id');
  if (lessonIds.length === 0) return;

  await Attendance.deleteMany({ lesson: { $in: lessonIds } });
  await Grade.deleteMany({ lesson: { $in: lessonIds } });
  await Lesson.deleteMany({ _id: { $in: lessonIds } });
}

// Delete everything recorded about a student (used when the student is deleted)
export async function deleteStudentRecords(studentId) {
  await Attendance.deleteMany({ student: studentId });
  await Grade.deleteMany({ student: studentId });
}
