const express = require("express");
const router = express.Router();
const uploadWebPImage = require("../helpers/helpers");

router.post("/upload-image", async (req, res) => {
  try {
    const { base64, filename, folder = 'images' } = req.body;

    if (!base64 || !filename) {
      return res.status(400).json({ error: "Missing base64 or filename" });
    }

    const url = await uploadWebPImage({
      base64,
      filename,
      folder,
      width: 800,
      quality: 75,
    });

    res.status(200).json({ url });
  } catch (error) {
    console.error("Upload failed:", error);
    res.status(500).json({ error: "Failed to upload image" });
  }
});

module.exports = router;
