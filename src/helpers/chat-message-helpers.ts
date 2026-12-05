import type {HexColorString} from 'discord.js';

/** Embed color per class server (WoW class colors); the id is the guild's snowflake. */
const GUILD_COLORS: Readonly<Record<string, HexColorString>> = {
    '888098294662848543': '#FFFFFF', // priest
    '215548192891076610': '#A330C9', // demon hunter
    '217529023838814208': '#FFF569', // rogue
    '217529109272592384': '#C41F3B', // death knight
    '452908426276634634': '#C41F3B', // death knight (new server)
    '203632333620772874': '#FF7D0A', // druid
    '215427955193544704': '#ABD473', // hunter
    '210643527472906241': '#F58CBA', // paladin
    '214750173413376003': '#0070DE', // shaman
    '212664465181769728': '#69CCF0', // mage
    '217529170291458048': '#9482C9', // warlock
    '217528830418616322': '#C79C6E', // warrior
    '217529277489479681': '#00FF96', // monk
    '966011436847476736': '#33937F', // evoker
};

const UNKNOWN_GUILD_COLOR: HexColorString = '#999999';

export function getClassColor(guildId: string): HexColorString {
    return GUILD_COLORS[guildId] ?? UNKNOWN_GUILD_COLOR;
}

export function getMsgAuthorName(msg: {member: {displayName: string} | null; author: {username: string}}): string {
    return msg.member?.displayName ?? msg.author.username;
}

/** "Пиратская Бухта" -> "пиратскаябухта": the key realms are compared by. */
export function normalizeRealmName(name: string): string {
    return name
        .trim()
        .replace(/[^A-Za-zА-Яа-я!?]/g, '')
        .toLowerCase();
}
