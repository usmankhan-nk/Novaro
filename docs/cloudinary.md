# Cloudinary

NOVARO stores product and category images in Cloudinary. No API secret is ever sent to the browser.

## Required environment

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Cloudinary image uploads are disabled until all three values are present.

## Signed server upload

The admin-only endpoint `POST /api/uploads/image` accepts `multipart/form-data` with a `file` field.

Rules:

- MIME type must start with `image/`.
- Maximum file size is 5 MB.
- Uploads use `upload_stream` with `resource_type: 'image'`, folder `novaro`, and unique filenames.

Successful response:

```json
{
  "secureUrl": "https://res.cloudinary.com/...",
  "publicId": "novaro/...",
  "width": 1200,
  "height": 1600,
  "format": "jpg",
  "bytes": 123456
}
```

Width, height, and format are `null` when Cloudinary does not return them.

`next.config.mjs` already allows `https://res.cloudinary.com` through Next.js image optimization. Do not add the API secret to any `NEXT_PUBLIC_*` variable or client component.
