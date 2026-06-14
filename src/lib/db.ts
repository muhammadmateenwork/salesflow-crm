// MongoDB database access - re-exports Mongoose models
// All API routes should import from here
export { User, Lead, Client, Interaction, Task, Activity } from './models';
export { default as connectDB } from './mongodb';
