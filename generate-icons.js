/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require("sharp");
const path = require("path");

async function generateIcons() {
  const svgPath = path.join(__dirname, "public", "cashsaved-icon.svg");
  const publicDir = path.join(__dirname, "public");

  const sizes = [
    { size: 192, name: "cashsaved-192.png" },
    { size: 512, name: "cashsaved-512.png" },
  ];

  try {
    for (const { size, name } of sizes) {
      const outputPath = path.join(publicDir, name);
      await sharp(svgPath)
        .resize(size, size, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toFile(outputPath);
      console.log(`✓ Generated ${name}`);
    }
    console.log("✓ All icons generated successfully");
  } catch (error) {
    console.error("Error generating icons:", error);
    process.exit(1);
  }
}

generateIcons();
