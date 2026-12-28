((QUnit) => {

    QUnit.module("i6sdkweb", function () {

        QUnit.test("hello", async function (assert) {
            const { Sdk } = await import('../main/index.js')
            const sdk = new Sdk()
            assert.strictEqual(sdk.config().app, "default")
            const customSdk = new Sdk({ app: "my-app" })
            assert.strictEqual(customSdk.config().app, "my-app")
        });

        QUnit.test("setConfig overwrites the given keys at any time", async function (assert) {
            const { Sdk } = await import('../main/index.js')
            const sdk = new Sdk({ servUrls: { decsuite: 'http://a' } })
            const servUrls = sdk.config().servUrls
            assert.strictEqual(sdk.config().servUrls?.["decsuite"], 'http://a')
            assert.ok(servUrls, 'defaults are merged')
            sdk.setConfig({ servUrls: { ...sdk.config().servUrls, decsuite: 'http://x' } })
            assert.strictEqual(sdk.config().servUrls?.["decsuite"], 'http://x', 'given key is overwritten')
            assert.strictEqual(sdk.auth._services.config().servUrls?.["decsuite"], 'http://x', 'clients see the new config')
        });

        QUnit.test("warmupDataset validates its options", async function (assert) {
            const { Sdk } = await import('../main/index.js')
            const sdk = new Sdk()
            await assert.rejects(sdk.warmupDataset(), /opts.dataset/)
            await assert.rejects(sdk.warmupDataset({ dataset: 'd1' }), /opts.models/)
            await assert.rejects(sdk.warmupDataset({ dataset: 'd1', models: 'not-array' }), /opts.models/)
        });

        QUnit.test("warmupDataset executes with empty models array without TypeError", async function (assert) {
            const { Sdk } = await import('../main/index.js')
            const sdk = new Sdk()
            const res = await sdk.warmupDataset({ dataset: 'd1', models: [] })
            assert.deepEqual(res, [], "warmupDataset returns empty array")
        });

    });

})(QUnit)
