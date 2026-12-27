// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const algorithm = 'aes-256-cbc';
const secretKey = Buffer.from(process.env.CRYPTO_SECRET_KEY, 'hex'); // Convert to Buffer
const iv = Buffer.from(process.env.CRYPTO_IV, 'hex'); // Convert to Buffer
const optionalApiKeyFields = [
    'google_ai_api',
    'openweathermap_api',
    'vyntr_api'
];

function encryptApiKey(key) {
    const cipher = crypto.createCipheriv(algorithm, secretKey, iv);
    let encrypted = cipher.update(key, 'utf-8', 'hex');
    encrypted += cipher.final('hex');
    return { iv: iv.toString('hex'), encryptedData: encrypted };
}

function encryptOptionalApiKey(key) {
    if (typeof key !== 'string' || key.trim() === '') {
        return null;
    }

    return encryptApiKey(key);
}

function encryptOptionalApiKeys(botData) {
    const encryptedApiKeys = {};

    for (const field of optionalApiKeyFields) {
        const encryptedKey = encryptOptionalApiKey(botData[field]);
        if (encryptedKey) {
            encryptedApiKeys[field] = encryptedKey;
        }
    }

    return encryptedApiKeys;
}

function prepareOptionalApiKeyUpdate(botData) {
    const encryptedApiKeys = {};
    const fieldsToUnset = {};

    for (const field of optionalApiKeyFields) {
        if (!Object.prototype.hasOwnProperty.call(botData, field)) {
            continue;
        }

        const encryptedKey = encryptOptionalApiKey(botData[field]);
        if (encryptedKey) {
            encryptedApiKeys[field] = encryptedKey;
        } else {
            fieldsToUnset[field] = '';
        }
    }

    return { encryptedApiKeys, fieldsToUnset };
}

function decryptApiKey(encryptedKey) {
    const decipher = crypto.createDecipheriv(algorithm, secretKey, Buffer.from(encryptedKey.iv, 'hex'));
    let decrypted = decipher.update(encryptedKey.encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}

function decryptOptionalApiKey(encryptedKey) {
    if (encryptedKey == null || encryptedKey === '') {
        return '';
    }

    return decryptApiKey(encryptedKey);
}

module.exports = {
    encryptApiKey,
    encryptOptionalApiKeys,
    prepareOptionalApiKeyUpdate,
    decryptApiKey,
    decryptOptionalApiKey
};