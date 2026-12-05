import sqlite3 from 'sqlite3';
import type {DbAdapter, SqlParams} from './db-adapter';
import {DatabaseError, DatabaseErrorCode} from '../exceptions/database-error';

const BUSY_TIMEOUT_MS = 5000;

function toDatabaseError(error: Error): DatabaseError {
    const code = error.message.includes('SQLITE_CONSTRAINT')
        ? DatabaseErrorCode.ConstraintViolation
        : DatabaseErrorCode.Other;
    return new DatabaseError(code, error.message, {cause: error});
}

export class SqliteDbAdapter implements DbAdapter {
    constructor(private readonly db: sqlite3.Database) {}

    /**
     * Opens (and creates) the database file. The bot and the API share one file, so wait for locks instead of
     * failing instantly, and make SQLite enforce the foreign keys declared in the schema.
     */
    static async open(filename: string): Promise<SqliteDbAdapter> {
        const db = await new Promise<sqlite3.Database>((resolve, reject) => {
            const connection = new sqlite3.Database(filename, (error) => {
                if (error) {
                    reject(toDatabaseError(error));
                } else {
                    resolve(connection);
                }
            });
        });
        const adapter = new SqliteDbAdapter(db);
        await adapter.run('PRAGMA foreign_keys = ON');
        await adapter.run(`PRAGMA busy_timeout = ${String(BUSY_TIMEOUT_MS)}`);
        return adapter;
    }

    async value<T = unknown>(sql: string, params?: SqlParams): Promise<T> {
        const row = await this.one<Record<string, T>>(sql, params);
        const keys = row ? Object.keys(row) : [];
        const first = keys[0];
        if (!row || first === undefined) {
            throw new DatabaseError(DatabaseErrorCode.NoResult, 'Query returned no result');
        }
        return row[first] as T;
    }

    one<T = Record<string, unknown>>(sql: string, params?: SqlParams): Promise<T | undefined> {
        return new Promise((resolve, reject) => {
            this.db.get(sql, params, (error: Error | null, row: T | undefined) => {
                if (error) {
                    reject(toDatabaseError(error));
                } else {
                    resolve(row);
                }
            });
        });
    }

    all<T = Record<string, unknown>>(sql: string, params?: SqlParams): Promise<T[]> {
        return new Promise((resolve, reject) => {
            this.db.all(sql, params, (error: Error | null, rows: T[]) => {
                if (error) {
                    reject(toDatabaseError(error));
                } else {
                    resolve(rows);
                }
            });
        });
    }

    run(sql: string, params?: SqlParams): Promise<void> {
        return new Promise((resolve, reject) => {
            this.db.run(sql, params, (error: Error | null) => {
                if (error) {
                    reject(toDatabaseError(error));
                } else {
                    resolve();
                }
            });
        });
    }

    close(): Promise<void> {
        return new Promise((resolve, reject) => {
            this.db.close((error) => {
                if (error) {
                    reject(toDatabaseError(error));
                } else {
                    resolve();
                }
            });
        });
    }
}
