// Regenerates src/api/schema.d.ts from the running backend (dev profile). Run it after every change of the API.
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

if (existsSync('../.env')) process.loadEnvFile('../.env');

const url = new URL(`http://localhost:${process.env.SERVER_PORT || 8080}/v3/api-docs`);
await writeFile('src/api/schema.d.ts', astToString(await openapiTS(url)));
console.log(`Generated src/api/schema.d.ts from ${url}`);
