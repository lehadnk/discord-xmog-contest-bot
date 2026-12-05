import type {DiscordMessage} from '../dto/discord-message';
import {invalid, valid, type ValidatorResult} from '../dto/validator-result';

export interface VoteFields {
    characterName: string;
    characterRealm: string;
}

/** Expected message: "/vote Name - Realm". */
export function validateVoteForParticipantMessage(msg: DiscordMessage): ValidatorResult<VoteFields> {
    // drop the command itself, then glue the rest back: "Name-Realm"
    const [, ...rest] = msg.message.split(' ');
    const characterFields = rest.join('').split('-');
    if (characterFields.length < 2) {
        return invalid('Пожалуйста, укажите имя и сервер персонажа через дефис');
    }

    const characterName = (characterFields[0] ?? '').trim();
    const characterRealm = (characterFields[1] ?? '').trim();

    if (characterName.length < 3) {
        return invalid('Пожалуйста, укажите имя персонажа');
    }

    if (characterRealm.length < 4) {
        return invalid('Пожалуйста, укажите сервер персонажа, за которого голосуете');
    }

    return valid({characterName, characterRealm});
}
