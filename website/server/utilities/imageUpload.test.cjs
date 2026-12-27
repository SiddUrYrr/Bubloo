const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const {
    ImageUploadError,
    MAX_IMAGE_BYTES,
    normalizeImageUpload
} = require('./imageUpload.cjs');

async function createImage(format) {
    return sharp({
        create: {
            width: 4,
            height: 3,
            channels: 3,
            background: { r: 30, g: 120, b: 190 }
        }
    })[format]().toBuffer();
}

test('rejects spoofed MIME types and mismatched filename extensions', async () => {
    const png = await createImage('png');

    await assert.rejects(
        normalizeImageUpload({ buffer: png, mimetype: 'image/jpeg', originalname: 'avatar.png' }),
        ImageUploadError
    );
    await assert.rejects(
        normalizeImageUpload({ buffer: png, mimetype: 'image/png', originalname: 'avatar.webp' }),
        ImageUploadError
    );
});
test('rejects unknown signatures and malformed image data', async () => {
    await assert.rejects(
        normalizeImageUpload({
            buffer: Buffer.from('not an image'),
            mimetype: 'image/png',
            originalname: 'avatar.png'
        }),
        /supported/
    );

    await assert.rejects(
        normalizeImageUpload({
            buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
            mimetype: 'image/png',
            originalname: 'avatar.png'
        }),
        /malformed|decoded/
    );
});

test('rejects uploads larger than the configured input limit', async () => {
    await assert.rejects(
        normalizeImageUpload({
            buffer: Buffer.alloc(MAX_IMAGE_BYTES + 1),
            mimetype: 'image/png',
            originalname: 'avatar.png'
        }),
        /5 MB/
    );
});

test('decodes and safely re-encodes each supported image format', async () => {
    const testCases = [
        ['png', 'image/png', 'avatar.png'],
        ['jpeg', 'image/jpeg', 'avatar.jpeg'],
        ['webp', 'image/webp', 'avatar.webp']
    ];

    for (const [format, mimetype, originalname] of testCases) {
        const input = await createImage(format);
        const result = await normalizeImageUpload({ buffer: input, mimetype, originalname });
        const decoded = await sharp(result.buffer).metadata();

        assert.equal(decoded.format, format);
        assert.equal(result.mimeType, mimetype);
        assert.equal(result.filename, format === 'jpeg' ? 'avatar.jpg' : originalname);
        assert.notDeepEqual(result.buffer, input);
    }
});
