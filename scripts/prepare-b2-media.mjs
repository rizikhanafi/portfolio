// Usage: node --env-file=.env scripts/prepare-b2-media.mjs [public-base-url]
// Uploads every $media.file referenced in seed/seed.json to Backblaze B2
// via the S3 API, then rewrites the seed to use public $media.url values.
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const baseUrl = (process.argv[2] || process.env.S3_PUBLIC_URL || "").replace(/\/$/, "");
const bucket = process.env.S3_BUCKET;

if (!baseUrl || !bucket || !process.env.S3_ENDPOINT || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
	console.error("Set S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY and S3_PUBLIC_URL in .env, or pass the public base URL as an argument.");
	process.exit(1);
}

const client = new S3Client({
	endpoint: process.env.S3_ENDPOINT,
	region: process.env.S3_REGION || "auto",
	forcePathStyle: true,
	credentials: {
		accessKeyId: process.env.S3_ACCESS_KEY_ID,
		secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
	},
});

const seedPath = path.resolve("seed/seed.json");
const seed = JSON.parse(readFileSync(seedPath, "utf8"));
const uploaded = new Set();
const uploads = [];

function visit(value) {
	if (!value || typeof value !== "object") return;
	if (Array.isArray(value)) {
		value.forEach(visit);
		return;
	}
	if (value.$media && typeof value.$media.file === "string") {
		const rel = value.$media.file;
		const localPath = path.resolve("seed", rel);
		const name = path.basename(rel);
		if (!existsSync(localPath)) {
			console.error("Missing media file:", localPath);
			process.exit(1);
		}
		if (!uploaded.has(name)) {
			const body = readFileSync(localPath);
			uploads.push(
				client.send(new PutObjectCommand({
					Bucket: bucket,
					Key: name,
					Body: body,
					ContentType: name.endsWith(".png") ? "image/png" : name.endsWith(".jpg") ? "image/jpeg" : "application/octet-stream",
				})).then(() => console.log("Uploaded", name)),
			);
			uploaded.add(name);
		}
		const next = { url: `${baseUrl}/${name}` };
		if (value.$media.alt) next.alt = value.$media.alt;
		if (value.$media.caption) next.caption = value.$media.caption;
		value.$media = next;
		return;
	}
	Object.values(value).forEach(visit);
}

visit(seed);
await Promise.all(uploads);
writeFileSync(seedPath, JSON.stringify(seed, null, "\t") + "\n");
console.log(`Prepared ${uploaded.size} media reference(s) for ${bucket}.`);
