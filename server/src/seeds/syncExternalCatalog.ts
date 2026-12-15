import { connectDB, disconnectDB } from '../db/index.js';
import { syncExternalCatalog } from '../services/catalogSyncService.js';

async function run() {
  await connectDB();
  const summary = await syncExternalCatalog({ limit: 5000, includeCodeforces: true });
  console.log('External catalog sync complete:', summary);
  await disconnectDB();
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('External catalog sync failed:', err);
    process.exit(1);
  });
