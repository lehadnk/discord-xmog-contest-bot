import {default as Command} from "./command";
import AbstractCommand from "./abstract-command";
import {Participant} from "../models/participant";
import {Guild, TextChannel, Message, Collection} from 'discord.js';
import {getClassColor, getMsgAuthorName, normalizeRealmName} from "../helpers/chat-message-helpers";

export default class FixRealmNormalizedField extends AbstractCommand implements Command {
    name: string = 'fix-realm-normalized';

    private participants: Participant[];

    async run(args: string[]) {
        this.participants = await this.participantRepository.getAllParticipants();
        this.participants.forEach(participant => {
            this.db.run("UPDATE participants SET realmNormalized = ?1 WHERE id = ?2", {
                1: normalizeRealmName(participant.realmNormalized),
                2: participant.id,
            })
        });
    }
}