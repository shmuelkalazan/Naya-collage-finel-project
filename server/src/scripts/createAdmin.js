// Creates the first admin (or turns an existing user into an admin).
// Also updates users saved before roles/approval existed.
//
// Usage (from the project root):
//   npm run create-admin --prefix server -- --name "Admin" --email admin@naya.com --password secret123
import { parseArgs } from 'node:util';
import User from '../models/User.js';
import { connectDB, disconnectDB } from '../config/db.js';

const { values } = parseArgs({
  options: {
    name: { type: 'string', default: 'Admin' },
    email: { type: 'string' },
    password: { type: 'string' },
  },
});

async function migrateOldUsers() {
  // Old role "user" is now "student"
  const roles = await User.updateMany({ role: 'user' }, { $set: { role: 'student' } });
  // Users who registered before approval existed stay able to log in
  const statuses = await User.updateMany(
    { status: { $exists: false } },
    { $set: { status: 'active' } }
  );
  if (roles.modifiedCount || statuses.modifiedCount) {
    console.log(
      `Updated old users: ${roles.modifiedCount} role(s), ${statuses.modifiedCount} status(es)`
    );
  }
}

async function main() {
  if (!values.email) {
    throw new Error('--email is required');
  }

  await connectDB();
  try {
    await migrateOldUsers();

    const email = values.email.toLowerCase().trim();
    const existing = await User.findOne({ email });

    if (existing) {
      existing.role = 'admin';
      existing.status = 'active';
      if (values.password) existing.password = values.password;
      await existing.save();
      console.log(`${email} is now an admin`);
    } else {
      if (!values.password) throw new Error('--password is required for a new admin');
      await User.create({
        name: values.name,
        email,
        password: values.password,
        role: 'admin',
        status: 'active',
      });
      console.log(`Admin created: ${email}`);
    }
  } finally {
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
