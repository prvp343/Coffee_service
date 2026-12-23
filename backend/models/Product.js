const mongoose = require("mongoose");

function isValidPrice(price) {
  if (typeof price !== "number") return false;

  const kopiyky = Math.round(price * 100);
  return Number.isSafeInteger(kopiyky) && kopiyky >= 0 && kopiyky / 100 === price;
}

function isImageUrl(value) {
  if (value === "") return true;
  if (!/^https?:\/\/[^/\s\\]/i.test(value) || /[\s\\]/.test(value)) return false;

  try {
    const url = new URL(value);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      match: /[\p{L}\p{N}]/u,
    },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    price: {
      type: Number,
      required: true,
      validate: isValidPrice,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
      match: /[\p{L}\p{N}]/u,
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: "",
      validate: isImageUrl,
    },
  },
  { timestamps: true },
);

productSchema.statics.isValidPrice = isValidPrice;

module.exports = mongoose.model("Product", productSchema);
