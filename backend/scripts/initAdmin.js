const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
require('../config/env');

const run = async () => {
  const name = (process.env.ADMIN_NAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const mobile = (process.env.ADMIN_MOBILE || '9876543210').trim();

  if (!name || !email || !password) {
    console.error(
      'ERROR: Please set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env before running init-admin.'
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error('ERROR: ADMIN_PASSWORD must be at least 10 characters long.');
    process.exit(1);
  }

  await connectDB();

  const passwordHash = await bcrypt.hash(password, 12);
  let admin = await User.findOne({ email });
  if (admin) {
    admin.fullName = name;
    admin.passwordHash = passwordHash;
    admin.role = 'admin';
    admin.accountStatus = 'active';
    admin.verificationStatus = 'Approved';
    admin.emailVerified = true;
    await admin.save();
    console.log(`Updated existing admin account: ${email}`);
  } else {
    admin = await User.create({
      fullName: name,
      email,
      mobile,
      passwordHash,
      role: 'admin',
      accountStatus: 'active',
      verificationStatus: 'Approved',
      emailVerified: true,
    });
    console.log(`Created new admin account: ${email}`);
  }

  process.exit(0);
};

run().catch((err) => {
  console.error('Admin initialization failed:', err.message);
  process.exit(1);
});
