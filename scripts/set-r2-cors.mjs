import { GetBucketCorsCommand, PutBucketCorsCommand, S3Client } from "@aws-sdk/client-s3";

const origins = process.argv.slice(2);
if (!origins.length) {
  throw new Error("Usage: npm run r2:cors -- http://localhost:3001 [https://your-app.vercel.app]");
}
for (const origin of origins) {
  const parsed = new URL(origin);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
    throw new Error(`Use an exact http(s) origin without a path: ${origin}`);
  }
}

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
  throw new Error("Set the Cloudflare R2 account, bucket, access key, and secret in .env first.");
}

const client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

let rules = [];
try {
  const current = await client.send(new GetBucketCorsCommand({ Bucket: R2_BUCKET_NAME }));
  rules = current.CORSRules ?? [];
} catch (error) {
  if (error?.name !== "NoSuchCORSConfiguration") throw error;
}

const alreadyConfigured = origins.every(origin => rules.some(rule =>
  rule.AllowedOrigins?.includes(origin)
  && ["PUT", "GET", "HEAD"].every(method => rule.AllowedMethods?.includes(method))
  && (rule.AllowedHeaders?.includes("*") || rule.AllowedHeaders?.some(header => header.toLowerCase() === "content-type"))
));

if (!alreadyConfigured) {
  rules.push({
    AllowedOrigins: origins,
    AllowedMethods: ["PUT", "GET", "HEAD"],
    AllowedHeaders: ["Content-Type"],
    ExposeHeaders: ["ETag"],
    MaxAgeSeconds: 3600,
  });
  await client.send(new PutBucketCorsCommand({ Bucket: R2_BUCKET_NAME, CORSConfiguration: { CORSRules: rules } }));
}

console.log(`R2 CORS is configured for: ${origins.join(", ")}`);
