import {Participant} from '../models/participant';
import type {ParticipantRepository} from './participant-repository';
import type {DbAdapter} from '../database/db-adapter';
import {normalizeRealmName} from '../helpers/chat-message-helpers';

interface ParticipantRow {
    id: number;
    name: string;
    realm: string;
    realmNormalized: string;
    discordUserId: string;
    imageUrl: string;
}

function toParticipant(row: ParticipantRow): Participant {
    return new Participant(row.id, row.name, row.realm, row.realmNormalized, row.discordUserId, row.imageUrl);
}

export class DbParticipantRepository implements ParticipantRepository {
    constructor(private readonly db: DbAdapter) {}

    addParticipant(participant: Participant): Promise<void> {
        return this.db.run(
            'INSERT INTO participants(name, realm, realmNormalized, imageUrl, discordUserId) VALUES (?1, ?2, ?3, ?4, ?5)',
            {
                1: participant.name,
                2: participant.realm,
                3: participant.realmNormalized,
                4: participant.imageUrl,
                5: participant.discordUserId,
            },
        );
    }

    async getParticipant(characterName: string, realmName: string): Promise<Participant | null> {
        const row = await this.db.one<ParticipantRow>(
            'SELECT * FROM participants WHERE name = ?1 AND realmNormalized = ?2',
            {1: characterName, 2: normalizeRealmName(realmName)},
        );
        return row ? toParticipant(row) : null;
    }

    async getAllParticipants(): Promise<Participant[]> {
        const rows = await this.db.all<ParticipantRow>('SELECT * FROM participants');
        return rows.map(toParticipant);
    }
}
