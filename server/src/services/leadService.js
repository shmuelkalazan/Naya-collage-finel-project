// Leads: messages sent through the public Contact Us form
import Lead from '../models/Lead.js';
import { httpError } from '../utils/httpError.js';

// Only these fields are used - nobody can send a lead that is already "handled"
export function createLead({ name, email, message }) {
  return Lead.create({ name, email, message });
}

// Unhandled first, newest first
export function listLeads() {
  return Lead.find().sort({ handled: 1, createdAt: -1 });
}

export async function setHandled(id, handled) {
  if (typeof handled !== 'boolean') throw httpError('handled must be true or false');

  const lead = await Lead.findByIdAndUpdate(id, { handled }, { new: true });
  if (!lead) throw httpError('Lead not found', 404);
  return lead;
}

export async function deleteLead(id) {
  const lead = await Lead.findByIdAndDelete(id);
  if (!lead) throw httpError('Lead not found', 404);
  return lead;
}
