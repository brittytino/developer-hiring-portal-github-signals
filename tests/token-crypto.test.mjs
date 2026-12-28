import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { decryptToken, encryptToken } from "../src/lib/token-crypto.ts";

const setKey = () => (process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64"));

test("round trips and hides the token", () => {
  setKey();
  const a = encryptToken("gho_example");
  assert.ok(a.startsWith("enc:v1:") && !a.includes("gho_example"));
  assert.notEqual(a, encryptToken("gho_example"));
  assert.equal(decryptToken(a), "gho_example");
});

test("older plain tokens still work", () => {
  assert.equal(decryptToken("gho_old"), "gho_old");
  assert.equal(decryptToken(null), null);
});

test("a wrong key or changed value gives nothing", () => {
  setKey();
  const a = encryptToken("gho_example");
  const bytes = Buffer.from(a.slice(7), "base64");
  bytes[bytes.length - 1] ^= 1;
  assert.equal(decryptToken("enc:v1:" + bytes.toString("base64")), null);
  setKey();
  assert.equal(decryptToken(a), null);
});

test("never falls back to plain text without a valid key", () => {
  delete process.env.TOKEN_ENCRYPTION_KEY;
  assert.equal(encryptToken("gho_example"), null);
  process.env.TOKEN_ENCRYPTION_KEY = "short";
  assert.equal(encryptToken("gho_example"), null);
});
