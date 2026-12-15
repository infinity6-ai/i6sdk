((QUnit) => {

    QUnit.module("i6sdkweb infer", function (hooks) {

        // Test assets (gitignored): the test with the real model is skipped when they are not served
        const assets = {
            sqliteUrl: new URL('../main/infer/gen/sqlite.bin', location.href).href,
        }
        const base = { modelName: 'relevance-fashion-fbt', partitions: { store_id: 's1', version: 'v1' }, dataset: 'dectest', sessionId: 'sess-1', userId: 'user-1', eventApi: 'ingestStreamRelevanceFashionEvent' }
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
            apis: () => ({ ingestStreamRelevanceFashionEvent: async (req) => { events.push(req); return { ok: true, status: 200 } }, ...apis }),
        })

        hooks.beforeEach(async function () {
            const { Infer } = await import('../main/infer/infer.js');
            events = []
            infer = new Infer(stubServices(events))
        })

        QUnit.test("run validates its opts", async function (assert) {
            const ok = { ...base, params: cart, ...assets }
            await assertRejects(assert, infer.run(), /opts.modelName/)
            for (const key of ['modelName', 'dataset', 'sessionId', 'userId', 'eventApi']) {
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

            const opts = { ...base, params: cart, ...assets }
            const { results, rec_id } = await infer.run({ ...opts, limit: 5 })

            assert.strictEqual(results.length, 5, 'limit is honored')
            assert.strictEqual(events.length, 1, 'run sends the infer_pre_select event')
            assert.strictEqual(events[0].payload.data[0].infer_pre_select.payload.rec_id, rec_id, 'with the rec_id it returns')
            assert.true(results.every((r) => Array.isArray(r.skus) && r.skus.every((k) => typeof k.sku_id === 'string')), 'skus are {sku_id}')
            assert.true(results.every((r, i) => i === 0 || results[i - 1].rating >= r.rating), 'best rating first')
            await assertRejects(assert, infer.run({ ...opts, limit: 0 }), /opts.limit/)
        })

        QUnit.test("run and selectResults give serviceOptions to the api calls", async function (assert) {
            const serviceOptions = { bearerToken: 'tok-1' }
            const calls = []
            const services = stubServices([], {
                dszModelGet: async (req, opts) => { calls.push(['dszModelGet', opts]); return { ok: true, status: 200, parse: () => ({ urls: [] }) } },
                ingestStreamRelevanceFashionEvent: async (req, opts) => { calls.push(['event', opts]); return { ok: true, status: 200 } },
            })
            const { Infer } = await import('../main/infer/infer.js')

            await assertRejects(assert, new Infer(services).run({ ...base, params: cart, serviceOptions }), /no "sqlite.bin" file/)
            const opts = {
                dataset: 'dectest', modelName: 'relevance-fashion-fbt', partitions: { version: 'v1', store_id: 's1' }, eventApi: 'ingestStreamRelevanceFashionEvent', req: { input: cart },
                results: { results: [{ skus: [{ sku_id: '1' }], rating: 0.5 }] }, recId: 'rec-1', sessionId: 'sess-1', userId: 'user-1', serviceOptions,
            }
            await new Infer(services).selectResults(opts)
            assert.deepEqual(calls, [['dszModelGet', serviceOptions], ['event', serviceOptions]])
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
            assert.strictEqual(result.results.length, 20, 'default limit')
            assert.deepEqual(requests, [{
                params: { dataset: 'dectest', model_name: 'relevance-fashion-fbt' },
                payload: { model_version: 'v1', model_partitions: { store_id: 's1', version: 'v1' } },
            }])

            const noSqlite = stubServices([], { dszModelGet: async () => ({ ok: true, status: 200, parse: () => ({ urls: [] }) }) })
            await assertRejects(assert, new Infer(noSqlite).run({ ...base, params: cart }), /no "sqlite.bin" file/)
        })

        QUnit.test("selectResults returns the selection as is and sends payload as recshow", async function (assert) {
            const requests = []
            const services = { config: () => ({}), apis: () => ({ ingestStreamRelevanceFashionEvent: async (req) => {
                requests.push(req)
                return { ok: true, status: 200 }
            } }) }
            const { Infer } = await import('../main/infer/infer.js')
            const req = { input: { dataset: 'dectest' } }
            const results = { results: [{ skus: [{ sku_id: '1' }, { sku_id: '2' }], rating: 0.5 }, { skus: [{ sku_id: '1' }], rating: 0.8 }] }
            const selected = { results: [{ sku_id: '1', enriched: { name: 'shirt' } }] }
            const calls = []
            const opts = {
                dataset: 'dectest', modelName: 'relevance-fashion-fbt', partitions: { version: 'v1', store_id: 's1' }, eventApi: 'ingestStreamRelevanceFashionEvent',
                req, results, recId: 'rec-1', sessionId: 'sess-1', userId: 'user-1',
                selectResults: async (...args) => { calls.push(args); return selected },
            }

            assert.deepEqual(await new Infer(services).selectResults(opts),
                selected, 'returned as is')
            assert.deepEqual(calls, [[req, results]], 'selectResults gets req and results')
            assert.strictEqual(requests.length, 1)
            const sent = requests.map((r) => {
                assert.deepEqual(r.params, { dataset: 'dectest' })
                assert.strictEqual(r.payload.data.length, 1)
                const event = r.payload.data[0]
                assert.strictEqual(event.store_id, 's1')
                assert.deepEqual([event.session_id, event.user_id], ['sess-1', 'user-1'])
                assert.true(/^[0-9a-f-]{36}$/.test(event.id), 'id is a uuid')
                const kind = event.infer_pre_select ? 'infer_pre_select' : 'infer_post_select'
                assert.strictEqual(event[kind === 'infer_pre_select' ? 'infer_post_select' : 'infer_pre_select'], undefined, `${kind} only`)
                return [kind, event[kind]]
            })
            const rec = (payload) => ({ model: { id: 'relevance-fashion-fbt', version: 'v1' }, payload })
            assert.deepEqual(sent, [['infer_post_select', rec(selected)]], 'infer_post_select with selection payload')

            // Default: per result, the first sku not in the cart nor already picked, with the rating of that result
            const defaults = {
                ...opts, selectResults: undefined, req: { input: { dataset: 'dectest', skus: [{ sku_id: '1' }] } },
                results: { results: [
                    { skus: [{ sku_id: '1' }, { sku_id: '2' }], rating: 0.9 },
                    { skus: [{ sku_id: '2' }, { sku_id: '3' }], rating: 0.7 },
                    { skus: [{ sku_id: '1' }, { sku_id: '3' }], rating: 0.5 },
                ] },
            }
            assert.deepEqual(await new Infer(services).selectResults(defaults),
                { results: [{ sku_id: '2', rating: 0.9 }, { sku_id: '3', rating: 0.7 }] }, 'default skips the cart and duplicates')

            // Generic selection: works with arbitrary data without sku_id
            const genericSelected = { items: [{ id: 42, score: 0.99 }] }
            const genericRes = await new Infer(services).selectResults({
                ...opts,
                selectResults: async () => genericSelected,
            })
            assert.deepEqual(genericRes, genericSelected, 'arbitrary payload accepted')

            // Opt-out telemetry with eventApi: "none"
            const noEvents = []
            const noEventServices = { config: () => ({}), apis: () => ({ ingestStreamRelevanceFashionEvent: async (req) => { noEvents.push(req); return { ok: true, status: 200 } } }) }
            await new Infer(noEventServices).selectResults({ ...opts, eventApi: 'none' })
            assert.strictEqual(noEvents.length, 0, 'no events sent when eventApi is none')

            const returning = (ret) => ({ ...opts, selectResults: async () => ret })
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, selectResults: 'x' }), /opts.selectResults/)
            await assertRejects(assert, new Infer(services).selectResults(returning(undefined)), /must return a value/)
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, eventApi: undefined }), /opts.eventApi/)
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, eventApi: 'unknownApi' }), /unknown eventApi/)
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, recId: undefined }), /opts.recId/)
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, sessionId: undefined }), /sessionId and userId/)
            await assertRejects(assert, new Infer(services).selectResults({ ...opts, userId: undefined }), /sessionId and userId/)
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
    })

})(QUnit)
