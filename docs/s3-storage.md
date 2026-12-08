# Image storage (AWS S3)

Uploaded and generated jewellery images are kept in **one private S3 bucket**.
MongoDB stores only the object keys and metadata (`generations` collection),
never image bytes. Users see images only through **15-minute presigned URLs**,
issued after checking the session and ownership.

```
<bucket>/
├── originals/{userId}/{uuid}.{jpg|png|webp}   the upload, bytes unchanged
└── generated/{userId}/{uuid}.{jpg|png|webp}   the Gemini output, bytes unchanged
```

`userId` always comes from the server-side session, and the UUID is random.
The extension comes from the MIME type detected in the file's bytes.
The uploaded file name is never part of a key; it is stored only as display metadata.

## Flow

`POST /api/generate` (existing route; the request is unchanged):

1. Validate the session. Signed-out requests get `401`.
2. Limit each user to 2 runs in progress at once (`429`). Requests with an oversized `Content-Length` are rejected before the body is read.
3. Validate the upload. It must be JPEG, PNG or WebP, checked by magic bytes rather than the file name or type, and at most **8 MB** (`413`/`415`).
4. Upload the original to `originals/{userId}/…` with SSE-S3 and `If-None-Match: *`, so an existing object is never overwritten.
5. Create the `generations` record (`status: processing`, `originalImageKey`).
   If this fails, the original is deleted.
6. Run the existing LangChain agent. Its analysis, planning, prompts and Gemini models are unchanged.
7. When Gemini returns the image:
   - check the bytes are a complete JPEG, PNG or WebP, and use the type the bytes show;
   - upload them unchanged to `generated/{userId}/…`;
   - record `generatedImageKey`. If recording fails, the object is deleted.
8. The streamed `image` event and the final JSON carry `generationId`, `image` (a presigned preview URL)
   and `downloadUrl` (a presigned URL with `Content-Disposition: attachment`). No base64 is sent.
9. **Failure clean-up:** if a run fails before the user received an image, its S3 objects are deleted
   and the record is marked `rejected`, `failed` or `cancelled`. Once an image has been delivered,
   both objects stay and are referenced by the record. No object is ever left unreferenced.

`GET /api/generations/{id}/image?variant=generated|original[&download=1]`:

- validates the session (`401`);
- looks up the record by `{_id, userId: session user}`, so another user's id gives the same `404` as a missing one;
- checks the key has the expected `{prefix}/{userId}/{uuid}.{ext}` shape;
- confirms the object exists (`404` if not);
- then responds `302` to a fresh 15-minute presigned URL, sent with `Cache-Control: no-store`.

The studio's **Download** button and the account page's **View / Download** links use this route,
so they never expire.

Errors reach clients only as generic messages (`storage_unavailable`, `not_found` …).
The cause, such as missing credentials or an IAM denial, is logged on the server without keys, bucket names or URLs.

## Configuration

```env
AWS_REGION=ap-southeast-2         # the bucket's region
AWS_S3_BUCKET=gehnaframe-images   # your bucket name
```

The code reads no AWS keys. The AWS SDK's **default credential chain** finds them:

- **Local development:** use an AWS CLI profile or SSO session, not root and not long-lived admin keys:
  ```bash
  aws configure sso --profile gehnaframe-dev   # or: aws configure --profile gehnaframe-dev
  # then either export it or add it to .env.local:
  AWS_PROFILE=gehnaframe-dev npm run dev
  ```
- **Production:** use the runtime's IAM role (Lambda, ECS task role, EC2 instance profile, App Runner, Amplify),
  or on Vercel, AWS OIDC federation (`AWS_ROLE_ARN`).
  The credentials are temporary and rotate automatically.
  A presigned URL stops working when the credentials that signed it expire, even if that is before 15 minutes.

## IAM policy (least privilege)

Attach this to the app's role, or to the local developer's SSO permission set. Replace `BUCKET`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "GehnaFrameImageObjects",
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": ["arn:aws:s3:::BUCKET/originals/*", "arn:aws:s3:::BUCKET/generated/*"]
    },
    {
      "Sid": "MissingObjectsReturn404",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::BUCKET"
    }
  ]
}
```

- `s3:GetObject` also covers `HeadObject` and lets the presigned URLs work.
- `s3:ListBucket` makes S3 answer `404` instead of `403` for missing objects.
  Without it, a deleted image shows as "storage unavailable" rather than "not found".
- No `s3:PutObjectAcl`, bucket-admin or `*` permissions are needed.
  If you switch to SSE-KMS, add `kms:GenerateDataKey` and `kms:Decrypt` on that key.

## Bucket settings

1. **Block Public Access:** all four settings **on**, for both the bucket and the account.
2. **Object Ownership:** *Bucket owner enforced* (ACLs disabled). The app never sends ACLs.
3. **Default encryption:** SSE-S3 (the app also requests `AES256` on each upload).
4. **Bucket policy:** deny non-TLS access:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Sid": "DenyInsecureTransport",
       "Effect": "Deny",
       "Principal": "*",
       "Action": "s3:*",
       "Resource": ["arn:aws:s3:::BUCKET", "arn:aws:s3:::BUCKET/*"],
       "Condition": { "Bool": { "aws:SecureTransport": "false" } }
     }]
   }
   ```
5. **CORS:** not needed. Images load in `<img>` tags and downloads are plain navigations.
   Add a CORS rule only if the browser will `fetch()` presigned URLs in the future.
6. **Lifecycle:** add a rule to *abort incomplete multipart uploads after 1 day*.
   If you enable versioning, also expire non-current versions, because deletes keep old versions.
7. Create the bucket in the same region as `AWS_REGION`.

## Testing

**Unit tests** (`npm test`) mock S3, MongoDB and the agent, so they make no AWS or Gemini calls. They cover:
- key format and ownership checks;
- integrity checks on generated images;
- S3 request shape: SSE, `If-None-Match`, no ACL;
- S3 error mapping, and 15-minute signed URLs with attachment disposition;
- the full upload → generate → store flow;
- clean-up on every failure path;
- 401, 413 and 415 responses, 429 when too many runs are in progress, and 404 for images of other users.

**Live S3 smoke test.** This needs credentials, but no Gemini calls and no database:

```bash
AWS_PROFILE=gehnaframe-dev npm run test:s3
```

It uploads a tiny PNG to `originals/smoke-test/…`. It then checks:
- the object exists;
- downloading it through a presigned URL returns the same bytes;
- it is encrypted at rest and served as an attachment;
- an unsigned request is denied;
- an existing key cannot be overwritten.

Finally it deletes the object.

**End-to-end test.** This makes one real Gemini generation:

1. `AWS_PROFILE=gehnaframe-dev npm run dev`, then sign in and open `/create`.
2. Upload a jewellery photo and generate. In the S3 console you should see:
   - `originals/{yourUserId}/<uuid>.<ext>` appear straight away;
   - `generated/{yourUserId}/<uuid>.<ext>` appear when the image shows.
3. The preview `src` is an `…amazonaws.com/…X-Amz-Expires=900…` URL. **Download** saves the file.
4. On `/account`, the run shows **View / Download**. Open the link in a signed-out
   or different-user browser and you get `401` or `404`.
5. Open the presigned URL without its query string and S3 returns `AccessDenied`.
6. Upload a `.png` that is really a text file and you get `415`. An image over 8 MB gets `413`.

## Remaining production notes

- Presigned URLs contain the bucket name and the object key, which S3 requires. Keys only reveal the
  user's own id and a random UUID. To hide the bucket hostname, put CloudFront in front with signed URLs or cookies.
- Runs stuck in `processing` because of a crash keep their original until cleaned up. Query
  `{status: "processing", updatedAt: {$lt: <1 hour ago>}}`, delete their keys, and mark them `failed`.
  For simple housekeeping, an S3 lifecycle rule on `originals/` is an option once you decide how long to keep data.
- No deletion or retention policy is defined yet for users' images, for example on account deletion.
  Decide this before launch.
- The rate limit is "2 runs in progress per user". Better Auth's rate limiting covers only auth routes.
  Add per-day quotas together with the credit model when billing is introduced.
