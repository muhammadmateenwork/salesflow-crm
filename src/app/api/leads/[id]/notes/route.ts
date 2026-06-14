import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Lead, Activity } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';
import { formatRecord } from '@/lib/format';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { note } = body;

    if (!note || !note.trim()) {
      return Response.json({ error: 'Note content is required' }, { status: 400 });
    }

    const lead = await Lead.findById(id).lean();
    if (!lead) {
      return Response.json({ error: 'Lead not found' }, { status: 404 });
    }

    const assignedToId = lead.assignedTo?.toString();
    if (authUser.role !== 'admin' && assignedToId !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const timestamp = new Date().toISOString();
    const newNote = `[${timestamp}] ${note.trim()}`;
    const updatedNotes = lead.notes ? `${newNote}\n${lead.notes}` : newNote;

    const updatedLead = await Lead.findByIdAndUpdate(id, { notes: updatedNotes }, { new: true })
      .populate('assignedTo', 'id name email')
      .populate('client', 'id name company')
      .lean();

    await Activity.create({
      type: 'note_added',
      description: `Note added to lead "${lead.name}"`,
      user: authUser.userId,
      lead: id,
    });

    return Response.json({ lead: formatRecord(updatedLead) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
