import {ParticipantRepository} from "../repositories/participant-repository";
import {Client} from 'discord.js';
import {DbAdapter} from "../database/db-adapter";

export default class AbstractCommand {
    public participantRepository: ParticipantRepository;
    public discordClient: Client;
    public db: DbAdapter;
}