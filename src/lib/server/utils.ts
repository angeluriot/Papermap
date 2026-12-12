import { building } from '$app/environment';
import { env } from '$env/dynamic/private';
import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';


// $env/dynamic/private holds the .env file in development, but in production it stays empty when
// Node runs with the New Relic ESM loader (--experimental-loader). The real environment variables
// are always in process.env, so it is the fallback.
function secret(name: string): string | undefined
{
	return env[name] || process.env[name] || undefined;
}


export const constants = {
	DEV: import.meta.env.DEV,
	PROD: import.meta.env.PROD,
	BASE_URL: import.meta.env.DEV ? 'http://localhost:5173' : 'https://www.papermap.org',
	BASE_PATH: process.cwd(),
	STATIC_DIR: join(process.cwd(), 'static'),
	LIB_DIR: join(process.cwd(), 'src/lib'),
	TMP_DIR: join(process.cwd(), 'tmp'),
	DATA_DIR: join(process.cwd(), 'data'),
	FAKE_DATA: import.meta.env['VITE_FAKE_DATA'] === 'true',
	// Secrets are read at runtime (not baked into the build), so the Docker image holds none.
	// They are getters because $env/dynamic/private cannot be read while prerendering.
	get GITHUB_APP_ID() { const id = secret('GITHUB_APP_ID'); return id ? parseInt(id) as number : undefined; },
	get GITHUB_PRIVATE_KEY() { return secret('GITHUB_PRIVATE_KEY'); },
	get GITHUB_CLIENT_ID() { return secret('GITHUB_CLIENT_ID'); },
	get GITHUB_CLIENT_SECRET() { return secret('GITHUB_CLIENT_SECRET'); },
	get GITHUB_INSTALLATION_ID() { const id = secret('GITHUB_INSTALLATION_ID'); return id ? parseInt(id) as number : undefined; },
	get OPENALEX_EMAIL() { return secret('OPENALEX_EMAIL') || ''; },
	GITHUB_OWNER: 'angeluriot',
	GITHUB_REPO: 'Papermap',
	GITHUB_DEFAULT_BRANCH: 'main',
};


export function github_enabled()
{
	// Prerendered pages are built without secrets: VITE_GITHUB_ENABLED says if prod has them.
	if (building)
		return import.meta.env['VITE_GITHUB_ENABLED'] === 'true';

	return Boolean(
		constants.GITHUB_APP_ID && constants.GITHUB_APP_ID !== 1 &&
		constants.GITHUB_PRIVATE_KEY && constants.GITHUB_PRIVATE_KEY !== 'your-private-key' &&
		constants.GITHUB_CLIENT_ID && constants.GITHUB_CLIENT_ID !== 'your-client-id' &&
		constants.GITHUB_CLIENT_SECRET && constants.GITHUB_CLIENT_SECRET !== 'your-client-secret' &&
		constants.GITHUB_INSTALLATION_ID && constants.GITHUB_INSTALLATION_ID !== 1,
	);
}


export function get_random_string(length: number = 16): string
{
	let result = '';

	for (let i = 0; i < length; i++)
	{
		const base = Math.random() < 0.5 ? 65 : 97;
		result += String.fromCharCode(base + Math.floor(Math.random() * 26));
	}

	return result;
}


export async function exist(dir_path: string): Promise<boolean>
{
	return await fs.access(dir_path).then(() => true).catch(() => false);
}


export function get_hash(object: any): string
{
	return crypto.createHash('sha256').update(JSON.stringify(object) + 'v2').digest('hex').slice(0, 16);
}


export function clean_text(text: string): string
{
	return text.replaceAll(/[^\dA-Za-z]/g, '').toLowerCase().trim();
}


export function clean_doi(doi: string): string
{
	let cleaned_doi = doi.toLowerCase().trim();

	if (cleaned_doi.startsWith('doi '))
		return cleaned_doi.slice(4).trim();

	if (cleaned_doi.startsWith('doi:'))
		return cleaned_doi.slice(4).trim();

	if (cleaned_doi.startsWith('doi/'))
		return cleaned_doi.slice(4).trim();

	if (cleaned_doi.startsWith('doi.org/'))
		return cleaned_doi.replaceAll('doi.org/', '').trim();

	if (cleaned_doi.startsWith('http://doi.org/'))
		return cleaned_doi.replaceAll('http://doi.org/', '').trim();

	if (cleaned_doi.startsWith('https://doi.org/'))
		return cleaned_doi.replaceAll('https://doi.org/', '').trim();

	if (cleaned_doi.startsWith('www.doi.org/'))
		return cleaned_doi.replaceAll('www.doi.org/', '').trim();

	if (cleaned_doi.startsWith('http://www.doi.org/'))
		return cleaned_doi.replaceAll('http://www.doi.org/', '').trim();

	if (cleaned_doi.startsWith('https://www.doi.org/'))
		return cleaned_doi.replaceAll('https://www.doi.org/', '').trim();

	while (cleaned_doi.startsWith('/'))
		cleaned_doi = cleaned_doi.slice(1).trim();

	while (cleaned_doi.endsWith('/'))
		cleaned_doi = cleaned_doi.slice(0, Math.max(0, cleaned_doi.length - 1)).trim();

	return cleaned_doi;
}
