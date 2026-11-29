import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  listUsers,
  createUser,
  updateUser,
  approveUser,
  deleteUser,
} from '../controllers/adminUsersController.js';
import {
  listClasses,
  createClass,
  updateClass,
  deleteClass,
  addStudent,
  removeStudent,
} from '../controllers/adminClassesController.js';
import { listLeads, updateLead, deleteLead } from '../controllers/leadsController.js';

const router = Router();

// Every route in this file is for logged-in admins only
router.use(requireAuth, requireRole('admin'));

// Students and lecturers (also pending registrations: ?status=pending)
router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:id', updateUser);
router.patch('/users/:id/approve', approveUser);
router.delete('/users/:id', deleteUser);

// Classes and their students
router.get('/classes', listClasses);
router.post('/classes', createClass);
router.patch('/classes/:id', updateClass);
router.delete('/classes/:id', deleteClass);
router.post('/classes/:id/students', addStudent);
router.delete('/classes/:id/students/:studentId', removeStudent);

// Leads from the Contact Us form
router.get('/leads', listLeads);
router.patch('/leads/:id', updateLead);
router.delete('/leads/:id', deleteLead);

export default router;
