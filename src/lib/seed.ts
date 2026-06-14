import { User, Lead, Client, Interaction, Task, Activity } from './models';
import { hashPassword } from './auth';
import { DEMO_USERS } from '@/lib/config/demo';

let seedingInProgress = false;
let hasSeeded = false;

/** Reset the seed flag so seedDatabase() can run again (used by admin reset endpoint) */
export function resetSeedFlag() {
  hasSeeded = false;
}

export async function seedDatabase(): Promise<void> {
  // Prevent concurrent seeding
  if (seedingInProgress || hasSeeded) return;
  seedingInProgress = true;

  try {
    // Check if already seeded by looking for admin user
    const existingAdmin = await User.findOne({ email: DEMO_USERS.admin.email });
    if (existingAdmin) {
      console.log('📊 Database already seeded, skipping...');
      hasSeeded = true;
      return;
    }

    console.log('🌱 Seeding database with demo data...');

    // Create users
    const adminPassword = await hashPassword(DEMO_USERS.admin.password);
    const sales1Password = await hashPassword(DEMO_USERS.sales1.password);
    const sales2Password = await hashPassword(DEMO_USERS.sales2.password);

    const admin = await User.create({
      name: DEMO_USERS.admin.name,
      email: DEMO_USERS.admin.email,
      password: adminPassword,
      role: DEMO_USERS.admin.role,
    });

    const sales1 = await User.create({
      name: DEMO_USERS.sales1.name,
      email: DEMO_USERS.sales1.email,
      password: sales1Password,
      role: DEMO_USERS.sales1.role,
    });

    const sales2 = await User.create({
      name: DEMO_USERS.sales2.name,
      email: DEMO_USERS.sales2.email,
      password: sales2Password,
      role: DEMO_USERS.sales2.role,
    });

    const sales3 = await User.create({
      name: DEMO_USERS.sales3.name,
      email: DEMO_USERS.sales3.email,
      password: sales2Password,
      role: DEMO_USERS.sales3.role,
    });

    // Create clients
    const clientsData = [
      { name: 'Acme Corporation', email: 'contact@acmecorp.com', phone: '+1 (555) 0101', company: 'Acme Corporation', address: '123 Business Ave, New York, NY 10001', managedBy: sales1._id },
      { name: 'TechStart Inc', email: 'info@techstart.io', phone: '+1 (555) 0102', company: 'TechStart Inc', address: '456 Innovation Blvd, San Francisco, CA 94105', managedBy: sales1._id },
      { name: 'Global Services Ltd', email: 'hello@globalservices.com', phone: '+1 (555) 0103', company: 'Global Services Ltd', address: '789 Corporate Dr, Chicago, IL 60601', managedBy: sales2._id },
      { name: 'Digital Solutions', email: 'team@digitalsol.com', phone: '+1 (555) 0104', company: 'Digital Solutions', address: '321 Tech Park, Austin, TX 73301', managedBy: sales2._id },
      { name: 'Pinnacle Industries', email: 'sales@pinnacle.com', phone: '+1 (555) 0105', company: 'Pinnacle Industries', address: '654 Commerce St, Dallas, TX 75201', managedBy: sales1._id },
      { name: 'Vertex Analytics', email: 'partnerships@vertexanalytics.com', phone: '+1 (555) 0106', company: 'Vertex Analytics', address: '200 Market St, Seattle, WA 98101', managedBy: sales3._id },
      { name: 'NovaTech Systems', email: 'bd@novatech.io', phone: '+1 (555) 0107', company: 'NovaTech Systems', address: '150 Innovation Way, Boston, MA 02101', managedBy: sales3._id },
    ];

    const clients = await Client.insertMany(clientsData);

    // Create interactions for clients
    const interactionsData = clients.flatMap((client, idx) => [
      { type: 'call', note: 'Initial discovery call — discussed requirements and timeline', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), client: client._id },
      { type: 'email', note: 'Sent product information and pricing overview', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), client: client._id },
      ...(idx < 4 ? [{ type: 'meeting', note: 'In-person meeting at their office — positive response', date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), client: client._id }] : []),
    ]);
    await Interaction.insertMany(interactionsData);

    // Create leads
    const leadsData = [
      { name: 'John Smith', email: 'john@smithco.com', phone: '+1 (555) 1001', company: 'Smith & Co', status: 'new', value: 15000, source: 'Website', assignedTo: sales1._id, client: clients[0]._id },
      { name: 'Lisa Chen', email: 'lisa@chentech.com', phone: '+1 (555) 1002', company: 'Chen Technologies', status: 'contacted', value: 25000, source: 'Referral', assignedTo: sales1._id, client: clients[1]._id },
      { name: 'Robert Brown', email: 'robert@brownenterprises.com', phone: '+1 (555) 1003', company: 'Brown Enterprises', status: 'qualified', value: 50000, source: 'LinkedIn', assignedTo: sales1._id, client: clients[2]._id },
      { name: 'Amanda Garcia', email: 'amanda@garciaconsulting.com', phone: '+1 (555) 1004', company: 'Garcia Consulting', status: 'proposal_sent', value: 35000, source: 'Cold Call', assignedTo: sales2._id, client: clients[3]._id },
      { name: 'Michael Taylor', email: 'michael@taylorcorp.com', phone: '+1 (555) 1005', company: 'Taylor Corp', status: 'won', value: 75000, source: 'Referral', assignedTo: sales2._id, client: clients[4]._id },
      { name: 'Patricia Williams', email: 'patricia@williamsco.com', phone: '+1 (555) 1013', company: 'Williams & Co', status: 'won', value: 42000, source: 'Website', assignedTo: sales1._id, client: clients[0]._id },
      { name: 'Jessica White', email: 'jessica@whitesolutions.com', phone: '+1 (555) 1006', company: 'White Solutions', status: 'lost', value: 20000, source: 'Website', assignedTo: sales1._id },
      { name: 'David Kim', email: 'david@kimventures.com', phone: '+1 (555) 1007', company: 'Kim Ventures', status: 'new', value: 30000, source: 'Trade Show', assignedTo: sales2._id, client: clients[5]._id },
      { name: 'Rachel Torres', email: 'rachel@torreslegal.com', phone: '+1 (555) 1008', company: 'Torres Legal Group', status: 'contacted', value: 45000, source: 'LinkedIn', assignedTo: sales3._id, client: clients[1]._id },
      { name: 'Chris Anderson', email: 'chris@andersonllc.com', phone: '+1 (555) 1009', company: 'Anderson LLC', status: 'qualified', value: 42000, source: 'Website', assignedTo: sales2._id, client: clients[2]._id },
      { name: 'Sarah Thomas', email: 'sarah@thomaspartners.com', phone: '+1 (555) 1010', company: 'Thomas Partners', status: 'proposal_sent', value: 60000, source: 'Referral', assignedTo: sales1._id, client: clients[4]._id },
      { name: 'Nathan Brooks', email: 'nathan@brooksfintech.com', phone: '+1 (555) 1011', company: 'Brooks FinTech', status: 'new', value: 55000, source: 'Inbound', assignedTo: sales3._id, client: clients[6]._id },
      { name: 'Olivia Park', email: 'olivia@parkdesign.co', phone: '+1 (555) 1012', company: 'Park Design Co', status: 'contacted', value: 18000, source: 'Cold Call', assignedTo: sales3._id, client: clients[5]._id },
    ];

    const leads = await Lead.insertMany(leadsData);

    // Create tasks
    const tasksData = [
      { title: 'Follow up with John Smith', description: 'Send proposal email and schedule a call to discuss next steps', status: 'pending', priority: 'high', dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), assignedTo: sales1._id, lead: leads[0]._id },
      { title: 'Prepare demo for Lisa Chen', description: 'Set up product demo environment and prepare presentation', status: 'in_progress', priority: 'high', dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), assignedTo: sales1._id, lead: leads[1]._id },
      { title: 'Review Robert Brown requirements', description: 'Analyze technical requirements document and prepare response', status: 'pending', priority: 'medium', dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), assignedTo: sales1._id, lead: leads[2]._id },
      { title: 'Send contract to Amanda Garcia', description: 'Prepare and send final contract with terms', status: 'pending', priority: 'high', dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), assignedTo: sales2._id, lead: leads[3]._id },
      { title: 'Onboarding call with Michael Taylor', description: 'Schedule onboarding session for new client', status: 'completed', priority: 'medium', dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), assignedTo: sales2._id, lead: leads[4]._id },
      { title: 'Update CRM with latest interactions', description: 'Log all recent calls and emails for the week', status: 'pending', priority: 'low', dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), assignedTo: sales1._id },
      { title: 'Prepare quarterly sales report', description: 'Compile sales metrics and pipeline analysis for Q4', status: 'in_progress', priority: 'medium', dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), assignedTo: sales2._id },
      { title: 'Contact David Kim — trade show follow-up', description: 'Initial outreach after meeting at the trade show', status: 'pending', priority: 'medium', dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), assignedTo: sales2._id, lead: leads[7]._id },
      { title: 'Schedule demo for Nathan Brooks', description: 'Arrange product demo and technical walkthrough', status: 'pending', priority: 'high', dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), assignedTo: sales3._id, lead: leads[11]._id },
      { title: 'Follow up on Olivia Park proposal', description: 'Check in on proposal status and address questions', status: 'in_progress', priority: 'medium', dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), assignedTo: sales3._id, lead: leads[12]._id },
    ];

    const tasks = await Task.insertMany(tasksData);

    // Create activity log entries
    const activitiesData = [
      { type: 'lead_created', description: 'Lead "John Smith" was created', user: sales1._id, lead: leads[0]._id },
      { type: 'lead_created', description: 'Lead "Lisa Chen" was created', user: sales1._id, lead: leads[1]._id },
      { type: 'lead_status_changed', description: 'Lead "Lisa Chen" moved to Contacted', user: sales1._id, lead: leads[1]._id },
      { type: 'client_created', description: 'Client "Acme Corporation" was created', user: sales1._id, client: clients[0]._id },
      { type: 'client_created', description: 'Client "TechStart Inc" was created', user: sales1._id, client: clients[1]._id },
      { type: 'lead_status_changed', description: 'Lead "Michael Taylor" moved to Won — deal closed!', user: sales2._id, lead: leads[4]._id },
      { type: 'lead_status_changed', description: 'Lead "Patricia Williams" moved to Won — deal closed!', user: sales1._id, lead: leads[5]._id },
      { type: 'task_completed', description: 'Task "Onboarding call with Michael Taylor" was completed', user: sales2._id, task: tasks[4]._id },
      { type: 'note_added', description: 'Note added to lead "Amanda Garcia"', user: sales2._id, lead: leads[3]._id },
      { type: 'interaction_added', description: 'Call logged with client "Global Services Ltd"', user: sales2._id, client: clients[2]._id },
      { type: 'lead_created', description: 'Lead "Sarah Thomas" was created', user: sales1._id, lead: leads[9]._id },
      { type: 'lead_created', description: 'Lead "Nathan Brooks" was created', user: sales3._id, lead: leads[10]._id },
      { type: 'lead_status_changed', description: 'Lead "Robert Brown" moved to Qualified', user: sales1._id, lead: leads[2]._id },
      { type: 'task_created', description: 'Task "Prepare demo for Lisa Chen" was created', user: sales1._id, task: tasks[1]._id },
      { type: 'client_created', description: 'Client "NovaTech Systems" was created', user: sales3._id, client: clients[6]._id },
      { type: 'lead_created', description: 'Lead "Olivia Park" was created', user: sales3._id, lead: leads[11]._id },
    ];

    await Activity.insertMany(activitiesData);

    hasSeeded = true;
    console.log('✅ Database seeded successfully with demo data');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    seedingInProgress = false;
  }
}
