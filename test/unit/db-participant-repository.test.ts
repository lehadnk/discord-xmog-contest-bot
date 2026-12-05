import {createTestDb} from '../helpers/db';
import {Participant} from '../../src/models/participant';
import {DbParticipantRepository} from '../../src/repositories/db-participant-repository';

const {adapter} = await createTestDb();
const repository = new DbParticipantRepository(adapter);

describe('Test Participant Repository', () => {
    it('inserts participant to db', async () => {
        const result = await repository.addParticipant(
            new Participant(null, 'Name', 'Realm', 'realm', '937535923984239949', 'http://google.com/123.jpg'),
        );

        expect(result).toBeUndefined();
    });

    it('gets existing participant from db', async () => {
        const result = await repository.getParticipant('Name', 'Realm');
        expect(result).toMatchObject({
            name: 'Name',
            realm: 'Realm',
            discordUserId: '937535923984239949',
            imageUrl: 'http://google.com/123.jpg',
        });
    });

    it('attempts to get non-existing participant from db', async () => {
        const result = await repository.getParticipant('AnotherName', 'Realm');
        expect(result).toBe(null);
    });

    it('attempts to get participant using realm written in wrong case', async () => {
        const result = await repository.getParticipant('Name', 'realm');
        expect(result).toMatchObject({
            name: 'Name',
            realm: 'Realm',
            discordUserId: '937535923984239949',
            imageUrl: 'http://google.com/123.jpg',
        });
    });
});
