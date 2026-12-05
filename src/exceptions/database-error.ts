export enum DatabaseErrorCode {
    ConstraintViolation = 'CONSTRAINT_VIOLATION',
    NoResult = 'NO_RESULT',
    Other = 'OTHER',
}

export class DatabaseError extends Error {
    constructor(
        readonly code: DatabaseErrorCode,
        message: string,
        options?: ErrorOptions,
    ) {
        super(message, options);
        this.name = 'DatabaseError';
    }
}

export function isDatabaseError(error: unknown, code?: DatabaseErrorCode): error is DatabaseError {
    return error instanceof DatabaseError && (code === undefined || error.code === code);
}
