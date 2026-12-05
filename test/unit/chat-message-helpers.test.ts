import {normalizeRealmName} from "../../src/helpers/chat-message-helpers";

describe('Tests ChatMessageHelpers', () => {
    it('should bring realm name to lower case', () => {
        expect(normalizeRealmName('Азурегос')).to.equal('азурегос');
    });

    it('should cut whitespaces from realm name', () => {
        expect(normalizeRealmName('Пиратская Бухта')).to.equal('пиратскаябухта');
    });

    it('should remove special chars from realm name', () => {
        expect(normalizeRealmName("Azhol'nerub")).to.equal('azholnerub');
    });
});
import {getClassColor, getMsgAuthorName} from "../../src/helpers/chat-message-helpers";

describe('getClassColor', () => {
    it('returns the evoker color for the evoker server', () => {
        expect(getClassColor('966011436847476736')).toBe('#33937F');
    });

    it('returns a class color for a known server', () => {
        expect(getClassColor('217529109272592384')).toBe('#C41F3B'); // dk
    });

    it('falls back to grey for unknown servers', () => {
        expect(getClassColor('1')).toBe('#999999');
    });
});

describe('getMsgAuthorName', () => {
    it('prefers the guild display name', () => {
        expect(getMsgAuthorName({member: {displayName: 'Nick'}, author: {username: 'user'}})).toBe('Nick');
    });

    it('falls back to username when the member is gone', () => {
        expect(getMsgAuthorName({member: null, author: {username: 'user'}})).toBe('user');
    });
});
