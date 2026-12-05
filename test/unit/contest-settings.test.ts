import {ContestSettings} from '../../src/dto/contest-settings';

describe('ContestSettings', () => {
    it('accepts a valid timeline', () => {
        const s = new ContestSettings(1, 3, 2);
        expect(s.contestStartsAt).toBe(1);
        expect(s.votingStartsAt).toBe(2);
        expect(s.contestEndsAt).toBe(3);
    });

    it('rejects start after end', () => {
        expect(() => new ContestSettings(5, 3, 4)).toThrow();
    });

    it('rejects voting start after contest end', () => {
        expect(() => new ContestSettings(1, 3, 4)).toThrow();
    });

    it('parses the 2026 dates from .env with explicit MSK offset', () => {
        const start = Date.parse('2026-12-06T21:00:00+03:00');
        const voting = Date.parse('2026-12-20T21:00:00+03:00');
        const end = Date.parse('2026-12-27T23:59:59+03:00');
        expect(() => new ContestSettings(start, end, voting)).not.toThrow();
        expect(new Date(start).toISOString()).toBe('2026-12-06T18:00:00.000Z');
    });
});
