import node from "@astrojs/node";
import vercel from "@astrojs/vercel";
import react from "@astrojs/react";
import { defineConfig, memoryCache, sessionDrivers } from "astro/config";
import emdash, { local, s3 } from "emdash/astro";
import { libsql, sqlite } from "emdash/db";
import { github } from "emdash/auth/providers/github";

// Local dev keeps SQLite + local uploads.
// Vercel builds use Turso + Backblaze B2 (S3 API) + Upstash sessions.
const onVercel = Boolean(process.env.VERCEL);
const hosted = Boolean(process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN);
const useS3 = Boolean(
	process.env.S3_BUCKET &&
		process.env.S3_ENDPOINT &&
		process.env.S3_ACCESS_KEY_ID &&
		process.env.S3_SECRET_ACCESS_KEY,
);
const useUpstash = Boolean(
	process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
);
const useGitHub = Boolean(
	process.env.EMDASH_OAUTH_GITHUB_CLIENT_ID &&
		process.env.EMDASH_OAUTH_GITHUB_CLIENT_SECRET,
);

export default defineConfig({
	output: "server",
	adapter: onVercel ? vercel() : node({ mode: "standalone" }),
	siteUrl: process.env.EMDASH_SITE_URL || undefined,
	session: useUpstash
		? {
				driver: sessionDrivers.upstash({
					url: process.env.UPSTASH_REDIS_REST_URL,
					token: process.env.UPSTASH_REDIS_REST_TOKEN,
				}),
			}
		: { driver: sessionDrivers.lruCache({ max: 800 }) },
	image: {
		layout: "constrained",
		responsiveStyles: true,
	},
	cache: {
		provider: memoryCache(),
	},
	integrations: [
		react(),
		emdash({
			database: hosted
				? libsql({
						url: process.env.TURSO_DATABASE_URL,
						authToken: process.env.TURSO_AUTH_TOKEN,
					})
				: sqlite({ url: "file:./data.db" }),
			storage: useS3
				? s3()
				: local({
						directory: "./uploads",
						baseUrl: "/_emdash/api/media/file",
					}),
			authProviders: useGitHub ? [github()] : [],
		}),
	],
	devToolbar: { enabled: false },
});
