import { createAuth } from '../auth.js';
import { loadEnv } from '../config.js';
import { createDatabase, runMigrations } from './index.js';
import { todos } from './schema.js';

/**
 * Creates a demo account with a few todos. Safe to re-run: it exits early if
 * the account already exists.
 */
const env = loadEnv();
const { db, close } = createDatabase(env.DATABASE_URL);

const DEMO_EMAIL = 'admin@example.com';
const DEMO_PASSWORD = 'password';

try {
  runMigrations(db);

  const existing = await db.query.user.findFirst({
    where: (fields, { eq }) => eq(fields.email, DEMO_EMAIL),
  });

  if (existing) {
    console.log(`Seed skipped: ${DEMO_EMAIL} already exists.`);
  } else {
    const auth = createAuth(db, env);

    // Going through better-auth means the password is hashed the same way a
    // real sign-up would hash it.
    await auth.api.signUpEmail({
      body: {
        name: 'Demo User',
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      },
    });

    const created = await db.query.user.findFirst({
      where: (fields, { eq }) => eq(fields.email, DEMO_EMAIL),
    });

    if (!created) {
      throw new Error('Demo user was not created');
    }

    await db.insert(todos).values(
      ['Read the README', 'Open /docs', 'Run npm test'].map((title) => ({
        title,
        userId: created.id,
        createdAt: new Date(),
      })),
    );

    console.log(`Seeded ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  }
} finally {
  close();
}
