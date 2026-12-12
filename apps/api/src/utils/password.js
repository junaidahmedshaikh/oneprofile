import bcrypt from "bcryptjs";

export function hashPassword(password) {
  return bcrypt.hash(password, 10); // older cost-8 hashes still verify
}

export function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}
