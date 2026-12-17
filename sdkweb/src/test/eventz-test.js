((QUnit) => {
    QUnit.module("i6sdkweb eventz", function (hooks) {
        let Emitter, events, services

        hooks.beforeEach(async function () {
            ({ Emitter } = await import('../main/internal/eventz/eventz.js'))
            events = []
            services = {
                _invoker: () => ({
                    invoke: async (req) => {
                        events.push(req)
                        return { status: 200, headers: {}, text: '{"ok":true}' }
                    },
                }),
            }
        })

        QUnit.test("emitTableEvent sends unified record to dataset stream path", async function (assert) {
            const emitter = new Emitter(services)
            const record = {
                id: 'evt-1',
                rec_id: 'rec-1',
                dataset: 'dectest',
                store_id: 's1',
                model_id: 'relevance-fashion-fbt',
                pre_select: { results: [] },
                post_select: { selected: ['sku-1'] },
            }

            await emitter.emitTableEvent('relevance-fashion-infer-event-fbt', record)
            assert.strictEqual(events.length, 1)
            assert.strictEqual(events[0].method, 'POST')
            assert.strictEqual(events[0].path, '/api/ingest/dataset/dectest/stream/relevance-fashion-infer-event-fbt')
            assert.deepEqual(events[0].json, { data: [record] })
            assert.strictEqual(events[0].opts.labels.token_types, 'dataset')
        })

        QUnit.test("emitTableEvent ignores empty or none eventTable", async function (assert) {
            const emitter = new Emitter(services)
            await emitter.emitTableEvent('none', { dataset: 'dectest' })
            await emitter.emitTableEvent('', { dataset: 'dectest' })
            await emitter.emitTableEvent(undefined, { dataset: 'dectest' })
            assert.strictEqual(events.length, 0)
        })
    })
})(QUnit)
