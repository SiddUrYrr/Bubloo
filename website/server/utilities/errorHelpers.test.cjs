const test = require('node:test');
const assert = require('node:assert/strict');
const { sendErrorResponse } = require('./errorHelpers.cjs');

test('does not expose internal exception details in API error responses', () => {
    let responseBody;
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            responseBody = body;
            return body;
        }
    };

    sendErrorResponse(response, 500, 'An internal server error occurred.', new Error('secret-bearing internal details'));

    assert.equal(response.statusCode, 500);
    assert.deepEqual(responseBody, {
        status: 'error',
        message: 'An internal server error occurred.',
        errors: null
    });
});
