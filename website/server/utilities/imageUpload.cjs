const path = require('node:path');
const sharp = require('sharp');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 16_777_216;
const MAX_IMAGE_DIMENSION = 8192;

const supportedFormats = {
    jpeg: {
        extension: 'jpg',
        extensions: ['.jpg', '.jpeg'],
        mimeType: 'image/jpeg',
        mimeTypes: ['image/jpeg', 'image/jpg']
    },
    png: {
        extension: 'png',
        extensions: ['.png'],
        mimeType: 'image/png',
        mimeTypes: ['image/png']
    },
    webp: {
        extension: 'webp',
        extensions: ['.webp'],
        mimeType: 'image/webp',
        mimeTypes: ['image/webp']
    }
};

class ImageUploadError extends Error {}

function detectImageFormat(buffer) {
    if (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
        return 'png';
    }

    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpeg';
    }

    if (
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
        return 'webp';
    }

    return null;
}

function validateClientMetadata(file, format) {
    const supportedFormat = supportedFormats[format];
    const claimedMimeType = typeof file.mimetype === 'string' ? file.mimetype.toLowerCase() : '';
    const extension = path.extname(typeof file.originalname === 'string' ? file.originalname : '').toLowerCase();

    if (claimedMimeType && !supportedFormat.mimeTypes.includes(claimedMimeType)) {
        throw new ImageUploadError('The image content does not match its declared media type.');
    }

    if (extension && !supportedFormat.extensions.includes(extension)) {
        throw new ImageUploadError('The image content does not match its filename extension.');
    }
}

function getSafeFilename(originalname, extension) {
    const basename = path.basename(typeof originalname === 'string' ? originalname : '');
    const stem = path.parse(basename).name
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^[.-]+|[.-]+$/g, '')
        .slice(0, 64);

    return `${stem || 'bot-avatar'}.${extension}`;
}

async function normalizeImageUpload(file) {
    if (!Buffer.isBuffer(file?.buffer) || file.buffer.length === 0) {
        throw new ImageUploadError('Please upload a non-empty image file.');
    }

    if (file.buffer.length > MAX_IMAGE_BYTES) {
        throw new ImageUploadError('The image must be 5 MB or smaller.');
    }

    const format = detectImageFormat(file.buffer);
    if (!format) {
        throw new ImageUploadError('Only PNG, JPEG, and WebP images are supported.');
    }

    validateClientMetadata(file, format);

    const options = { animated: true, failOn: 'warning', limitInputPixels: MAX_IMAGE_PIXELS };
    let outputBuffer;

    try {
        const metadata = await sharp(file.buffer, options).metadata();
        if (metadata.format !== format) {
            throw new ImageUploadError('The image signature does not match its decoded format.');
        }

        if (
            !metadata.width ||
            !metadata.height ||
            metadata.width > MAX_IMAGE_DIMENSION ||
            metadata.height > MAX_IMAGE_DIMENSION ||
            metadata.width * metadata.height > MAX_IMAGE_PIXELS
        ) {
            throw new ImageUploadError('The image dimensions exceed the supported limit.');
        }

        if (metadata.pages > 1) {
            throw new ImageUploadError('Animated images are not supported.');
        }

        const pipeline = sharp(file.buffer, options).rotate();
        if (format === 'jpeg') {
            outputBuffer = await pipeline.jpeg({ quality: 85 }).toBuffer();
        } else if (format === 'png') {
            outputBuffer = await pipeline.png({ compressionLevel: 9 }).toBuffer();
        } else {
            outputBuffer = await pipeline.webp({ quality: 85 }).toBuffer();
        }
    } catch (error) {
        if (error instanceof ImageUploadError) {
            throw error;
        }

        throw new ImageUploadError('The image is malformed or cannot be decoded.');
    }

    if (outputBuffer.length > MAX_IMAGE_BYTES) {
        throw new ImageUploadError('The processed image exceeds the 5 MB limit.');
    }

    const supportedFormat = supportedFormats[format];
    return {
        buffer: outputBuffer,
        filename: getSafeFilename(file.originalname, supportedFormat.extension),
        mimeType: supportedFormat.mimeType
    };
}

module.exports = {
    ImageUploadError,
    MAX_IMAGE_BYTES,
    normalizeImageUpload
};
