/* eslint-disable no-console -- the single place that talks to the console */
export interface Logger {
    debug(message: string, ...details: unknown[]): void;
    info(message: string, ...details: unknown[]): void;
    warn(message: string, ...details: unknown[]): void;
    error(message: string, ...details: unknown[]): void;
}

function write(level: 'debug' | 'info' | 'warn' | 'error', message: string, details: unknown[]): void {
    console[level](`${new Date().toISOString()} ${level.toUpperCase()} ${message}`, ...details);
}

export const logger: Logger = {
    debug: (message, ...details) => {
        write('debug', message, details);
    },
    info: (message, ...details) => {
        write('info', message, details);
    },
    warn: (message, ...details) => {
        write('warn', message, details);
    },
    error: (message, ...details) => {
        write('error', message, details);
    },
};
