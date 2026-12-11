((QUnit) => {

    QUnit.module("ingest", function () {

        QUnit.test("Format enum definition and immutability", async function (assert) {
            "use strict";
            const { Format, Sdk } = await import('../main/index.js');
            const { Format: IngestFormat, checkFormat } = await import('../main/ingest/ingest.js');

            assert.strictEqual(Format, IngestFormat, "Format is exported identically from root and ingest");
            assert.strictEqual(Sdk.Format, Format, "Sdk.Format exposes Format enum on Sdk class");

            assert.strictEqual(Format.JSONL, "jsonl", "Format.JSONL is 'jsonl'");
            assert.strictEqual(Format.JSONL_GZIP, "jsonlgz", "Format.JSONL_GZIP is 'jsonlgz'");

            assert.true(Object.isFrozen(Format), "Format is frozen and immutable");

            assert.throws(() => {
                // @ts-ignore
                Format.OTHER = "other";
            }, /Cannot add property|read only property/, "Cannot modify frozen Format object");
        });

        QUnit.test("checkFormat validation logic", async function (assert) {
            const { Format, checkFormat } = await import('../main/ingest/ingest.js');

            // Missing format throws TypeError
            assert.throws(() => checkFormat(), /format is required/, "undefined format throws TypeError");
            assert.throws(() => checkFormat(null), /format is required/, "null format throws TypeError");
            assert.throws(() => checkFormat(""), /format is required/, "empty format throws TypeError");

            // Format.JSONL explicitly rejected in sdkweb
            assert.throws(
                () => checkFormat(Format.JSONL),
                /format 'jsonl' is not supported in sdkweb/,
                "Format.JSONL is rejected with clear browser pre-compression requirement"
            );
            assert.throws(
                () => checkFormat("jsonl"),
                /format 'jsonl' is not supported in sdkweb/,
                "'jsonl' string is rejected with clear browser pre-compression requirement"
            );

            // Unrecognized formats throw TypeError
            assert.throws(() => checkFormat("csv"), /unknown format 'csv'/, "unsupported format throws TypeError");
            assert.throws(() => checkFormat("json"), /unknown format 'json'/, "unsupported format throws TypeError");

            // Format.JSONL_GZIP is accepted and normalized
            assert.strictEqual(checkFormat(Format.JSONL_GZIP), "jsonlgz", "Format.JSONL_GZIP returns 'jsonlgz'");
            assert.strictEqual(checkFormat("jsonlgz"), "jsonlgz", "'jsonlgz' string returns 'jsonlgz'");
            assert.strictEqual(checkFormat("JSONLGZ"), "jsonlgz", "case-insensitive 'JSONLGZ' returns 'jsonlgz'");
        });

        QUnit.test("Ingest.upload requires format and validates it", async function (assert) {
            const { Sdk, Format } = await import('../main/index.js');
            const { Ingest } = await import('../main/ingest/ingest.js');

            const fakeFile = new File([new Uint8Array([1, 2, 3])], "test.json.gz", { type: "application/gzip" });
            const mockServices = {
                apis: () => ({
                    ingest: () => ({
                        urlGet: async (req) => ({
                            ok: true,
                            status: 200,
                            parse: () => ({ ingest_id: "ing-123", uploads: ["http://storage.test/put"] }),
                        }),
                    }),
                }),
            };

            const ingest = new Ingest(mockServices);

            // Missing format in upload
            await assert.rejects(
                ingest.upload({
                    dataset: "ds",
                    table: "tb",
                    partitions: { s: "1" },
                    file: fakeFile,
                }),
                /format is required/,
                "upload without format rejects with TypeError"
            );

            // JSONL format in upload
            await assert.rejects(
                ingest.upload({
                    dataset: "ds",
                    table: "tb",
                    partitions: { s: "1" },
                    file: fakeFile,
                    format: Format.JSONL,
                }),
                /format 'jsonl' is not supported in sdkweb/,
                "upload with Format.JSONL rejects with unsupported error"
            );

            // Invalid format string
            await assert.rejects(
                ingest.upload({
                    dataset: "ds",
                    table: "tb",
                    partitions: { s: "1" },
                    file: fakeFile,
                    format: "invalid",
                }),
                /unknown format 'invalid'/,
                "upload with invalid format rejects with TypeError"
            );

            // Not a File object
            await assert.rejects(
                ingest.upload({
                    dataset: "ds",
                    table: "tb",
                    partitions: { s: "1" },
                    file: "not-a-file",
                    format: Format.JSONL_GZIP,
                }),
                /file must be a single File/,
                "upload with non-File rejects with TypeError"
            );
        });

        QUnit.test("Ingest.getUrl requires format and passes jsonlgz to API", async function (assert) {
            const { Format } = await import('../main/index.js');
            const { Ingest } = await import('../main/ingest/ingest.js');

            let recordedPayload = null;
            const mockServices = {
                apis: () => ({
                    ingest: () => ({
                        urlGet: async (req) => {
                            recordedPayload = req.payload;
                            return {
                                ok: true,
                                status: 200,
                                parse: () => ({ ingest_id: "ing-url-test", uploads: ["https://storage.test/upload/0"] }),
                            };
                        },
                    }),
                }),
            };

            const ingest = new Ingest(mockServices);

            // Missing format
            await assert.rejects(
                ingest.getUrl({
                    dataset: "ds",
                    table: "tb",
                    partitions: { s: "1" },
                }),
                /format is required/,
                "getUrl without format rejects"
            );

            // Valid format Format.JSONL_GZIP
            const res = await ingest.getUrl({
                dataset: "ds",
                table: "tb",
                partitions: { s: "1" },
                format: Format.JSONL_GZIP,
            });

            assert.strictEqual(res.ingestId, "ing-url-test", "returns ingestId");
            assert.strictEqual(res.url, "https://storage.test/upload/0", "returns primary url");
            assert.deepEqual(res.urls, ["https://storage.test/upload/0"], "returns urls list");
            assert.ok(recordedPayload, "API payload was recorded");
            assert.strictEqual(recordedPayload.format, "jsonlgz", "API received format 'jsonlgz'");
        });

    });

})(QUnit);
