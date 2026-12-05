import {ParticipantRepository} from "../repositories/participant-repository";
import {Client} from "discord.js";

export default interface Command {
    name: string;
    participantRepository: ParticipantRepository;
    discordClient: Client;

    run(args: string[]);
}