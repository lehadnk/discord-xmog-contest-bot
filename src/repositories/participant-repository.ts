import type {Participant} from '../models/participant';

export interface ParticipantRepository {
    addParticipant(participant: Participant): Promise<void>;
    getParticipant(characterName: string, realmName: string): Promise<Participant | null>;
    getAllParticipants(): Promise<Participant[]>;
}
