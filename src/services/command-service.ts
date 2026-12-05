import * as commands from "../commands";
import {ParticipantRepository} from "../repositories/participant-repository";
import {Client} from "discord.js";
import {Command} from "../commands";
import {DbAdapter} from "../database/db-adapter";
import * as process from "process";

export class CommandService {

    private commands: Map<string, Command>;

    constructor(participantRepository: ParticipantRepository, discordClient: Client, db: DbAdapter) {
        this.commands = new Map<string, Command>();
        for (let commandsKey in commands) {
            let object = new commands[commandsKey];
            object.participantRepository = participantRepository;
            object.discordClient = discordClient;
            object.db = db;
            this.commands.set(object.name, object);
        }
    }

    public run(command: string, args: string[]) {
        let handler = this.commands.get(command);
        if (!handler) {
            console.error("No such command: " + command);
            return;
        }

        handler.run(args).then(() => {
            process.exit(0)
        })
    }
}
