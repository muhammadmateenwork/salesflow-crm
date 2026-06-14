import { APP_FULL_NAME } from '@/lib/config/app';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Add global error handlers to catch and log crashes
    process.on('uncaughtException', (error) => {
      console.error('[UNCAUGHT EXCEPTION]', error);
    });
    process.on('unhandledRejection', (reason, promise) => {
      console.error('[UNHANDLED REJECTION]', reason);
    });

    console.log(`🚀 ${APP_FULL_NAME} starting up...`);
    try {
      const { connectDB } = await import('@/lib/mongodb');
      const { seedDatabase } = await import('@/lib/seed');
      await connectDB();
      await seedDatabase();
      console.log('✅ Database initialized and seeded');
    } catch (error) {
      console.error('❌ Failed to initialize database:', error);
    }
  }
}
