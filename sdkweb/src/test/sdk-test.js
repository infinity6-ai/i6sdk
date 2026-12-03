((QUnit) => {

    QUnit.module("i6sdkweb Sdk root container & presets", function (hooks) {

        let Sdk, defaultConfig, sandboxConfig, stagingConfig

        hooks.beforeEach(async function () {
            ({ Sdk, defaultConfig, sandboxConfig, stagingConfig } = await import('../main/index.js'))
        })

        QUnit.test("configuration presets provide correct service URLs", function (assert) {
            const def = defaultConfig()
            assert.ok(def.urls, "defaultConfig has urls")
            assert.strictEqual(def.urls.decsuite, "https://decsuite.app.rs.infinity6.ai")
            assert.strictEqual(def.urls.tfinfer, "https://tfinfer.app.lb.infinity6.ai")
            assert.strictEqual(def.urls.userz, "https://userz.app.rs.infinity6.ai")

            const sbx = sandboxConfig()
            assert.strictEqual(sbx.urls.decsuite, "https://decsuite.sandbox.rs.infinity6.ai")

            const stg = stagingConfig()
            assert.strictEqual(stg.urls.tfinfer, "https://tfinfer.staging.lb.infinity6.ai")
        })

        QUnit.test("Sdk root container exposes functional groups", function (assert) {
            const sdk = new Sdk(defaultConfig())
            assert.ok(sdk, "Sdk instance created")

            // Core runtime engine capability groups
            assert.ok(typeof sdk.infer === 'function', "sdk.infer is callable")
            assert.ok(typeof sdk.dash === 'function', "sdk.dash is callable")
            assert.ok(typeof sdk.ingest === 'function', "sdk.ingest is callable")
            assert.ok(typeof sdk.tokens === 'function', "sdk.tokens is callable")

            assert.ok(sdk.infer(), "sdk.infer() returns infer client")
            assert.ok(sdk.dash(), "sdk.dash() returns dash client")
            assert.ok(sdk.ingest(), "sdk.ingest() returns ingest client")
            assert.ok(sdk.tokens(), "sdk.tokens() returns tokens client")

            // Raw APIs escape hatch
            assert.ok(sdk.apis, "sdk.apis is available")
            assert.ok(sdk.apis.user, "sdk.apis.user is available")
            assert.ok(sdk.apis.dataset, "sdk.apis.dataset is available")
            assert.ok(sdk.apis.ingest, "sdk.apis.ingest is available")
            assert.ok(sdk.apis.pipe, "sdk.apis.pipe is available")
            assert.ok(sdk.apis.tf, "sdk.apis.tf is available")

            // Product workflows (relevance)
            assert.ok(sdk.funcs, "sdk.funcs is available")
            assert.ok(sdk.relevance, "sdk.relevance is available directly on Sdk")
            assert.ok(typeof sdk.relevance.fashionFbtV1 === 'function', "fashionFbtV1 is callable")
            assert.ok(typeof sdk.relevance.fashionDashFunnelV1 === 'function', "fashionDashFunnelV1 is callable")
        })

        QUnit.test("Sdk normalizes SdkConfig.urls to internal servUrls", function (assert) {
            const sdk = new Sdk({
                urls: {
                    decsuite: "https://custom-dec.test",
                    tfinfer: "https://custom-tf.test",
                    userz: "https://custom-user.test",
                }
            })
            const cfg = sdk.config()
            assert.strictEqual(cfg.servUrls.decsuite, "https://custom-dec.test")
            assert.strictEqual(cfg.servUrls.tfinfer, "https://custom-tf.test")
            assert.strictEqual(cfg.servUrls.userz, "https://custom-user.test")
            assert.strictEqual(cfg.userzUrl, "https://custom-user.test")
        })
    })

})(window.QUnit)
