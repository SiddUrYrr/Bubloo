const test = require('node:test');
const assert = require('node:assert/strict');
const {
    getVerifiedDiscordEmail,
    getVerifiedGoogleEmail
} = require('./verifiedOAuthEmail.cjs');

test('only returns Discord email when Discord marks it verified', () => {
    assert.equal(getVerifiedDiscordEmail({ email: 'user@example.test', verified: true }), 'user@example.test');
    assert.equal(getVerifiedDiscordEmail({ email: 'user@example.test', verified: false }), null);
});

test('only returns Google email when verified token claims match the profile email', () => {
    assert.equal(
        getVerifiedGoogleEmail(
            { emails: [{ value: 'user@example.test' }] },
            { email: 'user@example.test', email_verified: true }
        ),
        'user@example.test'
    );
    assert.equal(
        getVerifiedGoogleEmail(
            { emails: [{ value: 'user@example.test' }] },
            { email: 'user@example.test', email_verified: false }
        ),
        null
    );
    assert.equal(
        getVerifiedGoogleEmail(
            { emails: [{ value: 'other@example.test' }] },
            { email: 'user@example.test', email_verified: true }
        ),
        null
    );
});
