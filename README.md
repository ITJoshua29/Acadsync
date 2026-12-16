# Acadsync

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Forager company lookup (server-side)

The Cloud Function `foragerCompanyLookup` in `functions/src/index.ts` uses the Forager API to look up one public company record by domain. The client never sees the Forager key: the request is sent from the server to `https://api-v2.forager.ai` with the key in the `X-API-KEY` header.

### Server-side configuration

Set both values in `functions/.env` (copy `functions/.env.example`). Never put them in `src/environments/` or any client file.

- `FORAGER_ACCOUNT_ID`: the numeric account ID from the Forager profile page (https://app.forager.ai/profile). It is part of the request path.
- `FORAGER_API_KEY`: the API key from https://app.forager.ai/keys. It is sent only in the `X-API-KEY` header.

The Firebase CLI uploads `functions/.env` with the functions on deploy. For production, you can also bind `FORAGER_API_KEY` as a Secret Manager secret and pass it in the function options.

### Endpoint and cost

- Endpoint: `POST /api/{account_id}/datastorage/organization_search/` with body `{ "domains": ["example.com"], "page": 0 }`.
- Cost: one organization search request costs 1 Forager credit. A search that finds no results is free. Check the credit balance before a live call.
- Errors handled: missing configuration, invalid domain, timeout, no matching company (returns `null`), 400 bad request, 401 bad API key, 402 exhausted credits, 403 wrong account ID, 429 rate limit, and 5xx/network failures.

### Local test

```bash
cd functions
npm test
```

The test runs against a mocked Forager response and makes no live request.