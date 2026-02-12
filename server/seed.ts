import { PrismaClient } from './prisma/generated/prisma/client.js';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, 'prisma', 'dev.db').replace(/\\/g, '/');
console.log('DB path:', dbPath);

const client = createClient({ url: `file:${dbPath}` });
const adapter = new PrismaLibSql(client);
const prisma = new PrismaClient({ adapter });

async function main() {
  const hash = await bcrypt.hash('password123', 12);

  const user = await prisma.user.create({
    data: {
      username: 'testuser',
      email: 'test@test.com',
      passwordHash: hash,
      status: 'OFFLINE',
    },
  });
  console.log('Created user:', user.username, user.email);

  const server = await prisma.server.create({
    data: {
      name: 'Test Server',
      ownerId: user.id,
      channels: {
        create: [
          { name: 'general', type: 'TEXT' },
          { name: 'random', type: 'TEXT' },
          { name: 'General', type: 'VOICE' },
        ],
      },
      members: {
        create: { userId: user.id, role: 'OWNER' },
      },
    },
  });
  console.log('Created server:', server.name, '(invite code:', server.inviteCode + ')');

  console.log('\n--- Test Credentials ---');
  console.log('Email:    test@test.com');
  console.log('Password: password123');
}

main()
  .catch(console.error)
  .finally(() => process.exit(0));
