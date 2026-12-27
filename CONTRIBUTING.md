<!-- Bubloo modification notice: adapted from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha. -->
<p align="center">
    <img src="./website/public/branding/logo.svg" width="220px" alt="Bubloo" /><br />
    <h1 align="center">Contributing to Bubloo</h1>
    <p align="center">Help improve the AI Discord companion and its dashboard.</p>
</p>

## Guidelines

1. Match the formatting and patterns used in the relevant part of the project.
2. Keep the existing API contracts and Discord integration behavior stable unless a change explicitly requires otherwise.
3. Use CommonJS modules for the Express server (`.cjs`).
4. Use the existing Material Web components and theme tokens in the Vue application.
5. Do not commit credentials, `.env` files, or generated user data.

## Pull requests

Before opening a pull request:

- Explain the motivation and user-visible impact.
- Describe the tests or build checks that you ran.
- Include screenshots for substantial UI changes.
- Confirm that configuration examples contain placeholders only.

## Development setup

Follow the setup and environment instructions in [README.md](./README.md).
