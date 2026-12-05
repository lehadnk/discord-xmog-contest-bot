import {createTestDb} from '../helpers/db';

const {adapter} = await createTestDb(false);

describe('Test SqliteDbAdapter', () => {
    it('creates a table', async () => {
        const result = await adapter.run('CREATE TABLE test(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT)');
        expect(result).toBeUndefined();
    });

    it('writes to a table with no placeholders', async () => {
        const result = await adapter.run('INSERT INTO test(title) VALUES ("Title")');
        expect(result).toBeUndefined();
    });

    it('writes to a table with a placeholder', async () => {
        const result = await adapter.run('INSERT INTO test(title) VALUES (?1)', {
            1: 'Another title',
        });
        expect(result).toBeUndefined();
    });

    it('gets on row from a table', async () => {
        const result = await adapter.one('SELECT * FROM test ORDER BY title');
        expect(result).toEqual({
            id: 2,
            title: 'Another title',
        });
    });

    it('gets all rows from a table', async () => {
        const result = await adapter.all('SELECT * FROM test ORDER BY title');
        expect(result).toHaveLength(2);
        expect(result).toEqual(
            expect.arrayContaining([
                {
                    id: 2,
                    title: 'Another title',
                },
                {
                    id: 1,
                    title: 'Title',
                },
            ]),
        );
    });

    it('returns empty result', async () => {
        const result = await adapter.one('SELECT * FROM test WHERE title = 1');
        expect(result).toBeUndefined();
    });

    it('returns empty resultset', async () => {
        const result = await adapter.all('SELECT * FROM test WHERE title = 1');
        expect(result.length).toBe(0);
    });

    it('returns a value', async () => {
        const result = await adapter.value('SELECT title FROM test WHERE id = 1');
        expect(result).toBe('Title');
    });
});
