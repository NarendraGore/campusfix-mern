import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import Comment from '../models/Comment.js';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import {
  TICKET_STATUS,
} from '../utils/constants.js';

const DEMO_PASSWORD_RESIDENT = 'Resident@1234';
const DEMO_PASSWORD_ADMIN = 'Admin@1234';

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function seed() {
  if (env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    console.error(
      'Refusing to seed in production. Set ALLOW_PRODUCTION_SEED=true only for the demo database.'
    );
    process.exit(1);
  }

  await connectDB(env.MONGO_URI);

  console.warn('Seeding will delete existing users, tickets, and comments in the target database.');
  await Promise.all([Comment.deleteMany({}), Ticket.deleteMany({}), User.deleteMany({})]);

  const rounds = env.NODE_ENV === 'test' ? 4 : 10;
  const [adminHash, residentHash] = await Promise.all([
    bcrypt.hash(DEMO_PASSWORD_ADMIN, rounds),
    bcrypt.hash(DEMO_PASSWORD_RESIDENT, rounds),
  ]);

  const [admin, rohan, sneha] = await User.create([
    { name: 'Campus Admin', email: 'admin@campusfix.dev', passwordHash: adminHash, role: 'admin' },
    {
      name: 'Rohan Mehta',
      email: 'resident@campusfix.dev',
      passwordHash: residentHash,
      role: 'resident',
    },
    {
      name: 'Sneha Patil',
      email: 'resident2@campusfix.dev',
      passwordHash: residentHash,
      role: 'resident',
    },
  ]);

  const tickets = await Ticket.create([
    {
      title: 'Ceiling fan sparks in room 204',
      description:
        'The ceiling fan starts sparking and making a loud noise whenever the regulator is turned above speed 2. It is unsafe to use at night.',
      category: 'Electrical',
      priority: 'High',
      hostelBlock: 'A Block',
      roomNumber: '204',
      status: TICKET_STATUS.OPEN,
      createdBy: rohan._id,
    },
    {
      title: 'Hostel Wi-Fi keeps disconnecting',
      description:
        'The Wi-Fi on the third floor disconnects every 10 to 15 minutes. Reconnecting manually works only for a short time.',
      category: 'Internet',
      priority: 'Medium',
      hostelBlock: 'B Block',
      roomNumber: '312',
      status: TICKET_STATUS.OPEN,
      createdBy: sneha._id,
    },
    {
      title: 'Corridor tube light flickering',
      description:
        'The tube light outside room 101 flickers continuously at night. It has been like this for three days.',
      category: 'Electrical',
      priority: 'Low',
      hostelBlock: 'A Block',
      roomNumber: '101',
      status: TICKET_STATUS.OPEN,
      createdBy: rohan._id,
    },
    {
      title: 'Water leaking from bathroom tap',
      description:
        'The wash basin tap in the attached bathroom does not close fully and water keeps dripping throughout the day.',
      category: 'Plumbing',
      priority: 'High',
      hostelBlock: 'C Block',
      roomNumber: '108',
      status: TICKET_STATUS.OPEN,
      createdBy: sneha._id,
    },
    {
      title: 'Blocked drain in common washroom',
      description:
        'The floor drain in the second floor common washroom is blocked. Water is collecting near the showers.',
      category: 'Plumbing',
      priority: 'High',
      hostelBlock: 'B Block',
      roomNumber: '210',
      status: TICKET_STATUS.IN_PROGRESS,
      assignedTo: 'Ramesh - Plumber',
      createdBy: rohan._id,
    },
    {
      title: 'Broken study table drawer',
      description:
        'The bottom drawer of the study table is broken and cannot be closed. The runner seems to have come loose.',
      category: 'Carpentry',
      priority: 'Medium',
      hostelBlock: 'A Block',
      roomNumber: '204',
      status: TICKET_STATUS.IN_PROGRESS,
      assignedTo: 'Suresh - Carpenter',
      createdBy: rohan._id,
    },
    {
      title: 'LAN port not working',
      description:
        'The wall LAN port in room 305 does not provide any internet connection even with a known working cable.',
      category: 'Internet',
      priority: 'Medium',
      hostelBlock: 'C Block',
      roomNumber: '305',
      status: TICKET_STATUS.IN_PROGRESS,
      assignedTo: 'Anita - Network Support',
      createdBy: sneha._id,
    },
    {
      title: 'Tube light not turning on',
      description:
        'The main tube light in the room does not turn on. The starter and tube were both checked by us.',
      category: 'Electrical',
      priority: 'Medium',
      hostelBlock: 'B Block',
      roomNumber: '118',
      status: TICKET_STATUS.RESOLVED,
      assignedTo: 'Ramesh - Electrician',
      resolvedAt: daysAgo(2),
      createdBy: rohan._id,
    },
    {
      title: 'Dustbin not cleared for two days',
      description:
        'The corridor dustbin near room 201 has not been emptied for two days and is attracting flies.',
      category: 'Cleaning',
      priority: 'Low',
      hostelBlock: 'C Block',
      roomNumber: '201',
      status: TICKET_STATUS.RESOLVED,
      assignedTo: 'Lakshmi - Housekeeping',
      resolvedAt: daysAgo(1),
      createdBy: sneha._id,
    },
    {
      title: 'Power socket burnt in room 112',
      description:
        'The power socket next to the study table sparked and burnt when a laptop charger was plugged in.',
      category: 'Electrical',
      priority: 'High',
      hostelBlock: 'A Block',
      roomNumber: '112',
      status: TICKET_STATUS.CLOSED,
      assignedTo: 'Ramesh - Electrician',
      resolvedAt: daysAgo(5),
      createdBy: rohan._id,
    },
    {
      title: 'Low water pressure in shower',
      description:
        'The shower in the bathroom has very low water pressure in the morning. The tap next to it works normally.',
      category: 'Plumbing',
      priority: 'Medium',
      hostelBlock: 'B Block',
      roomNumber: '312',
      status: TICKET_STATUS.CLOSED,
      assignedTo: 'Ramesh - Plumber',
      resolvedAt: daysAgo(4),
      createdBy: sneha._id,
    },
    {
      title: 'Broken window latch',
      description:
        'The latch on the left window is broken, so the window does not stay closed properly at night.',
      category: 'Other',
      priority: 'Low',
      hostelBlock: 'C Block',
      roomNumber: '108',
      status: TICKET_STATUS.CLOSED,
      assignedTo: 'Suresh - Carpenter',
      resolvedAt: daysAgo(3),
      createdBy: rohan._id,
    },
  ]);

  const [fanSparks, wifiIssue, drain, drawer, lan, tubeLight, dustbin, socket] = tickets;

  await Comment.create([
    {
      ticket: fanSparks._id,
      author: rohan._id,
      message: 'The regulator also gets warm after a few minutes.',
    },
    {
      ticket: fanSparks._id,
      author: admin._id,
      message: 'Noted. Please do not use the fan until the electrician inspects it.',
    },
    {
      ticket: wifiIssue._id,
      author: sneha._id,
      message: 'It happens mostly in the evening after 8 PM.',
    },
    {
      ticket: wifiIssue._id,
      author: admin._id,
      message: 'We are checking the third floor access point.',
    },
    {
      ticket: drain._id,
      author: admin._id,
      message: 'Plumber Ramesh has been assigned and will visit today.',
    },
    {
      ticket: drain._id,
      author: rohan._id,
      message: 'Thank you. The water has not spread to the corridor yet.',
    },
    {
      ticket: drawer._id,
      author: rohan._id,
      message: 'The carpenter said a new runner is needed.',
    },
    {
      ticket: lan._id,
      author: admin._id,
      message: 'Network team will check the switch port tomorrow morning.',
    },
    {
      ticket: tubeLight._id,
      author: admin._id,
      message: 'Replaced the starter and tube light. Please confirm if it works.',
    },
    {
      ticket: tubeLight._id,
      author: rohan._id,
      message: 'It is working now. Thanks for the quick fix.',
    },
    {
      ticket: dustbin._id,
      author: admin._id,
      message: 'Housekeeping has cleared the dustbin and will add it to the morning round.',
    },
    {
      ticket: socket._id,
      author: rohan._id,
      message: 'The socket was replaced and is working fine now.',
    },
    {
      ticket: socket._id,
      author: admin._id,
      message: 'Closing this ticket. Please report again if the issue returns.',
    },
  ]);

  console.log(`Seeded ${await User.countDocuments()} users, ${await Ticket.countDocuments()} tickets, ${await Comment.countDocuments()} comments.`);
  console.log('Demo accounts:');
  console.log('  Admin:    admin@campusfix.dev / Admin@1234');
  console.log('  Resident: resident@campusfix.dev / Resident@1234');
  console.log('  Resident: resident2@campusfix.dev / Resident@1234');

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
