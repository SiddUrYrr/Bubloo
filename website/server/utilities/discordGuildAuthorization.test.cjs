const test = require('node:test');
const assert = require('node:assert/strict');
const {
    hasGuildAdminPermission,
    isDiscordAuthorizationValid
} = require('./discordGuildAuthorization.cjs');

test('allows an administrator or guild manager for the requested guild', () => {
    for (const permissions of ['8', '32']) {
        const allowed = hasGuildAdminPermission([{ id: 'guild-1', permissions }], 'guild-1');
        assert.equal(allowed, true);
    }
});

test('denies users without elevated permissions or membership in the guild', () => {
    const noPermission = hasGuildAdminPermission([{ id: 'guild-1', permissions: '0' }], 'guild-1');
    const notMember = hasGuildAdminPermission([{ id: 'guild-2', permissions: '8' }], 'guild-1');

    assert.equal(noPermission, false);
    assert.equal(notMember, false);
});

test('denies malformed permissions and missing authorization data', () => {
    assert.equal(hasGuildAdminPermission([{ id: 'guild-1', permissions: 'not-a-bitmask' }], 'guild-1'), false);
    assert.equal(hasGuildAdminPermission(undefined, 'guild-1'), false);
});

test('requires a fresh Discord authorization for the signed-in account and user', () => {
    const authorization = {
        accountId: 'account-1',
        discordUserId: 'discord-user-1',
        guilds: [],
        expiresAt: 200
    };

    assert.equal(isDiscordAuthorizationValid(authorization, 'account-1', 'discord-user-1', 100), true);
    assert.equal(isDiscordAuthorizationValid(authorization, 'account-2', 'discord-user-1', 100), false);
    assert.equal(isDiscordAuthorizationValid(authorization, 'account-1', 'discord-user-2', 100), false);
    assert.equal(isDiscordAuthorizationValid(authorization, 'account-1', 'discord-user-1', 200), false);
});
