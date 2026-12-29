((QUnit) => {

    QUnit.module("i6sdkweb statecache", function (hooks) {

        const sqlJsWasmUrl = 'https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/'
        const sqliteUrl = 'https://statecache.test/sqlite.bin'

        let Sdk, defaultConfig
        let realFetch
        let etag
        let sqliteBytes
        let receivedHeaders

        /** Builds a sample sqlite database with cache_data table. */
        const buildSqlite = async () => {
            const SQL = await (await import('sql.js')).default({ locateFile: (file) => sqlJsWasmUrl + file })
            const db = new SQL.Database()
            db.run('CREATE TABLE cache_data (id INTEGER PRIMARY KEY, val TEXT);')
            db.run("INSERT INTO cache_data VALUES (1, 'web_val_999');")
            const bytes = db.export()
            db.close()
            return bytes
        }

        hooks.beforeEach(async function () {
            ({ Sdk, defaultConfig } = await import('../main/index.js'));
            const { fs } = await import('../main/internal/fs/fs.js')
            await fs.clean()
            await (await navigator.storage.getDirectory()).removeEntry('i6', { recursive: true }).catch(() => { })

            etag = '"sc-etag-web"'
            sqliteBytes = await buildSqlite()
            receivedHeaders = []
            realFetch = globalThis.fetch
            globalThis.fetch = async (url, init) => {
                if (typeof url === 'string' && url.includes('statecache.test')) {
                    const method = init?.method ?? 'GET'
                    receivedHeaders.push({
                        method,
                        auth: init?.headers?.Authorization || (typeof init?.headers?.get === 'function' && init.headers.get('Authorization'))
                    })
                    const headers = { etag }
                    return method === 'HEAD' ? new Response(null, { headers }) : new Response(sqliteBytes, { headers })
                }
                return realFetch(url, init)
            }
        })

        hooks.afterEach(function () {
            globalThis.fetch = realFetch
        })

        QUnit.test("validates required options", async function (assert) {
            const sdk = new Sdk(defaultConfig())
            const sc = sdk.statecache

            await assert.rejects(sc.path(), /options are required/)
            await assert.rejects(sc.path({ name: 'test', storeId: '1' }), /dataset is required/)
            await assert.rejects(sc.path({ dataset: 'orders', storeId: '1' }), /name is required/)
            await assert.rejects(sc.path({ dataset: 'orders', name: 'test' }), /storeId is required/)
        })

        QUnit.test("downloads and opens statecache sqlite with custom URL", async function (assert) {
            const sdk = new Sdk(defaultConfig())
            const sc = sdk.statecache

            const conn = await sc.open({
                dataset: 'orders',
                name: 'testobj',
                storeId: '42',
                sqliteUrl,
            })

            assert.ok(conn, "sqlite connection opened")
            try {
                const rows = await conn.query({ query: "SELECT val FROM cache_data WHERE id = 1;" })
                assert.strictEqual(rows.length, 1)
                assert.strictEqual(rows[0].val, 'web_val_999')
            } finally {
                await conn.close()
            }
        })

        QUnit.test("downloads statecache sqlite using config.fetcher", async function (assert) {
            let customFetcherCalls = []
            const customFetcher = async (url, init) => {
                customFetcherCalls.push({ url, method: init?.method ?? 'GET' })
                const headers = { etag: '"custom-etag"' }
                return init?.method === 'HEAD' ? new Response(null, { headers }) : new Response(sqliteBytes, { headers })
            }

            const cfg = { ...defaultConfig(), fetcher: customFetcher }
            const sdk = new Sdk(cfg)
            const sc = sdk.statecache

            const conn = await sc.open({
                dataset: 'orders',
                name: 'fetcher_cfg_test',
                storeId: '42',
            })

            assert.ok(conn, "sqlite connection opened via config.fetcher")
            assert.ok(customFetcherCalls.length >= 2, "custom fetcher was called for HEAD and GET")
            assert.ok(customFetcherCalls.some(c => c.method === 'HEAD'), "HEAD request intercepted")
            assert.ok(customFetcherCalls.some(c => c.method === 'GET'), "GET request intercepted")

            try {
                const rows = await conn.query({ query: "SELECT val FROM cache_data WHERE id = 1;" })
                assert.strictEqual(rows.length, 1)
                assert.strictEqual(rows[0].val, 'web_val_999')
            } finally {
                await conn.close()
            }
        })

        QUnit.test("downloads statecache sqlite using serviceOptions.fetcher override", async function (assert) {
            let reqFetcherCalls = []
            const reqFetcher = async (url, init) => {
                reqFetcherCalls.push({ url, method: init?.method ?? 'GET' })
                const headers = { etag: '"service-opt-etag"' }
                return init?.method === 'HEAD' ? new Response(null, { headers }) : new Response(sqliteBytes, { headers })
            }

            const sdk = new Sdk(defaultConfig())
            const sc = sdk.statecache

            const conn = await sc.open({
                dataset: 'orders',
                name: 'fetcher_opt_test',
                storeId: '42',
                serviceOptions: { fetcher: reqFetcher },
            })

            assert.ok(conn, "sqlite connection opened via serviceOptions.fetcher")
            assert.ok(reqFetcherCalls.length >= 2, "serviceOptions fetcher intercepted calls")

            try {
                const rows = await conn.query({ query: "SELECT val FROM cache_data WHERE id = 1;" })
                assert.strictEqual(rows.length, 1)
                assert.strictEqual(rows[0].val, 'web_val_999')
            } finally {
                await conn.close()
            }
        })

    })

})(QUnit);
