const sharp = require("sharp");
const admin = require("firebase-admin");

const uploadWebPImage = async ({
  base64,
  filename,
  folder = 'images',
  width = 800,
  quality = 65,
}) => {
  try {
    const cleanedBase64 = base64.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(cleanedBase64, "base64");

    // Process both HQ and LQ in parallel
    const [fullWebpBuffer, lowResWebpBuffer] = await Promise.all([
      sharp(buffer).resize({ width }).webp({ quality }).toBuffer(),
      sharp(buffer).resize({ width: 25 }).webp({ quality: 25 }).toBuffer()
    ]);

    const bucket = admin.storage().bucket();
    const fullFile = bucket.file(`${folder}/${filename}.webp`);
    const lowResFile = bucket.file(`${folder}/${filename}_low.webp`);

    // Upload both in parallel
    await Promise.all([
      fullFile.save(fullWebpBuffer, { contentType: "image/webp", metadata: { cacheControl: "public, max-age=86400" } }),
      lowResFile.save(lowResWebpBuffer, { contentType: "image/webp", metadata: { cacheControl: "public, max-age=86400" } })
    ]);

    const storageBucket = admin.app().options.storageBucket;
    const fullUrl = `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o/${encodeURIComponent(fullFile.name)}?alt=media`;
    const lowResUrl = `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o/${encodeURIComponent(lowResFile.name)}?alt=media`;

    return { fullUrl, lowResUrl };
  } catch (error) {
    console.error("Error uploading image:", error);
    throw new Error("Image upload failed");
  }
};

module.exports = uploadWebPImage;
