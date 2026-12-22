((QUnit) => {

    QUnit.module("i6sdkweb Lowlevel service container", function (hooks) {

        let Sdk, defaultConfig, Lowlevel

        hooks.beforeEach(async function () {
            ({ Sdk, defaultConfig, Lowlevel } = await import('../main/index.js'))
        })

        QUnit.test("Lowlevel service container exposes low-level engines", function (assert) {
            const sdk = new Sdk(defaultConfig())
            assert.ok(sdk.lowlevel, "sdk.lowlevel property is available")
            assert.ok(typeof sdk.lowlevel.infer === 'function', "lowlevel.infer is callable")
            assert.ok(typeof sdk.lowlevel.dash === 'function', "lowlevel.dash is callable")
            assert.ok(typeof sdk.lowlevel.downloader === 'function', "lowlevel.downloader is callable")
            assert.ok(typeof sdk.lowlevel.fs === 'function', "lowlevel.fs is callable")
            assert.ok(typeof sdk.lowlevel.cache === 'function', "lowlevel.cache is callable")
            assert.ok(typeof sdk.lowlevel.statecache === 'function', "lowlevel.statecache is callable")

            assert.ok(sdk.lowlevel.infer(), "lowlevel.infer() returns infer client")
            assert.ok(sdk.lowlevel.dash(), "lowlevel.dash() returns dash client")
            assert.ok(sdk.lowlevel.downloader(), "lowlevel.downloader() returns downloader")
            assert.ok(sdk.lowlevel.fs(), "lowlevel.fs() returns fs")
            assert.ok(sdk.lowlevel.cache(), "lowlevel.cache() returns cache")
            assert.ok(sdk.lowlevel.statecache(), "lowlevel.statecache() returns statecache")
            assert.ok(sdk.statecache, "sdk.statecache is available")
        })
    })

})(QUnit);
