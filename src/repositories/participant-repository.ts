import {Participant} from "../models/participant";

export interface ParticipantRepository {
    addParticipant(participant: Participant): Promise<void>;
    getParticipant(characterName: string, realmName: string): Promise<Participant>;
    getAllParticipants(): Promise<Participant[]>;
}