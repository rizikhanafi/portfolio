// Usage: node --env-file=.env scripts/presign-seed-media.mjs
// Replaces $media.file in seed/seed.json with short-lived presigned B2 URLs.
// EmDash downloads them on first deploy and uploads the files into B2 itself.
// Presigned URLs expire after 7 days, so deploy within that window.
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const required = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"];
for (const key of required) {
	if (!process.env[key]) {
		console.error("Missing", key, "in .env");
		process.exit(1);
	}
}

const s3 = new S3Client({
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
const done = new Set();

async function visit(value) {
	if (!value || typeof value !== "object") return;
	if (Array.isArray(value)) {
		for (const item of value) await visit(item);
		return;
	}
	if (value.$media && typeof value.$media.file === "string") {
		const rel = value.$media.file;
		const localPath = path.resolve("seed", rel);
		const key = path.basename(rel);
		if (!existsSync(localPath)) {
			console.error("Missing media file:", localPath);
			process.exit(1);
		}
		if (!done.has(key)) {
			await s3.send(new (await import("@aws-sdk/client-s3")).PutObjectCommand({
				Bucket: process.env.S3_BUCKET,
				Key: key,
				Body: readFileSync(localPath),
				ContentType: key.endsWith(".png") ? "image/png" : key.endsWith(".jpg") ? "image/jpeg" : "application/octet-stream",
			}));
			done.add(key);
		}
		const url = await getSignedUrl(
			s3,
			new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
			{ expiresIn: 60 * 60 * 24 * 7 },
		);
		const next = { url };
		if (value.$media.alt) next.alt = value.$media.alt;
		if (value.$media.caption) next.caption = value.$media.caption;
		value.$media = next;
		return;
	}
	for (const child of Object.values(value)) await visit(child);
}

await visit(seed);
writeFileSync(seedPath, JSON.stringify(seed, null, "\t") + "\n");
console.log(`Uploaded and presigned ${done.size} media file(s) in ${process.env.S3_BUCKET}.`);
