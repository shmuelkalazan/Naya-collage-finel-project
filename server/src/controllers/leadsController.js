// HTTP layer for leads (the Contact Us form): reads the request, calls leadService, sends the answer.
import * as leadService from '../services/leadService.js';

// POST /api/leads  { name, email, message } - public
export async function createLead(req, res) {
  const { name, email, message } = req.body || {};
  const lead = await leadService.createLead({ name, email, message });
  req.log.info({ event: 'lead.created', leadId: String(lead._id) }, 'New Contact Us message');
  res.status(201).json({ message: 'Thanks! Your message was received.' });
}

// GET /api/admin/leads
export async function listLeads(req, res) {
  const leads = await leadService.listLeads();
  res.json({ leads });
}

// PATCH /api/admin/leads/:id  { handled }
export async function updateLead(req, res) {
  const lead = await leadService.setHandled(req.params.id, req.body?.handled);
  res.json({ lead });
}

// DELETE /api/admin/leads/:id
export async function deleteLead(req, res) {
  const lead = await leadService.deleteLead(req.params.id);
  req.log.info({ event: 'lead.deleted', leadId: String(lead._id) }, 'Lead deleted');
  res.json({ message: 'Lead deleted' });
}
