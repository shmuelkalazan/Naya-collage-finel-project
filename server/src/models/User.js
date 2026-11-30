import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;
// Keep in sync with src/utils/validation.js (the client checks it too)
export const MIN_PASSWORD_LENGTH = 8;
// bcrypt only uses the first 72 bytes of a password and silently ignores the rest,
// so a longer one would also accept any password with the same first 72 bytes.
// Bytes, not characters: a Hebrew letter is 2 bytes, so that is 36 Hebrew letters.
export const MAX_PASSWORD_BYTES = 72;

export const ROLES = ['student', 'lecturer', 'admin'];
// Users an admin is allowed to manage (admins are created with the createAdmin script)
export const MANAGED_ROLES = ['student', 'lecturer'];
// pending  = registered, waiting for an admin to approve
// active   = can log in
// inactive = deactivated by an admin (e.g. left the college). Can't log in, but their
//            classes, grades and attendance are kept, so reactivating restores everything.
export const STATUSES = ['pending', 'active', 'inactive'];

// Why a user who isn't active can't log in
export const BLOCKED_STATUS_MESSAGES = {
  pending: 'Your account is waiting for admin approval',
  inactive: 'This account has been deactivated. Please contact the college.',
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name must be at most 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index in MongoDB
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [
        MIN_PASSWORD_LENGTH,
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      ],
      // Checked on the plain password: validation runs before the pre('save') hook hashes it
      validate: {
        validator: (value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES,
        message: 'Password is too long (at most 72 characters)',
      },
      select: false, // never returned by queries unless you ask: .select('+password')
    },
    role: {
      type: String,
      enum: { values: ROLES, message: 'Invalid role' },
      default: 'student',
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status' },
      default: 'pending', // safe default: nobody gets in without approval
    },
    // When the password was last changed. Login tokens issued before this time stop
    // working (see middleware/auth.js), so a password change logs out every other device.
    passwordChangedAt: { type: Date, default: null },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
  }
);

// Hash the password before saving, but only when it was set or changed.
// Changing it (by the user or by an admin) also ends the user's other sessions.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

// Was this login token issued before the last password change?
// Token times are in whole seconds, so compare whole seconds: a token issued in the
// same second as the change (the one we send right after it) still counts as new.
userSchema.methods.tokenIssuedBeforePasswordChange = function (issuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  return issuedAtSeconds < Math.floor(this.passwordChangedAt.getTime() / 1000);
};

// Check a plain-text password against the stored hash (e.g. on login).
// The user must be loaded with .select('+password') for this to work.
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Strip sensitive/internal fields whenever a user is sent as JSON.
userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

export default User;
