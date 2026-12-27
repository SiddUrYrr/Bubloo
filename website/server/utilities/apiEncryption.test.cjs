const test = require('node:test');
const assert = require('node:assert/strict');

process.env.CRYPTO_SECRET_KEY = Buffer.alloc(32, 0x42).toString('hex');
process.env.CRYPTO_IV = Buffer.alloc(16, 0x24).toString('hex');

const {
    encryptApiKey,
    encryptOptionalApiKeys,
    prepareOptionalApiKeyUpdate,
    decryptOptionalApiKey
} = require('./apiEncryption.cjs');

test('create persistence omits absent optional API keys', () => {
    assert.deepEqual(encryptOptionalApiKeys({
        google_ai_api: '',
        openweathermap_api: '   ',
        vyntr_api: undefined
    }), {});
});

test('edit persistence unsets explicitly cleared optional API keys', () => {
    const update = prepareOptionalApiKeyUpdate({
        google_ai_api: '',
        openweathermap_api: 'existing-test-key'
    });

    assert.deepEqual(Object.keys(update.encryptedApiKeys), ['openweathermap_api']);
    assert.deepEqual(update.fieldsToUnset, { google_ai_api: '' });
    assert.equal(decryptOptionalApiKey(update.encryptedApiKeys.openweathermap_api), 'existing-test-key');
});

test('existing encrypted API-key records remain decryptable', () => {
    const legacyRecord = encryptApiKey('legacy-test-provider-key');

    assert.deepEqual(Object.keys(legacyRecord), ['iv', 'encryptedData']);
    assert.equal(decryptOptionalApiKey(legacyRecord), 'legacy-test-provider-key');
});

test('missing optional encrypted data reads as an empty form value', () => {
    assert.equal(decryptOptionalApiKey(undefined), '');
    assert.equal(decryptOptionalApiKey(null), '');
});
