((QUnit) => {

    QUnit.module("i6sdkweb generated APIs", function (hooks) {

        let Sdk
        let realFetch
        let lastRequest

        hooks.beforeEach(async function () {
            ({ Sdk } = await import('../main/index.js'))
            realFetch = globalThis.fetch
            lastRequest = null
        })

        hooks.afterEach(function () {
            globalThis.fetch = realFetch
        })

        const mockFetch = (responseBody, status = 200) => {
            globalThis.fetch = async (url, init) => {
                lastRequest = { url: url.toString(), init }
                return new Response(JSON.stringify(responseBody), {
                    status,
                    headers: { 'content-type': 'application/json' },
                })
            }
        }

        QUnit.test("datasetListDatasets sends params and parses response", async function (assert) {
            mockFetch({
                payload: {
                    datasets: [
                        { id: "ds_fashion", name: "Fashion Dataset", grants: 1 }
                    ]
                }
            })

            const sdk = new Sdk({ servUrls: { decsuite: 'https://api.i6.test' } })
            sdk.tokens().setUserToken({
                user_access_token: "mock-user-token-123",
                expires_at: Date.now() + 1000000,
            })

            const resp = await sdk.apis().datasetDatasetsList({ params: { userId: 'u_100' } })

            const getHeader = (name) => {
                const h = lastRequest.init.headers
                return h.get ? h.get(name) : (h[name] || h[name.toLowerCase()])
            }

            assert.true(resp.ok)
            assert.strictEqual(resp.status, 200)
            const data = resp.parse()
            assert.strictEqual(data.payload.datasets.length, 1)
            assert.strictEqual(data.payload.datasets[0].id, "ds_fashion")
            assert.ok(lastRequest.url.includes("/api/ds/user-id/u_100/datasets"))
            assert.strictEqual(getHeader("Authorization"), "Bearer mock-user-token-123")
        })

        QUnit.test("relevanceFashionPipeBatchIngestStart sends payload and parses id", async function (assert) {
            mockFetch({ payload: { id: "run_batch_999" } })

            const sdk = new Sdk({ servUrls: { decsuite: 'https://api.i6.test' } })
            sdk.tokens().setDatasetToken("fashion-ds", {
                access_token: "mock-ds-token-abc",
                dataset: "fashion-ds",
                grants: 8,
                expires_at: Date.now() + 1000000,
            })

            const resp = await sdk.apis().relevanceFashionPipeBatchIngestStart({
                params: { dataset: 'fashion-ds' },
                payload: { ingest_id: 'ing_55', table: 'catalog' }
            })

            const getHeader = (name) => {
                const h = lastRequest.init.headers
                return h.get ? h.get(name) : (h[name] || h[name.toLowerCase()])
            }

            assert.true(resp.ok)
            assert.strictEqual(resp.parse().payload.id, "run_batch_999")
            assert.ok(lastRequest.url.includes("/api/pipe/dataset/fashion-ds/start/relevance_fashion/relevance-fashion-batch-ingest"))
            assert.strictEqual(lastRequest.init.method, "POST")
            assert.strictEqual(getHeader("Authorization"), "Bearer mock-ds-token-abc")
            const body = JSON.parse(lastRequest.init.body)
            assert.deepEqual(body, { ingest_id: 'ing_55', table: 'catalog' })
        })

        QUnit.test("relevanceFashionPipeMainStart interpolates dataset in path", async function (assert) {
            mockFetch({ payload: { id: "run_main_111" } })

            const sdk = new Sdk({ servUrls: { decsuite: 'https://api.i6.test' } })
            sdk.tokens().setDatasetToken("fashion-ds", {
                access_token: "mock-ds-token-abc",
                dataset: "fashion-ds",
                grants: 8,
                expires_at: Date.now() + 1000000,
            })

            const resp = await sdk.apis().relevanceFashionPipeMainStart({
                params: { dataset: 'fashion-ds' }
            })

            const getHeader = (name) => {
                const h = lastRequest.init.headers
                return h.get ? h.get(name) : (h[name] || h[name.toLowerCase()])
            }

            assert.true(resp.ok)
            assert.strictEqual(resp.parse().payload.id, "run_main_111")
            assert.ok(lastRequest.url.includes("/api/pipe/dataset/fashion-ds/start/relevance_fashion/relevance-fashion-main"))
            assert.strictEqual(lastRequest.init.method, "POST")
            assert.strictEqual(getHeader("Authorization"), "Bearer mock-ds-token-abc")
        })

        QUnit.test("apis and relevance samples provide empty request templates", async function (assert) {
            const sdk = new Sdk()

            // 1. Property access: sdk.apis.samples.<endpoint>()
            const portalSample = sdk.apis.samples.datasetCustomerPortalCreate()
            assert.deepEqual(portalSample, {
                params: { dataset: "" },
                payload: { locale: "", return_url: "" }
            })

            // 2. Method access: sdk.apis().samples.<endpoint>()
            assert.deepEqual(sdk.apis().samples.datasetCustomerPortalCreate(), portalSample)

            // 3. Product relevance property access: sdk.product.relevance.samples.<func>()
            const fbtSample = sdk.product.relevance.samples.fashionFbtV1()
            assert.deepEqual(fbtSample, {
                input: {
                    dataset: ""
                },
                partitions: { store_id: "", version: "" },
                params: {
                    display_id: "",
                    max_results: 0,
                    session_id: "",
                    skus: [{ sku_id: "" }],
                    user_id: ""
                }
            })

            // 4. Product relevance method access: sdk.product().relevance().samples().<func>()
            assert.deepEqual(sdk.product().relevance().samples().fashionFbtV1(), fbtSample)
            assert.deepEqual(sdk.product.samples.relevance.fashionFbtV1(), fbtSample)
        })

        QUnit.test("grouped apis and relevance provide clean method names and dual syntax", async function (assert) {
            const sdk = new Sdk()

            // 1. Groups exist on sdk.apis via both method and property
            assert.ok(sdk.apis().user())
            assert.strictEqual(sdk.apis().user().authMeGet, sdk.apis.user.authMeGet)
            assert.strictEqual(sdk.apis().dataset().datasetsList, sdk.apis.dataset.datasetsList)
            assert.strictEqual(sdk.apis().ingest().urlGet, sdk.apis.ingest.urlGet)
            assert.strictEqual(sdk.apis().pipe().get, sdk.apis.pipe.get)
            assert.strictEqual(sdk.apis().relevance().fashionPipeMainStart, sdk.apis.relevance.fashionPipeMainStart)
            assert.strictEqual(sdk.apis().tf().modelPredict, sdk.apis.tf.modelPredict)
            assert.strictEqual(sdk.apis().dummy().sampleFraction, sdk.apis.dummy.sampleFraction)

            // 2. Clean method names on groups
            assert.strictEqual(typeof sdk.apis.user.authMeGet, "function")
            assert.strictEqual(typeof sdk.apis.dataset.datasetsList, "function")
            assert.strictEqual(typeof sdk.apis.ingest.urlGet, "function")
            assert.strictEqual(typeof sdk.apis.pipe.get, "function")
            assert.strictEqual(typeof sdk.apis.relevance.fashionPipeMainStart, "function")
            assert.strictEqual(typeof sdk.apis.tf.modelPredict, "function")
            assert.strictEqual(typeof sdk.apis.dummy.sampleFraction, "function")

            // 3. Product domain container and group (strictly sdk.product.relevance: One Operation, One Path)
            assert.ok(sdk.product)
            assert.ok(sdk.product.relevance)
            assert.strictEqual(typeof sdk.product.relevance.fashionFbtV1, "function")
            assert.strictEqual(typeof sdk.product.relevance.fashionDashFunnelV1, "function")
            assert.strictEqual(sdk.relevance, undefined, "sdk.relevance root alias is removed")
            assert.strictEqual(sdk.funcs, undefined, "sdk.funcs is removed")
        })

        QUnit.test("grouped samples provide clean method names and dual syntax", async function (assert) {
            const sdk = new Sdk()

            // 1. Grouped API samples via property and method
            const portalSample = sdk.apis.dataset.samples.customerPortalCreate()
            assert.deepEqual(portalSample, {
                params: { dataset: "" },
                payload: { locale: "", return_url: "" }
            })
            assert.deepEqual(sdk.apis().dataset().samples.customerPortalCreate(), portalSample)

            // 2. Grouped Product samples via property and method
            const fbtSample = sdk.product.relevance.samples.fashionFbtV1()
            assert.deepEqual(fbtSample, {
                input: {
                    dataset: ""
                },
                partitions: { store_id: "", version: "" },
                params: {
                    display_id: "",
                    max_results: 0,
                    session_id: "",
                    skus: [{ sku_id: "" }],
                    user_id: ""
                }
            })
            assert.deepEqual(sdk.product().relevance().samples().fashionFbtV1(), fbtSample)
            assert.deepEqual(sdk.product.samples.relevance.fashionFbtV1(), fbtSample)
        })

        QUnit.test("fashionDashAttachedRevenueV1 passes input as params to dash.query", async function (assert) {
            const sdk = new Sdk()
            let capturedOpts = null
            sdk._service._dash = () => ({
                query: async (opts) => {
                    capturedOpts = opts
                    return { rows: [] }
                }
            })

            const req = {
                input: {
                    dataset: "fashion_ds",
                    params: {
                        min_year_month: "2026-07",
                        max_year_month: "2026-11",
                    }
                },
                partitions: {
                    store_id: "store_123"
                }
            }

            const res = await sdk.product.relevance.fashionDashAttachedRevenueV1(req)
            assert.deepEqual(res, { results: { rows: [] } })
            assert.ok(capturedOpts, "dash.query was called")
            assert.strictEqual(capturedOpts.dataset, "fashion_ds")
            assert.strictEqual(capturedOpts.dashName, "relevance-fashion-dash-attached-revenue")
            assert.strictEqual(capturedOpts.table, "results.relevance-fashion-store-dash")
            assert.deepEqual(capturedOpts.params, {
                dataset: "fashion_ds",
                partitions: { version: "v1", store_id: "store_123" },
                params: req.input.params,
            }, "full request payload passed as params to dash.query")
            assert.strictEqual(capturedOpts.partitions.version, "v1")
            assert.strictEqual(capturedOpts.partitions.store_id, "store_123")
        })

        QUnit.test("fashionFbtV1 passes valid eventTable to infer", async function (assert) {
            const sdk = new Sdk()

            let capturedRunOpts = null
            let capturedSelectOpts = null
            sdk._service._infer = () => ({
                run: async (opts) => {
                    capturedRunOpts = opts
                    return { rec_id: "rec_123", rating: 0.9, skus: [] }
                },
                selectResults: async (opts) => {
                    capturedSelectOpts = opts
                    return { enriched: [], selected: [] }
                }
            })

            const req = {
                input: {
                    dataset: "fashion_ds",
                    session_id: "sess_1",
                    user_id: "usr_1",
                    skus: [{ sku_id: "sku_10" }],
                },
                partitions: {
                    store_id: "store_123"
                }
            }

            const res = await sdk.product.relevance.fashionFbtV1(req)
            assert.deepEqual(res, { enriched: [], selected: [] })
            assert.ok(capturedRunOpts, "infer.run called")
            assert.strictEqual(capturedRunOpts.eventTable, "relevance-fashion-infer-event-fbt")
            assert.ok(capturedSelectOpts, "infer.selectResults called")
            assert.strictEqual(capturedSelectOpts.eventTable, "relevance-fashion-infer-event-fbt")
        })

    })

})(QUnit)
