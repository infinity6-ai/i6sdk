((QUnit) => {
    QUnit.module("i6sdkweb eventz", function (hooks) {
        let Emitter, events, services

        hooks.beforeEach(async function () {
            ({ Emitter } = await import('../main/internal/eventz/eventz.js'))
            events = []
            services = {
                apis: () => ({
                    ingestStreamRelevanceFashionEvent: async (req) => {
                        events.push(req)
                        return { ok: true, status: 200 }
                    },
                }),
            }
        })

        QUnit.test("emitPreSelect and emitPostSelect format payload and headers", async function (assert) {
            const emitter = new Emitter(services)
            const opts = {
                dataset: 'dectest',
                modelName: 'relevance-fashion-fbt',
                partitions: { store_id: 's1', version: 'v1' },
                params: { session_id: 'sess-1', user_id: 'user-1' },
            }

            await emitter.emitPreSelect('ingestStreamRelevanceFashionEvent', opts, { rec_id: 'r1', results: [] })
            assert.strictEqual(events.length, 1)
            const preEvt = events[0].payload.data[0]
            assert.strictEqual(preEvt.store_id, 's1')
            assert.strictEqual(preEvt.version, undefined)
            assert.strictEqual(preEvt.partitions, undefined)
            assert.deepEqual(preEvt.params, { session_id: 'sess-1', user_id: 'user-1' })
            assert.strictEqual(preEvt.infer_pre_select.model.id, 'relevance-fashion-fbt')
            assert.strictEqual(preEvt.infer_pre_select.payload.rec_id, 'r1')

            await emitter.emitPostSelect('ingestStreamRelevanceFashionEvent', opts, { rec_id: 'r1', selected: ['sku-1'] })
            assert.strictEqual(events.length, 2)
            const postEvt = events[1].payload.data[0]
            assert.strictEqual(postEvt.infer_post_select.model.id, 'relevance-fashion-fbt')
            assert.deepEqual(postEvt.infer_post_select.payload.selected, ['sku-1'])
        })

        QUnit.test("emit ignores empty or none eventApi", async function (assert) {
            const emitter = new Emitter(services)
            await emitter.emitPreSelect('none', {}, {})
            await emitter.emitPreSelect('', {}, {})
            assert.strictEqual(events.length, 0)
        })
    })
})(QUnit)
