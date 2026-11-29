import User, { MANAGED_ROLES } from '../models/User.js';
import Class from '../models/Class.js';
import Lead from '../models/Lead.js';
import { collectStats, studentSummary, classSummary } from '../utils/stats.js';

// GET /api/admin/overview - the admin's home page:
// how many people and classes there are, what needs attention, and how each class is doing
export async function getOverview(req, res) {
  const countUsers = (filter) => User.countDocuments({ role: { $in: MANAGED_ROLES }, ...filter });

  const [students, lecturers, deactivated, pendingRegistrations, unhandledLeads, archivedClasses, classes] =
    await Promise.all([
      countUsers({ role: 'student', status: 'active' }),
      countUsers({ role: 'lecturer', status: 'active' }),
      countUsers({ status: 'inactive' }),
      countUsers({ status: 'pending' }),
      Lead.countDocuments({ handled: false }),
      Class.countDocuments({ archivedAt: { $ne: null } }),
      Class.find({ archivedAt: null })
        .populate('lecturer', 'name status')
        // Deactivated students don't count, like in the lecturer's own report
        .populate({ path: 'students', select: '_id', match: { status: 'active' } })
        .sort({ name: 1 }),
    ]);

  const stats = await collectStats(classes.map((c) => c._id));

  res.json({
    counts: { students, lecturers, deactivated, classes: classes.length, archivedClasses },
    attention: {
      pendingRegistrations,
      unhandledLeads,
      classesWithoutLecturer: classes.filter((c) => !c.lecturer || c.lecturer.status !== 'active').length,
    },
    classes: classes.map((cls) => ({
      _id: cls._id,
      name: cls.name,
      // A deactivated lecturer can't teach, so the class shows as having none
      lecturer: cls.lecturer?.status === 'active' ? { _id: cls.lecturer._id, name: cls.lecturer.name } : null,
      studentCount: cls.students.length,
      lessonCount: stats.lessonCount(cls._id),
      ...classSummary(cls.students.map((s) => studentSummary(stats.of(cls._id, s._id)))),
    })),
  });
}
