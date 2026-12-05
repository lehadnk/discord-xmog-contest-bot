export type ValidatorResult<T> =
    | {readonly isValid: true; readonly errorMessage: null; readonly fields: T}
    | {readonly isValid: false; readonly errorMessage: string; readonly fields: null};

export function valid<T>(fields: T): ValidatorResult<T> {
    return {isValid: true, errorMessage: null, fields};
}

export function invalid<T = never>(errorMessage: string): ValidatorResult<T> {
    return {isValid: false, errorMessage, fields: null};
}
