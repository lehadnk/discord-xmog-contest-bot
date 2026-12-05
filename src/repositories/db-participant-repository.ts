import {Participant} from "../models/participant";
import {ParticipantRepository} from "./participant-repository";
import {DatabaseError, DatabaseErrorCode} from "../exceptions/database-error";
import {DbAdapter} from "../database/db-adapter";
import {normalizeRealmName} from "../helpers/chat-message-helpers";

export class DbParticipantRepository implements ParticipantRepository {
    private db: DbAdapter;

    constructor(db: DbAdapter) {
        this.db = db;
    }

    addParticipant(participant: Participant): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.db.run("INSERT INTO participants(name, realm, realmNormalized, imageUrl, discordUserId) VALUES (?1, ?2, ?3, ?4, ?5);", {
                1: participant.name,
                2: participant.realm,
                3: participant.realmNormalized,
                4: participant.imageUrl,
                5: participant.discordUserId,
            }).then(() => {
                resolve();
            }).catch(reason => reject(reason));
        });
    }

    getParticipant(characterName: string, realmName: string): Promise<Participant> {
        return new Promise<Participant>(resolve => {
            this.db.one("SELECT * FROM participants WHERE name = ?1 AND realmNormalized = ?2", {
                1: characterName,
                2: normalizeRealmName(realmName)
            }).then(row => {
                if (row === undefined) {
                    return resolve(null);
                }

                resolve(new Participant(row.id, row.name, row.realm, row.realmNormalized, row.discordUserId, row.imageUrl));
            });
        });
    }

    getAllParticipants(): Promise<Participant[]> {
        return new Promise<Participant[]>(resolve => {
            this.db.all("SELECT * FROM participants").then(data => {
                let result = [];

                data.forEach(row => {
                    result.push(new Participant(row.id, row.name, row.realm, row.realmNormalized, row.discordUserId, row.imageUrl));
                });

                resolve(data);
            });
        });
    }
}