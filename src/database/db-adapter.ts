export type SqlValue = string | number | bigint | boolean | Date | null;

/** Numbered placeholders: `WHERE id = ?1` is bound with `{1: id}`. */
export type SqlParams = Readonly<Record<number | string, SqlValue>>;

export interface DbAdapter {
    /** First column of the first row. Rejects with DatabaseErrorCode.NoResult when there is no row. */
    value<T = unknown>(sql: string, params?: SqlParams): Promise<T>;

    /** First row or undefined. */
    one<T = Record<string, unknown>>(sql: string, params?: SqlParams): Promise<T | undefined>;

    all<T = Record<string, unknown>>(sql: string, params?: SqlParams): Promise<T[]>;

    run(sql: string, params?: SqlParams): Promise<void>;

    close(): Promise<void>;
}
