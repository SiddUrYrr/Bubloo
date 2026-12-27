const test = require('node:test');
const assert = require('node:assert/strict');
const botSchema = require('./botSchema.cjs');

const requiredBotData = {
    name: 'Test bot',
    persona: 'Test persona',
    server_id: 'test-server-id',
    user_id: 'test-user-id',
    image_id: '0123456789abcdef01234567',
    image_filename: 'test.png'
};

function validate(data) {
    return botSchema.validate(data, {
        abortEarly: false,
        allowUnknown: false,
        stripUnknown: true
    });
}

test('optional API keys may be omitted or empty', () => {
    const fields = ['google_ai_api', 'openweathermap_api', 'vyntr_api'];

    assert.equal(validate(requiredBotData).error, undefined);
    for (const field of fields) {
        assert.equal(validate({ ...requiredBotData, [field]: '' }).error, undefined);
    }
});

test('server ID, administrator ID, and profile image remain required', () => {
    for (const field of ['server_id', 'user_id', 'image_id', 'image_filename']) {
        const data = { ...requiredBotData };
        delete data[field];
        assert.ok(validate(data).error, `${field} should remain required`);
    }
});
