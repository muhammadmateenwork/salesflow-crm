import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { seedDatabase, resetSeedFlag } from '@/lib/seed';
import { getAuthUser, unauthorized, forbidden } from '@/lib/auth';
import { User, Lead, Client, Task, Activity, Interaction, NotificationRead } from '@/lib/models';

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) {
      return unauthorized();
    }
    if (authUser.role !== 'admin') {
      return forbidden();
    }

    await connectDB();

    // Check for reset parameter
    const { searchParams } = new URL(request.url);
    const reset = searchParams.get('reset');

    if (reset === 'true') {
      // Drop all data and re-seed from scratch
      await Promise.all([
        User.deleteMany({}),
        Lead.deleteMany({}),
        Client.deleteMany({}),
        Task.deleteMany({}),
        Activity.deleteMany({}),
        Interaction.deleteMany({}),
        NotificationRead.deleteMany({}),
      ]);
      // Reset the seed flag so it can run again
      resetSeedFlag();
    }

    await seedDatabase();

    return Response.json({
      seeded: true,
      message: reset === 'true' ? 'Database reset and re-seeded successfully' : 'Database seeded successfully',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    console.error('Seed error:', message);
    return Response.json({ seeded: false, error: message }, { status: 500 });
  }
}
