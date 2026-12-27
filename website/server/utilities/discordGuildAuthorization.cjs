const GUILD_ADMINISTRATOR = 0x8n;
const GUILD_MANAGE = 0x20n;

function isDiscordAuthorizationValid(authorization, accountId, discordUserId, now = Date.now()) {
    return Boolean(
        authorization &&
        authorization.accountId === String(accountId) &&
        authorization.discordUserId === discordUserId &&
        Array.isArray(authorization.guilds) &&
        authorization.expiresAt > now
    );
}

function hasGuildAdminPermission(guilds, guildId) {
    if (!Array.isArray(guilds) || !guildId) {
        return false;
    }

    const guild = guilds.find((entry) => entry.id === guildId);
    if (!guild) {
        return false;
    }

    try {
        const permissions = BigInt(guild.permissions || '0');
        return (permissions & (GUILD_ADMINISTRATOR | GUILD_MANAGE)) !== 0n;
    } catch {
        return false;
    }
}

module.exports = { hasGuildAdminPermission, isDiscordAuthorizationValid };
