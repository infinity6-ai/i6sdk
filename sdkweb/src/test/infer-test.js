((QUnit) => {

    QUnit.module("i6sdkweb infer", function (hooks) {

        // Test assets (gitignored): the test with the real model is skipped when they are not served
        const assets = {
            sqliteUrl: new URL('../main/infer/gen/sqlite.bin', location.href).href,
        }
        const base = { modelName: 'relevance-fashion-fbt', partitions: { store_id: 's1', version: 'v1' }, dataset: 'dectest', sessionId: 'sess-1', userId: 'user-1', eventTable: 'relevance-fashion-infer-event-fbt' }
        const cart = { skus: [{ sku_id: '150' }, { sku_id: '77' }] }

        /** @type {import('../main/infer/infer.js').Infer} */
        let infer, events

        const assertRejects = async (assert, promise, message) => {
            try {
                await promise
                assert.ok(false, 'should have been rejected')
            } catch (e) {
                assert.true(e instanceof Error, 'is an Error')
                if (message) {
                    assert.true(message.test(e.message), `message ${e.message} matches ${message}`)
                }
            }
        }

        const stubServices = (events, apis = {}) => ({
            config: () => ({}),
            _invoker: () => ({
                invoke: async (req) => {
                    events.push(req)
                    return { status: 200, text: '{"ok":true}' }
                },
            }),
            apis: () => ({ ...apis }),
        })

        hooks.beforeEach(async function () {
            const { Infer } = await import('../main/infer/infer.js');
            events = []
            infer = new Infer(stubServices(events))
        })

        QUnit.test("run validates its opts", async function (assert) {
            const ok = { ...base, params: cart, ...assets }
            await assertRejects(assert, infer.run(), /opts.modelName/)
            for (const key of ['modelName', 'dataset']) {
                await assertRejects(assert, infer.run({ ...ok, [key]: '' }), new RegExp(`opts.${key}`))
            }
            for (const partitions of [undefined, 'x', ['a'], { store_id: 1 }]) {
                await assertRejects(assert, infer.run({ ...ok, partitions }), /opts.partitions/)
            }
        })

        QUnit.test("run reports an asset that cannot be downloaded", async function (assert) {
            const opts = { ...base, params: {}, sqliteUrl: new URL('nope.sqlite', location.href).href }
            await assertRejects(assert, infer.run(opts), /nope\.sqlite/)
        })

        QUnit.test("run with the real model", async function (assert) {
            if (!(await fetch(assets.sqliteUrl, { method: 'HEAD' })).ok) return assert.ok(true, 'skipped: no assets in src/infer/gen')

            const opts = { ...base, params: { ...cart, max_results: 5 }, ...assets }
            const { results, rec_id } = await infer.run(opts)

            assert.strictEqual(results.length, 5, 'max_results is honored')
            assert.ok(rec_id, 'returns rec_id')
            assert.true(results.every((r) => Array.isArray(r.skus) && r.skus.every((k) => typeof k.sku_id === 'string')), 'skus are {sku_id}')
            assert.true(results.every((r, i) => i === 0 || results[i - 1].rating >= r.rating), 'best rating first')
        })

        QUnit.test("run and selectResults give serviceOptions to the api calls", async function (assert) {
            const serviceOptions = { bearerToken: 'tok-1' }
            const calls = []
            const services = stubServices([], {
                dszModelGet: async (req, opts) => { calls.push(['dszModelGet', opts]); return { ok: true, status: 200, parse: () => ({ urls: [] }) } },
            })
            services._invoker = () => ({
                invoke: async (req) => {
                    calls.push(['event', req.opts])
                    return { status: 200, text: '{"ok":true}' }
                },
            })
            const { Infer } = await import('../main/infer/infer.js')

            await assertRejects(assert, new Infer(services).run({ ...base, params: cart, serviceOptions }), /no "sqlite.bin" file/)
            const opts = {
                dataset: 'dectest', modelName: 'relevance-fashion-fbt', partitions: { version: 'v1', store_id: 's1' }, eventTable: 'relevance-fashion-infer-event-fbt', req: { input: cart },
                results: { results: [{ skus: [{ sku_id: '1' }], rating: 0.5 }] }, recId: 'rec-1', sessionId: 'sess-1', userId: 'user-1', serviceOptions,
            }
            await new Infer(services).selectResults(opts)
            assert.strictEqual(calls[0][0], 'dszModelGet')
            assert.strictEqual(calls[0][1], serviceOptions)
            assert.strictEqual(calls[1][0], 'event')
            assert.strictEqual(calls[1][1].bearerToken, 'tok-1')
        })

        QUnit.test("run finds the model files with the model api", async function (assert) {
            if (!(await fetch(assets.sqliteUrl, { method: 'HEAD' })).ok) return assert.ok(true, 'skipped: no assets in src/infer/gen')

            const requests = []
            const services = stubServices([], { dszModelGet: async (req) => {
                requests.push(req)
                return { ok: true, status: 200, parse: () => ({ urls: [{ name: 'sqlite.bin', url: assets.sqliteUrl }] }) }
            } })
            const { Infer } = await import('../main/infer/infer.js')

            const result = await new Infer(services).run({ ...base, params: cart })
            assert.ok(result.results, 'returns results')
            assert.deepEqual(requests, [{
                params: { dataset: 'dectest', model_name: 'relevance-fashion-fbt' },
                payload: { model_version: 'v1', model_partitions: { store_id: 's1', version: 'v1' } },
            }])

            const noSqlite = stubServices([], { dszModelGet: async () => ({ ok: true, status: 200, parse: () => ({ urls: [] }) }) })
            await assertRejects(assert, new Infer(noSqlite).run({ ...base, params: cart }), /no "sqlite.bin" file/)
        })

        QUnit.test("selectResults returns the selection as is and sends unified table event", async function (assert) {
            const requests = []
            const services = {
                config: () => ({}),
                _invoker: () => ({
                    invoke: async (req) => {
                        requests.push(req)
                        return { status: 200, text: '{"ok":true}' }
                    },
                }),
                apis: () => ({}),
            }
            const { Infer } = await import('../main/infer/infer.js')
            const req = { input: { dataset: 'dectest' } }
            const results = { results: [{ skus: [{ sku_id: '1' }, { sku_id: '2' }], rating: 0.5 }, { skus: [{ sku_id: '1' }], rating: 0.8 }] }
            const selected = { results: [{ sku_id: '1', enriched: { name: 'shirt' } }] }
            const calls = []
            const opts = {
                dataset: 'dectest', modelName: 'relevance-fashion-fbt', partitions: { version: 'v1', store_id: 's1' }, eventTable: 'relevance-fashion-infer-event-fbt',
                req, results, recId: 'rec-1', sessionId: 'sess-1', userId: 'user-1',
                selectResults: async (...args) => { calls.push(args); return selected },
            }

            const expected = {
                pre_select: results,
                post_select: selected,
                rec_id: 'rec-1',
            }

            assert.deepEqual(await new Infer(services).selectResults(opts),
                expected, 'returned dual envelope')
            assert.deepEqual(calls, [[req, results]], 'selectResults gets req and results')
            assert.strictEqual(requests.length, 1)
            assert.strictEqual(requests[0].path, '/api/ingest/dataset/dectest/stream/relevance-fashion-infer-event-fbt')
            const event = requests[0].json.data[0]
            assert.strictEqual(event.store_id, 's1')
            assert.strictEqual(event.rec_id, 'rec-1')
            assert.deepEqual(event.pre_select, results)
            assert.deepEqual(event.post_select, selected)
            assert.true(/^[0-9a-f-]{36}$/.test(event.id), 'id is a uuid')

            // Default: json copy matching sdkgo
            const defaults = {
                ...opts, selectResults: undefined, req: { input: { dataset: 'dectest', skus: [{ sku_id: '1' }] } },
                results: { results: [
                    { skus: [{ sku_id: '1' }, { sku_id: '2' }], rating: 0.9 },
                    { skus: [{ sku_id: '2' }, { sku_id: '3' }], rating: 0.7 },
                    { skus: [{ sku_id: '1' }, { sku_id: '3' }], rating: 0.5 },
                ] },
            }
            const expectedDefaults = {
                pre_select: defaults.results,
                post_select: defaults.results,
                rec_id: 'rec-1',
            }
            assert.deepEqual(await new Infer(services).selectResults(defaults),
                expectedDefaults, 'default is json copy matching sdkgo in dual envelope')

            // Generic selection: works with arbitrary data without sku_id
            const genericSelected = { items: [{ id: 42, score: 0.99 }] }
            const genericRes = await new Infer(services).selectResults({
                ...opts,
                selectResults: async () => genericSelected,
            })
            const expectedGeneric = {
                pre_select: results,
                post_select: genericSelected,
                rec_id: 'rec-1',
            }
            assert.deepEqual(genericRes, expectedGeneric, 'arbitrary payload accepted in dual envelope')

            // Opt-out telemetry with eventTable: "none"
            const noEvents = []
            const noEventServices = {
                config: () => ({}),
                _invoker: () => ({
                    invoke: async (req) => {
                        noEvents.push(req)
                        return { status: 200, text: '{"ok":true}' }
                    },
                }),
                apis: () => ({}),
            }
            await new Infer(noEventServices).selectResults({ ...opts, eventTable: 'none' })
            assert.strictEqual(noEvents.length, 0, 'no events sent when eventTable is none')

            await new Infer(noEventServices).selectResults({ ...opts, eventTable: undefined })
            assert.strictEqual(noEvents.length, 0, 'no events sent when eventTable is omitted')

            const returning = (ret) => ({ ...opts, selectResults: async () => ret })
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, selectResults: 'x' }), /opts.selectResults/)
            await assertRejects(assert, new Infer(services).selectResults(returning(undefined)), /must return a value/)
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, recId: undefined }), /opts.recId/)
        })

        QUnit.test("update validates its opts", async function (assert) {
            await assertRejects(assert, infer.update(), /opts.modelName/)
            for (const key of ['modelName', 'dataset']) {
                await assertRejects(assert, infer.update({ ...base, [key]: '' }), new RegExp(`opts.${key}`))
            }
            for (const partitions of [undefined, 'x', ['a'], { store_id: 1 }]) {
                await assertRejects(assert, infer.update({ ...base, partitions }), /opts.partitions/)
            }
        })

        QUnit.test("update preloads asset and deduplicates in flight", async function (assert) {
            if (!(await fetch(assets.sqliteUrl, { method: 'HEAD' })).ok) return assert.ok(true, 'skipped: no assets in src/infer/gen')

            const opts = { ...base, ...assets }
            const [ref1, ref2] = await Promise.all([
                infer.update(opts),
                infer.update(opts)
            ])
            assert.deepEqual(ref1, ref2)
            assert.strictEqual(ref1.name, 'infer-relevance-fashion-fbt-store_id%3Ds1-version%3Dv1-sqlite')
            assert.deepEqual(await fs.get({ name: ref1.name }), ref1)
        })

        QUnit.test("update skips if called faster than 5 minutes", async function (assert) {
            if (!(await fetch(assets.sqliteUrl, { method: 'HEAD' })).ok) return assert.ok(true, 'skipped: no assets in src/infer/gen')

            const opts = { ...base, ...assets }
            const ref1 = await infer.update(opts)

            // Second call right after should be a noop and return cached immediately
            const ref2 = await infer.update(opts)
            assert.deepEqual(ref2, ref1)
        })

        QUnit.test("run hydrates statecache and selectResults reconciles cache writes", async function (assert) {
            const { Infer } = await import('../main/infer/infer.js')
            const capturedUpdates = []
            const SQL = await (await import('sql.js')).default({ locateFile: (file) => 'https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/' + file })

            // Model database with cache-read and cache-write
            const modelDb = new SQL.Database()
            modelDb.run('CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);')
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-cache-read',
                'SELECT \'[{"name":"unavailable-skus"}]\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-input',
                'SELECT \'{"tensor":[1.0]}\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-output',
                'SELECT json_object(\'candidates\', json_array(json_object(\'sku_id\', \'sku-1\'))) AS ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = \'sku-1\');'
            ])
            // deletes reads the TEMP table _hydrateCaches made: it only works on the inference's connection
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-cache-write',
                'SELECT json_object(\'updates\', json_array(json_object(\'name\', \'unavailable-skus\', \'puts\', json_array(json_object(\'id\', \'sku-out\')), \'deletes\', json((SELECT json_group_array(id) FROM statecache_unavailable_skus))))) AS ret WHERE ?1 IS NOT NULL;'
            ])
            const modelBytes = modelDb.export()
            modelDb.close()

            // Cache database with blocked sku
            const cacheDb = new SQL.Database()
            cacheDb.run('CREATE TABLE statecache (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT);')
            cacheDb.run("INSERT INTO statecache VALUES ('sku-blocked', NULL, 12345, '{}');")
            const cacheBytes = cacheDb.export()
            cacheDb.close()

            const mockServices = stubServices([], {
                tfzModelPredict: async () => ({
                    ok: true,
                    status: 200,
                    parse: () => ({ outputs: JSON.stringify({ score: 0.9 }) })
                }),
                statecache: () => ({
                    update: async (req) => {
                        capturedUpdates.push(req)
                        return { ok: true, status: 200 }
                    }
                }),
            })
            // Services.statecache is a getter (2026-12-28): an object, not a function
            mockServices.statecache = {
                open: async () => {
                    const db = new SQL.Database(cacheBytes)
                    return {
                        query: async ({ query }) => {
                            const stmt = db.prepare(query)
                            const rows = []
                            while (stmt.step()) rows.push(stmt.getAsObject())
                            stmt.free()
                            return rows
                        },
                        close: async () => { db.close() }
                    }
                }
            }

            const testInfer = new Infer(mockServices)
            let opened = 0
            testInfer.open = async () => {
                opened++
                const db = new SQL.Database(modelBytes)
                const { SqliteConn } = await import('../main/internal/sqlitez/sqlitez.js')
                return new SqliteConn(db)
            }

            const res = await testInfer.run({
                dataset: 'dectest',
                modelName: 'test-model',
                partitions: { store_id: '1', version: 'v1' },
                params: { cart: [] }
            })

            assert.ok(res.candidates, 'output query returned candidates')
            assert.strictEqual(res.candidates[0].sku_id, 'sku-1')

            await testInfer.selectResults({
                dataset: 'dectest',
                modelName: 'test-model',
                partitions: { store_id: '1', version: 'v1' },
                params: { cart: [] },
                eventTable: 'relevance-fashion-infer-event-fbt',
                req: {},
                results: res,
                recId: res.rec_id,
                selectResults: async () => ({ selected_sku_ids: ['sku-1'] })
            })

            await new Promise(r => setTimeout(r, 50))

            assert.strictEqual(capturedUpdates.length, 1, 'statecache update was dispatched')
            assert.strictEqual(capturedUpdates[0].params.name, 'unavailable-skus')
            assert.deepEqual(capturedUpdates[0].payload.puts, [{ id: 'sku-out' }])
            assert.deepEqual(capturedUpdates[0].payload.deletes, ['sku-blocked'])
            assert.strictEqual(opened, 1, 'run and the cache write share one connection')
        })

        QUnit.test("run hydrates statecache when services.statecache is a property (standard Services getter)", async function (assert) {
            const { Infer } = await import('../main/infer/infer.js')
            const SQL = await (await import('sql.js')).default({ locateFile: (file) => 'https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/' + file })

            const modelDb = new SQL.Database()
            modelDb.run('CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);')
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-cache-read',
                'SELECT \'[{"name":"unavailable-skus"}]\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-input',
                'SELECT \'{"tensor":[1.0]}\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-model-output',
                'SELECT json_object(\'candidates\', json_array(json_object(\'sku_id\', \'sku-1\'))) AS ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = \'sku-1\');'
            ])
            const modelBytes = modelDb.export()
            modelDb.close()

            const cacheDb = new SQL.Database()
            cacheDb.run('CREATE TABLE statecache (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT);')
            cacheDb.run("INSERT INTO statecache VALUES ('sku-blocked', NULL, 12345, '{}');")
            const cacheBytes = cacheDb.export()
            cacheDb.close()

            const mockServices = stubServices([], {
                tfzModelPredict: async () => ({
                    ok: true,
                    status: 200,
                    parse: () => ({ outputs: JSON.stringify({ score: 0.9 }) })
                }),
            })
            // services.statecache is an object instance (getter property), NOT a function
            mockServices.statecache = {
                open: async () => {
                    const db = new SQL.Database(cacheBytes)
                    return {
                        query: async ({ query }) => {
                            const stmt = db.prepare(query)
                            const rows = []
                            while (stmt.step()) rows.push(stmt.getAsObject())
                            stmt.free()
                            return rows
                        },
                        close: async () => { db.close() }
                    }
                }
            }

            const testInfer = new Infer(mockServices)
            testInfer.open = async () => {
                const db = new SQL.Database(modelBytes)
                const { SqliteConn } = await import('../main/internal/sqlitez/sqlitez.js')
                return new SqliteConn(db)
            }

            const res = await testInfer.run({
                dataset: 'dectest',
                modelName: 'test-model',
                partitions: { store_id: '1', version: 'v1' },
                params: { cart: [] }
            })

            assert.ok(res.candidates, 'output query returned candidates')
            assert.strictEqual(res.candidates[0].sku_id, 'sku-1')
        })

        QUnit.test("run gracefully degrades with empty temp table when statecache download fails", async function (assert) {
            const { Infer } = await import('../main/infer/infer.js')
            const SQL = await (await import('sql.js')).default({ locateFile: (file) => 'https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/' + file })

            // Model database requiring statecache_unavailable_skus in output query
            const modelDb = new SQL.Database()
            modelDb.run('CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);')
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-fail-cache-read',
                'SELECT \'[{"name":"unavailable-skus"}]\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-fail-input',
                'SELECT \'{"tensor":[1.0]}\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-fail-output',
                'SELECT json_object(\'candidates\', json_array(json_object(\'sku_id\', \'sku-fallback\'))) AS ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = \'sku-fallback\');'
            ])
            const modelBytes = modelDb.export()
            modelDb.close()

            const mockServices = stubServices([], {
                tfzModelPredict: async () => ({
                    ok: true,
                    status: 200,
                    parse: () => ({ outputs: JSON.stringify({ score: 0.8 }) })
                }),
            })
            mockServices.statecache = () => ({
                open: async () => {
                    throw new Error("HTTP 401 Unauthorized: dataset token missing")
                }
            })

            const testInfer = new Infer(mockServices)
            testInfer.open = async () => {
                const db = new SQL.Database(modelBytes)
                const { SqliteConn } = await import('../main/internal/sqlitez/sqlitez.js')
                return new SqliteConn(db)
            }

            // Run should NOT throw "no such table: statecache_unavailable_skus"
            const res = await testInfer.run({
                dataset: 'dectest',
                modelName: 'test-fail',
                partitions: { store_id: '1', version: 'v1' },
                params: { cart: [] }
            })

            assert.ok(res.candidates, 'output query executed successfully against empty temp table')
            assert.strictEqual(res.candidates[0].sku_id, 'sku-fallback')
        })

        QUnit.test("run passes serviceOptions and statecacheUrls to statecache open", async function (assert) {
            const { Infer } = await import('../main/infer/infer.js')
            const SQL = await (await import('sql.js')).default({ locateFile: (file) => 'https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/' + file })

            const modelDb = new SQL.Database()
            modelDb.run('CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);')
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-opts-cache-read',
                'SELECT \'[{"name":"promo-skus"}]\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-opts-input',
                'SELECT \'{"tensor":[1.0]}\' AS ret WHERE ?1 IS NOT NULL;'
            ])
            modelDb.run('INSERT INTO namedqueries VALUES (?, ?);', [
                'test-opts-output',
                'SELECT json_object(\'candidates\', json_array(json_object(\'sku_id\', \'sku-promo\'))) AS ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL;'
            ])
            const modelBytes = modelDb.export()
            modelDb.close()

            let capturedOpenOpts = null
            const mockServices = stubServices([], {
                tfzModelPredict: async () => ({
                    ok: true,
                    status: 200,
                    parse: () => ({ outputs: JSON.stringify({ score: 1.0 }) })
                }),
            })
            mockServices.statecache = () => ({
                open: async (opts) => {
                    capturedOpenOpts = opts
                    const db = new SQL.Database()
                    db.run('CREATE TABLE statecache (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT);')
                    return {
                        query: async () => [],
                        close: async () => { db.close() }
                    }
                }
            })

            const testInfer = new Infer(mockServices)
            testInfer.open = async () => {
                const db = new SQL.Database(modelBytes)
                const { SqliteConn } = await import('../main/internal/sqlitez/sqlitez.js')
                return new SqliteConn(db)
            }

            const customFetcher = async () => new Response(null, { status: 200 })
            await testInfer.run({
                dataset: 'dectest',
                modelName: 'test-opts',
                partitions: { store_id: '1', version: 'v1' },
                params: { cart: [] },
                statecacheUrls: { 'promo-skus': 'https://signed.url/promo.bin' },
                serviceOptions: { fetcher: customFetcher }
            })

            assert.ok(capturedOpenOpts, 'statecache.open was called')
            assert.strictEqual(capturedOpenOpts.name, 'promo-skus')
            assert.strictEqual(capturedOpenOpts.sqliteUrl, 'https://signed.url/promo.bin')
            assert.strictEqual(capturedOpenOpts.serviceOptions?.fetcher, customFetcher)
        })
    })

})(QUnit)
