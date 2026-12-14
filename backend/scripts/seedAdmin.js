import path from 'node:path';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_ADMIN_PASSWORD_LENGTH = 12;

/**
 * Prompts for a secret value on an interactive TTY without echoing characters.
 */
function promptHidden(question) {
  return new Promise((resolve) => {
    let muted = false;
    const mutableStdout = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) {
          process.stdout.write(chunk, encoding);
        }
        callback();
      },
    });

    const rl = readline.createInterface({
      input: process.stdin,
      output: mutableStdout,
      terminal: true,
    });

    rl.question(question, (answer) => {
      muted = false;
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });

    muted = true;
  });
}

/**
 * Validates and normalizes Admin bootstrap fields before any database connection occurs.
 */
export function validateAdminInput({ name, email, password } = {}) {
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    throw new Error('ADMIN_NAME must be between 2 and 100 characters.');
  }
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (rawPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters long.`
    );
  }

  return {
    name: normalizedName,
    email: normalizedEmail,
    password: rawPassword,
  };
}

/**
 * Resolves Admin inputs from environment variables and, if interactive TTY is available
 * and ADMIN_PASSWORD is unset, securely prompts without echoing characters.
 */
async function resolveAdminInput(envSource = process.env) {
  let password = envSource.ADMIN_PASSWORD;
  if (!password && process.stdin.isTTY && process.stdout.isTTY) {
    password = await promptHidden('Enter initial Admin password (min 12 chars): ');
  }

  return validateAdminInput({
    name: envSource.ADMIN_NAME,
    email: envSource.ADMIN_EMAIL,
    password,
  });
}

/**
 * Executes one-time Admin creation with pre-flight validation, duplicate checks,
 * and guaranteed Mongoose disconnection.
 */
export async function runSeedAdmin({
  envSource = process.env,
  connect = connectDB,
  disconnect = () => mongoose.disconnect(),
  userModel = User,
  logger = console,
} = {}) {
  let validated;
  try {
    validated = await resolveAdminInput(envSource);
  } catch (error) {
    logger.error(`[seed:admin] Input validation failed: ${error.message}`);
    return 1;
  }

  let connected = false;
  try {
    await connect();
    connected = true;

    const existingAdmin = await userModel.exists({ role: 'Admin' });
    if (existingAdmin) {
      logger.error('[seed:admin] Refused: an Admin account already exists.');
      return 1;
    }

    const existingEmail = await userModel.exists({ email: validated.email });
    if (existingEmail) {
      logger.error('[seed:admin] Refused: an account with ADMIN_EMAIL already exists.');
      return 1;
    }

    const createdAdmin = await userModel.create({
      name: validated.name,
      email: validated.email,
      password: validated.password,
      role: 'Admin',
      status: 'Active',
      department: 'Administration',
    });

    logger.log(
      `[seed:admin] Created initial Admin account (id: ${createdAdmin._id}, role: ${createdAdmin.role}, status: ${createdAdmin.status}).`
    );
    return 0;
  } catch (error) {
    logger.error(`[seed:admin] Failed: ${error?.message || 'Unexpected error.'}`);
    return 1;
  } finally {
    if (connected) {
      try {
        await disconnect();
      } catch (disconnectError) {
        logger.error(
          `[seed:admin] Warning while closing database connection: ${disconnectError?.message || 'Unknown error.'}`
        );
      }
    }
  }
}

const currentFilePath = fileURLToPath(import.meta.url);
const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';

if (invokedPath === currentFilePath) {
  runSeedAdmin()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(`[seed:admin] Fatal error: ${error?.message || 'Unexpected failure.'}`);
      process.exitCode = 1;
    });
}
