((QUnit) => {

    QUnit.module("tokens-sign", function () {

        async function setupCrypto() {
            const { encodeUrlSafe, decodeUrlSafeToBytes } = await import('../main/internal/b64/b64.js');
            const { buildCanonicalString } = await import('../main/internal/reqsign/reqsign.js');
            const { I6Sdk } = await import('../main/index.js');

            const keyPair = await crypto.subtle.generateKey(
                "Ed25519",
                true,
                ["sign", "verify"]
            );

            const pkcs8 = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey);
            const pkcs8Bytes = new Uint8Array(pkcs8);
            // In PKCS#8 for Ed25519, the 32-byte raw seed is the last 32 bytes
            const rawSeed = pkcs8Bytes.subarray(pkcs8Bytes.length - 32);
            const privKeyB64 = encodeUrlSafe(rawSeed);

            const sdk = new I6Sdk();
            const dataset = "orders";
            const accessToken = "web-access-token-456";

            sdk.tokens.setDatasetRefreshToken(dataset, privKeyB64);
            sdk.tokens.setDatasetToken(dataset, {
                dataset: dataset,
                access_token: accessToken,
                expires_at: Date.now() + 3600000,
                grants: 1
            });

            return { sdk, dataset, accessToken, keyPair, decodeUrlSafeToBytes, buildCanonicalString };
        }

        QUnit.test("signUrl generates time-windowed pre-signed URL with valid Ed25519 envelope", async function (assert) {
            const { sdk, dataset, accessToken, keyPair, decodeUrlSafeToBytes, buildCanonicalString } = await setupCrypto();

            const path = "/api/statecache/dataset/orders/statecache/skus/sqlite?store_id=42";
            const signedUrl = await sdk.tokens.signUrl("GET", path);

            assert.true(signedUrl.includes("i6sig="), "URL contains i6sig query param");
            assert.true(signedUrl.includes("store_id=42"), "URL preserves store_id query param");

            const urlObj = new URL(signedUrl, "https://i6.local");
            const sigHeader = urlObj.searchParams.get("i6sig");
            assert.ok(sigHeader, "i6sig parameter is present and non-empty");

            const parts = sigHeader.split(".");
            assert.strictEqual(parts.length, 2, "signature has format <envelope>.<accessToken>");
            assert.strictEqual(parts[1], accessToken, "embedded access token matches");

            const envBytes = decodeUrlSafeToBytes(parts[0]);
            assert.strictEqual(envBytes.length, 89, "envelope is exactly 89 bytes");

            // Type 2 | FlagUnsignedBody (0x80) = 0x82
            assert.strictEqual(envBytes[0], 2 | 0x80, "envelope byte 0 is Type 2 + FlagUnsignedBody");

            const view = new DataView(envBytes.buffer, envBytes.byteOffset, envBytes.byteLength);
            const exp = Number(view.getBigUint64(1, false));
            assert.true(exp > Math.floor(Date.now() / 1000), "expiration timestamp is in the future");

            const nonce = envBytes.subarray(9, 25);
            assert.strictEqual(Array.from(nonce).every(b => b === 0), true, "signUrl must use 16 zero bytes nonce");

            const signature = envBytes.subarray(25, 89);
            const nonceHex = "00000000000000000000000000000000";

            const canonical = await buildCanonicalString(
                "GET",
                "/api/statecache/dataset/orders/statecache/skus/sqlite",
                "store_id=42",
                null,
                accessToken,
                exp,
                nonceHex,
                true
            );

            const verified = await crypto.subtle.verify(
                "Ed25519",
                keyPair.publicKey,
                signature,
                new TextEncoder().encode(canonical)
            );
            assert.true(verified, "Ed25519 signature is cryptographically valid against canonical string");
        });

        QUnit.test("signRequest generates mutating signature with anti-replay nonce and body hash", async function (assert) {
            const { sdk, accessToken, keyPair, decodeUrlSafeToBytes, buildCanonicalString } = await setupCrypto();

            const path = "/api/statecache/dataset/orders/statecache/skus?store_id=42";
            const body = '{"puts":[{"id":"sku-1"}]}';

            const headers = await sdk.tokens.signRequest("POST", path, body);
            assert.ok(headers["X-I6-Signature"], "X-I6-Signature header is returned");

            const sigHeader = headers["X-I6-Signature"];
            const parts = sigHeader.split(".");
            assert.strictEqual(parts.length, 2, "signature has format <envelope>.<accessToken>");
            assert.strictEqual(parts[1], accessToken, "embedded access token matches");

            const envBytes = decodeUrlSafeToBytes(parts[0]);
            assert.strictEqual(envBytes.length, 89, "envelope is exactly 89 bytes");
            assert.strictEqual(envBytes[0], 2, "envelope byte 0 is Type 2 without UnsignedBody flag");

            const view = new DataView(envBytes.buffer, envBytes.byteOffset, envBytes.byteLength);
            const exp = Number(view.getBigUint64(1, false));

            const nonce = envBytes.subarray(9, 25);
            assert.false(Array.from(nonce).every(b => b === 0), "POST request must use non-zero random nonce");

            const nonceHex = Array.from(nonce).map(b => b.toString(16).padStart(2, "0")).join("");
            const signature = envBytes.subarray(25, 89);

            const canonical = await buildCanonicalString(
                "POST",
                "/api/statecache/dataset/orders/statecache/skus",
                "store_id=42",
                body,
                accessToken,
                exp,
                nonceHex,
                false
            );

            const verified = await crypto.subtle.verify(
                "Ed25519",
                keyPair.publicKey,
                signature,
                new TextEncoder().encode(canonical)
            );
            assert.true(verified, "Ed25519 signature is cryptographically valid for POST mutation");
        });

        QUnit.test("I6Sdk convenience wrappers delegate to tokens", async function (assert) {
            const { sdk } = await setupCrypto();

            const path = "/api/statecache/dataset/orders/statecache/skus/sqlite?store_id=42";
            const signedUrl = await sdk.signUrl("GET", path);
            assert.true(signedUrl.includes("i6sig="));

            const headers = await sdk.signRequest("POST", path, "{}");
            assert.ok(headers["X-I6-Signature"]);
        });

        QUnit.test("Throws error when dataset cannot be inferred from path", async function (assert) {
            const { sdk } = await setupCrypto();

            let threw = false;
            try {
                await sdk.tokens.signUrl("GET", "/api/custom/unknown");
            } catch (err) {
                threw = true;
                assert.true(err.message.includes("Dataset identifier could not be inferred"));
            }
            assert.true(threw, "expected error thrown");
        });

    });

})(QUnit);
