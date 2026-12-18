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

            // Internal runtime engine clients (private)
            assert.ok(typeof sdk._infer === 'function', "sdk._infer is callable")
            assert.ok(typeof sdk._dash === 'function', "sdk._dash is callable")
            assert.ok(typeof sdk._invoker === 'function', "sdk._invoker is callable")
            assert.ok(sdk._infer(), "sdk._infer() returns infer client")
            assert.ok(sdk._dash(), "sdk._dash() returns dash client")
            assert.ok(sdk._invoker(), "sdk._invoker() returns invoker client")

            // Public platform services
            assert.ok(typeof sdk.ingest === 'function', "sdk.ingest is callable")
            assert.ok(typeof sdk.tokens === 'function', "sdk.tokens is callable")
            assert.ok(typeof sdk.auth === 'function', "sdk.auth is callable")
            assert.ok(sdk.ingest(), "sdk.ingest() returns ingest client")
            assert.ok(sdk.tokens(), "sdk.tokens() returns tokens client")
            assert.ok(sdk.auth(), "sdk.auth() returns auth client")

            // Raw APIs escape hatch
            assert.ok(sdk.apis, "sdk.apis is available")
            assert.ok(sdk.apis.user, "sdk.apis.user is available")
            assert.ok(sdk.apis.dataset, "sdk.apis.dataset is available")
            assert.ok(sdk.apis.ingest, "sdk.apis.ingest is available")
            assert.ok(sdk.apis.pipe, "sdk.apis.pipe is available")
            assert.ok(sdk.apis.tf, "sdk.apis.tf is available")

            // Product workflows (strictly under sdk.product: One Operation, One Path)
            assert.strictEqual(sdk.funcs, undefined, "sdk.funcs is removed")
            assert.strictEqual(sdk.relevance, undefined, "sdk.relevance root alias is removed")
            assert.strictEqual(sdk.cache, undefined, "sdk.cache root alias is removed")
            assert.strictEqual(sdk.infer, undefined, "sdk.infer root alias is removed")
            assert.strictEqual(sdk.dash, undefined, "sdk.dash root alias is removed")
            assert.ok(sdk.product, "sdk.product is available")
            assert.ok(sdk.product.relevance, "sdk.product.relevance is available")
            assert.ok(typeof sdk.product.relevance.fashionFbtV1 === 'function', "product.relevance.fashionFbtV1 is callable")
            assert.ok(typeof sdk.product.relevance.fashionDashFunnelV1 === 'function', "product.relevance.fashionDashFunnelV1 is callable")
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

        QUnit.test("Sdk.api retrieves API endpoint by string ID matching sdkgo", function (assert) {
            const sdk = new Sdk(defaultConfig())

            // 1. Kebab-case API spec ID
            const apiFn1 = sdk.api("user-auth-me-get")
            assert.strictEqual(typeof apiFn1, "function", "kebab-case resolves")

            // 2. CamelCase API spec ID
            const apiFn2 = sdk.api("userAuthMeGet")
            assert.strictEqual(typeof apiFn2, "function", "camelCase resolves")

            // 3. Snake_case API spec ID
            const apiFn3 = sdk.api("user_auth_me_get")
            assert.strictEqual(typeof apiFn3, "function", "snake_case resolves")

            // 4. Dot-notation (e.g. 'user.authMeGet')
            const apiFn4 = sdk.api("user.authMeGet")
            assert.strictEqual(typeof apiFn4, "function", "dot-notation resolves")

            // 5. Non-existent API throws
            assert.throws(() => sdk.api("non-existent-api"), /api not found/)
        })

        QUnit.test("Sdk exposes lowlevel cache management client and supports wipe", async function (assert) {
            const sdk = new Sdk(defaultConfig())
            assert.ok(typeof sdk.lowlevel.cache === 'function', "sdk.lowlevel.cache is a function")
            const cache = sdk.lowlevel.cache()
            assert.ok(cache, "sdk.lowlevel.cache() returns cache client")
            assert.strictEqual(typeof cache.wipe, "function", "cache.wipe is a function")

            // Calling wipe does not throw
            await cache.wipe()
            assert.ok(true, "cache.wipe() executed without error")
        })

        QUnit.test("window.I6Sdk is exposed globally and window.Sdk is not polluted", async function (assert) {
            const { I6Sdk } = await import('../main/index.js')
            assert.strictEqual(I6Sdk, Sdk, "I6Sdk alias exported from index.js")
            assert.strictEqual(window.I6Sdk, Sdk, "window.I6Sdk exposes Sdk")
            assert.ok(window.I6Sdk.Resp, "window.I6Sdk.Resp is attached")
            assert.ok(window.I6Sdk.bitmapz, "window.I6Sdk.bitmapz is attached")
            assert.ok(window.I6Sdk.Grants, "window.I6Sdk.Grants is attached")
            assert.strictEqual(window.Sdk, undefined, "window.Sdk is undefined to avoid global scope pollution")
        })
    })

})(window.QUnit)
