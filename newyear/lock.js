// Locks your messages, photos and APK with a secret phrase.
// Run:  node lock.js
// It writes locked.js (and gift.locked). Only those are uploaded, never the "private" folder.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");

const root = __dirname;
const from = (...p) => path.join(root, "private", ...p);
const ITERATIONS = 600000;

function ask() {
  if (process.env.SECRET_PHRASE) return Promise.resolve(process.env.SECRET_PHRASE);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((done) => rl.question("Type the secret phrase (she will type this): ", (a) => { rl.close(); done(a); }));
}

(async () => {
  const phrase = (await ask()).trim().toLowerCase();
  if (phrase.length < 12) throw new Error("Use at least 12 characters, for example a short sentence only you two know.");

  const window = {};
  new Function("window", fs.readFileSync(from("content.js"), "utf8"))(window);

  const photos = [];
  for (let i = 1; i <= 8; i++) {
    const file = from("photos", `${i}.jpg`);
    if (fs.existsSync(file)) photos.push("data:image/jpeg;base64," + fs.readFileSync(file).toString("base64"));
  }

  const salt = crypto.randomBytes(16);
  const key = crypto.pbkdf2Sync(phrase, salt, ITERATIONS, 32, "sha256");
  const lock = (buffer) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    return { iv, data: Buffer.concat([cipher.update(buffer), cipher.final(), cipher.getAuthTag()]) };
  };

  const hasGift = fs.existsSync(from("gift.apk"));
  const giftOut = path.join(root, "gift.locked");
  if (hasGift) {
    const gift = lock(fs.readFileSync(from("gift.apk")));
    if (gift.data.length > 95 * 1024 * 1024) throw new Error("The APK is too large for GitHub (limit about 95 MB).");
    fs.writeFileSync(giftOut, Buffer.concat([gift.iv, gift.data]));
  } else {
    fs.rmSync(giftOut, { force: true });
  }

  const main = lock(Buffer.from(JSON.stringify({ content: window.CONFIG, photos })));
  const locked = {
    iterations: ITERATIONS, gift: hasGift,
    salt: salt.toString("base64"), iv: main.iv.toString("base64"), data: main.data.toString("base64")
  };
  fs.writeFileSync(path.join(root, "locked.js"), `window.LOCKED = ${JSON.stringify(locked)};\n`);
  console.log(`Locked: ${photos.length} photo(s), ${hasGift ? "1 APK" : "no APK yet"}.`);
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
