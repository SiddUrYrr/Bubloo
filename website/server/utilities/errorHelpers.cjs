function sendErrorResponse(res, statusCode, message) {
    return res.status(statusCode).json({
        status: 'error',
        message: message,
        errors: null
    });
}

module.exports = { sendErrorResponse };