import Lead from '../models/Lead.js';
import { httpError } from '../utils/httpError.js';

// POST /api/leads  { name, email, message } - public, used by the Contact Us form
export async function createLead(req, res) {
  const { name, email, message } = req.body || {};
  // Only pick the allowed fields - never let the client set "handled".
  await Lead.create({ name, email, message });
  res.status(201).json({ message: 'Thanks! Your message was received.' });
}

// GET /api/admin/leads - newest first, unhandled before handled
export async function listLeads(req, res) {
  const leads = await Lead.find().sort({ handled: 1, createdAt: -1 });
  res.json({ leads });
}

// PATCH /api/admin/leads/:id  { handled }
export async function updateLead(req, res) {
  const { handled } = req.body || {};
  if (typeof handled !== 'boolean') throw httpError('handled must be true or false');

  const lead = await Lead.findByIdAndUpdate(req.params.id, { handled }, { new: true });
  if (!lead) throw httpError('Lead not found', 404);
  res.json({ lead });
}

// DELETE /api/admin/leads/:id
export async function deleteLead(req, res) {
  const lead = await Lead.findByIdAndDelete(req.params.id);
  if (!lead) throw httpError('Lead not found', 404);
  res.json({ message: 'Lead deleted' });
}
