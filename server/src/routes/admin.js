import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  listUsers,
  createUser,
  updateUser,
  approveUser,
  deactivateUser,
  reactivateUser,
  deleteUser,
} from '../controllers/adminUsersController.js';
import {
  listClasses,
  createClass,
  updateClass,
  archiveClass,
  restoreClass,
  deleteClass,
  addStudent,
  removeStudent,
} from '../controllers/adminClassesController.js';
import { listLeads, updateLead, deleteLead } from '../controllers/leadsController.js';
import { getOverview } from '../controllers/adminOverviewController.js';

const router = Router();

// Every route in this file is for logged-in admins only
router.use(requireAuth, requireRole('admin'));

// Counts, what needs attention, and how each class is doing
router.get('/overview', getOverview);

// Students and lecturers (also pending registrations: ?status=pending)
router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:id', updateUser);
router.patch('/users/:id/approve', approveUser);
// Approved users are never deleted (that would erase their grades) - they are deactivated
router.patch('/users/:id/deactivate', deactivateUser);
router.patch('/users/:id/reactivate', reactivateUser);
// Only for rejecting a pending registration
router.delete('/users/:id', deleteUser);

// Classes and their students
router.get('/classes', listClasses);
router.post('/classes', createClass);
router.patch('/classes/:id', updateClass);
// A class with lessons is archived instead of deleted (and can be restored)
router.post('/classes/:id/archive', archiveClass);
router.post('/classes/:id/restore', restoreClass);
// Only for a class with no lessons yet
router.delete('/classes/:id', deleteClass);
router.post('/classes/:id/students', addStudent);
router.delete('/classes/:id/students/:studentId', removeStudent);

// Leads from the Contact Us form
router.get('/leads', listLeads);
router.patch('/leads/:id', updateLead);
router.delete('/leads/:id', deleteLead);

export default router;
