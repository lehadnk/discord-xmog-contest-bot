import {SqliteDbAdapter} from '../../src/database/sqlite-db-adapter';
import {initSchema} from '../../src/database/schema';

/** Fresh in-memory SQLite with the production schema. Every call = isolated DB. */
export async function createTestDb(withSchema = true) {
    const adapter = await SqliteDbAdapter.open(':memory:');
    if (withSchema) {
        await initSchema(adapter);
    }
    return {adapter};
}
