import {Database} from "sqlite3";
import {SqliteDbAdapter} from "../../src/SqliteDbAdapter";
import {initSchema} from "../../src/Schema";

/** Fresh in-memory SQLite with the production schema. Every call = isolated DB. */
export async function createTestDb(withSchema: boolean = true) {
    const db = new Database(':memory:');
    const adapter = new SqliteDbAdapter(db);
    if (withSchema) {
        await initSchema(adapter);
    }
    return {db, adapter};
}
