const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { verifyGoogleIdToken } = require('./googleIdToken.cjs');

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const otherKeyPair = generateKeyPairSync('rsa', { modulusLength: 2048 });
const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' });

function createGoogleIdToken(overrides = {}, signingKey = privateKey) {
    return jwt.sign({
        email: 'user@example.test',
        email_verified: true,
        sub: 'google-user',
        ...overrides
    }, signingKey, {
        algorithm: 'RS256',
        keyid: 'test-key',
        audience: 'test-client',
        issuer: 'https://accounts.google.com',
        expiresIn: '1h'
    });
}

function createOAuthClient() {
    const client = new OAuth2Client();
    client.getFederatedSignonCertsAsync = async () => ({
        certs: { 'test-key': publicKeyPem }
    });
    return client;
}

test('verifies Google ID-token signature, audience, and issuer before returning claims', async () => {
    const claims = await verifyGoogleIdToken(createGoogleIdToken(), 'test-client', createOAuthClient());

    assert.equal(claims.email, 'user@example.test');
    assert.equal(claims.email_verified, true);
});

test('rejects an ID token with an invalid signature', async () => {
    await assert.rejects(
        verifyGoogleIdToken(createGoogleIdToken({}, otherKeyPair.privateKey), 'test-client', createOAuthClient()),
        /signature/i
    );
});

test('rejects an ID token with the wrong audience', async () => {
    await assert.rejects(
        verifyGoogleIdToken(createGoogleIdToken(), 'another-client', createOAuthClient()),
        /audience/i
    );
});

test('requires a configured OAuth client ID audience', async () => {
    await assert.rejects(
        verifyGoogleIdToken(createGoogleIdToken(), '', createOAuthClient()),
        /client ID is not configured/i
    );
});
