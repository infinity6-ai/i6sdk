((QUnit) => {

    const EXPECTED_API_GROUPS = ["dataset", "dummy", "ingest", "pipe", "relevance", "samples", "statecache", "tf", "user"];

    const EXPECTED_DATASET_METHODS = [
        "customerPortalCreate", "datasetsList", "domainGet", "modelGet",
        "paymentAutoRenewUpdate", "paymentsList", "plansList", "resultLastBatchSummaryGet",
        "resultRelevanceFashionCatalogGet", "signedUrlCreate", "solutionsList",
        "storeCreate", "storeDisplayCreate", "storeDisplayList", "storeList",
        "stripeCheckoutCreate", "subscriptionGet", "subscriptionPlanUpdate",
        "tableGet", "tableList"
    ];

    const EXPECTED_DUMMY_METHODS = ["sampleFraction"];

    const EXPECTED_INGEST_METHODS = [
        "lastBatchSummaryGet", "streamRelevanceFashionEvent", "urlGet"
    ];

    const EXPECTED_PIPE_METHODS = [
        "clearStoreStart", "get", "list", "schedulerList"
    ];

    const EXPECTED_RELEVANCE_METHODS = [
        "fashionPipeBatchIngestStart", "fashionPipeMainStart",
        "fashionSchedulerMainActivate", "fashionSchedulerMainDeactivate"
    ];

    const EXPECTED_STATECACHE_METHODS = [
        "delete", "deleteCache", "get", "getSqlite", "init", "list", "put"
    ];

    const EXPECTED_TF_METHODS = ["modelMetadataGet", "modelPredict"];

    const EXPECTED_USER_METHODS = [
        "authDeviceCodeCreate", "authDeviceTokenCreate", "authExchange",
        "authGoogleSignin", "authLogout", "authMeGet", "authPasswordReset",
        "authPasswordSignin", "authPasswordSignup", "authRefresh", "confSettingsGet",
        "datasetTokenAccessAttenuate", "datasetTokenAccessCreate", "datasetTokenRefresh",
        "datasetTokenRefreshCreate", "datasetTokenRefreshDelete", "datasetTokenRefreshList",
        "tokenCheck"
    ];

    const EXPECTED_RELEVANCE_FUNCS = [
        "fashionDashAttachedRevenueV1", "fashionDashCoverageV1",
        "fashionDashDisplayMetricsStatusV1", "fashionDashFunnelV1",
        "fashionDashImpactedMetricsByShowcaseCategoryV1",
        "fashionDashImpactedMetricsBySkuV1", "fashionDashListShowcaseCategoriesV1",
        "fashionFbtV1"
    ];

    QUnit.module("i6sdkweb Surface Baseline & Parity Freeze", function (hooks) {

        let Sdk;
        let realFetch;
        let lastRequest;

        hooks.beforeEach(async function () {
            ({ Sdk } = await import("../main/index.js"));
            realFetch = globalThis.fetch;
            lastRequest = null;
        });

        hooks.afterEach(function () {
            globalThis.fetch = realFetch;
        });

        const mockFetch = (responseBody = { ok: true }, status = 200) => {
            globalThis.fetch = async (url, init) => {
                const urlStr = url ? url.toString() : "";
                if (urlStr.endsWith(".js") || urlStr.includes("/src/")) {
                    return realFetch(url, init);
                }
                lastRequest = { url: urlStr, init };
                return new Response(JSON.stringify(responseBody), {
                    status,
                    headers: { "content-type": "application/json" },
                });
            };
        };

        const createTestSdk = () => {
            const store = new Map();
            const memoryStorage = {
                getItem: (k) => store.get(k) || null,
                setItem: (k, v) => store.set(k, String(v)),
                removeItem: (k) => store.delete(k)
            };

            const sdk = new Sdk({
                storage: memoryStorage,
                sessionStorage: memoryStorage,
                servUrls: {
                    decsuite: "https://decsuite.test",
                    tfinfer: "https://tfinfer.test",
                    userz: "https://userz.test"
                }
            });

            sdk.tokens().setUserToken({
                user_access_token: "mock-user-token-123",
                expires_at: Date.now() + 1000000,
            });
            sdk.tokens().setDatasetToken("test-ds", {
                access_token: "mock-ds-token-abc",
                dataset: "test-ds",
                grants: 0xFFFFFFFF,
                expires_at: Date.now() + 1000000,
            });

            return sdk;
        };

        QUnit.test("Apis service container exposes expected groups", function (assert) {
            const sdk = createTestSdk();
            const apis = sdk.apis();

            for (const grp of EXPECTED_API_GROUPS) {
                assert.ok(apis[grp], `sdk.apis().${grp} exists`);
                assert.strictEqual(typeof apis[grp], "function", `sdk.apis().${grp} is callable`);
                assert.ok(sdk.apis[grp], `sdk.apis.${grp} exists as property`);
            }
        });

        QUnit.test("Sdk exposes product domain workflows strictly under sdk.product", function (assert) {
            const sdk = createTestSdk();
            assert.ok(sdk.product, "sdk.product exists");
            assert.strictEqual(typeof sdk.product, "function", "sdk.product is callable");
            assert.ok(sdk.product.relevance, "sdk.product.relevance exists");
            assert.strictEqual(typeof sdk.product.relevance, "function", "sdk.product.relevance is callable");
            assert.strictEqual(sdk.relevance, undefined, "sdk.relevance root alias is removed");
            assert.strictEqual(sdk.funcs, undefined, "sdk.funcs is removed");
        });

        QUnit.test("Apis groups contain exact canonical methods", function (assert) {
            const sdk = createTestSdk();

            const checkGroup = (grpName, expectedMethods) => {
                const grp = sdk.apis()[grpName]();
                const proto = Object.getPrototypeOf(grp);
                const actual = Object.getOwnPropertyNames(proto).filter(m => m !== "constructor").sort();
                assert.deepEqual(actual, [...expectedMethods].sort(), `Group ${grpName} methods match canonical inventory`);
            };

            checkGroup("dataset", EXPECTED_DATASET_METHODS);
            checkGroup("dummy", EXPECTED_DUMMY_METHODS);
            checkGroup("ingest", EXPECTED_INGEST_METHODS);
            checkGroup("pipe", EXPECTED_PIPE_METHODS);
            checkGroup("relevance", EXPECTED_RELEVANCE_METHODS);
            checkGroup("statecache", EXPECTED_STATECACHE_METHODS);
            checkGroup("tf", EXPECTED_TF_METHODS);
            checkGroup("user", EXPECTED_USER_METHODS);
        });

        QUnit.test("Relevance domain workflows contain exact canonical methods", function (assert) {
            const sdk = createTestSdk();
            const grp = sdk.product.relevance();
            const proto = Object.getPrototypeOf(grp);
            const actual = Object.getOwnPropertyNames(proto).filter(m => m !== "constructor").sort();
            assert.deepEqual(actual, [...EXPECTED_RELEVANCE_FUNCS].sort(), "Relevance methods match canonical inventory");
            assert.strictEqual(sdk.funcs, undefined, "sdk.funcs is removed");
        });

        QUnit.test("_wrapCallable enables 4-way dual syntax for API groups", function (assert) {
            const sdk = createTestSdk();

            const groups = ["dataset", "dummy", "ingest", "pipe", "relevance", "statecache", "tf", "user"];
            for (const grp of groups) {
                const apisInst = sdk.apis();
                const instance = apisInst[grp]();
                assert.ok(instance, `apis().${grp}() returned instance`);

                // On the same Apis instance, callable returns the instance itself
                assert.strictEqual(apisInst[grp](), instance, `apisInst.${grp}() returns exact instance`);

                // 4-way syntax can all invoke methods:
                // 1. sdk.apis().<grp>().<method>
                // 2. sdk.apis().<grp>.<method>
                // 3. sdk.apis.<grp>().<method>
                // 4. sdk.apis.<grp>.<method>
                const firstMethod = Object.getOwnPropertyNames(Object.getPrototypeOf(instance)).find(m => m !== "constructor");
                if (firstMethod) {
                    assert.strictEqual(typeof sdk.apis()[grp]()[firstMethod], "function", `1. sdk.apis().${grp}().${firstMethod}`);
                    assert.strictEqual(typeof sdk.apis()[grp][firstMethod], "function", `2. sdk.apis().${grp}.${firstMethod}`);
                    assert.strictEqual(typeof sdk.apis[grp]()[firstMethod], "function", `3. sdk.apis.${grp}().${firstMethod}`);
                    assert.strictEqual(typeof sdk.apis[grp][firstMethod], "function", `4. sdk.apis.${grp}.${firstMethod}`);
                }
            }
        });

        QUnit.test("Relevance domain workflows support dual syntax", function (assert) {
            const sdk = createTestSdk();

            const rel = sdk.product.relevance;
            assert.ok(rel, "sdk.product.relevance exists");
            assert.strictEqual(typeof rel.fashionFbtV1, "function", "sdk.product.relevance.fashionFbtV1 is callable");
            assert.strictEqual(typeof sdk.product.relevance().fashionFbtV1, "function", "sdk.product.relevance().fashionFbtV1 is callable");
            assert.strictEqual(typeof sdk.product().relevance().fashionFbtV1, "function", "sdk.product().relevance().fashionFbtV1 is callable");
            assert.strictEqual(sdk.product.relevance().fashionFbtV1, rel.fashionFbtV1, "both access methods share function");
        });

        QUnit.test("_wrapCallable preserves samples dual syntax across apis and product", function (assert) {
            const sdk = createTestSdk();

            // 1. Root samples
            assert.strictEqual(typeof sdk.apis.samples, "function");
            assert.strictEqual(typeof sdk.apis().samples, "function");

            // 2. Group samples
            assert.strictEqual(typeof sdk.apis.dataset.samples.customerPortalCreate, "function");
            assert.strictEqual(typeof sdk.apis().dataset().samples.customerPortalCreate, "function");
            assert.strictEqual(typeof sdk.product.relevance.samples.fashionFbtV1, "function");
            assert.strictEqual(typeof sdk.product.relevance().samples().fashionFbtV1, "function");
            assert.strictEqual(typeof sdk.product().relevance().samples().fashionFbtV1, "function");
            assert.strictEqual(typeof sdk.product.samples.relevance.fashionFbtV1, "function");

            const sample1 = sdk.apis.dataset.samples.customerPortalCreate();
            const sample2 = sdk.apis().dataset().samples.customerPortalCreate();
            assert.deepEqual(sample1, sample2);
        });

        QUnit.test("All 59 API endpoints emit expected HTTP wire requests when called with samples", async function (assert) {
            mockFetch({ ok: true });
            const sdk = createTestSdk();

            const apis = sdk.apis();
            const samplesInst = apis.samples();
            const proto = Object.getPrototypeOf(samplesInst);
            const sampleMethods = Object.getOwnPropertyNames(proto).filter(m => m !== "constructor");

            assert.strictEqual(sampleMethods.length, 59, "Exact 59 flat API endpoints exist");

            const VALID_METHODS = ["GET", "POST", "DELETE", "PUT", "PATCH"];

            let successfulCalls = 0;
            for (const method of sampleMethods) {
                const sample = samplesInst[method]();
                if (sample && sample.params && "dataset" in sample.params) {
                    sample.params.dataset = "test-ds";
                }
                lastRequest = null;

                const res = await apis[method](sample);
                assert.ok(res, `${method} returned response`);
                assert.strictEqual(res.status, 200, `${method} returned status 200`);
                assert.ok(lastRequest, `${method} triggered fetch`);
                assert.ok(lastRequest.url.startsWith("https://"), `${method} target URL starts with https://`);
                assert.ok(
                    VALID_METHODS.includes(lastRequest.init.method),
                    `${method} used valid HTTP method (${lastRequest.init.method})`
                );

                if (lastRequest.init.method === "POST" && sample.payload !== undefined) {
                    assert.ok(lastRequest.init.body, `${method} attached body on POST`);
                }

                successfulCalls++;
            }

            assert.strictEqual(successfulCalls, 59, "All 59 endpoints passed request emission verification");
        });

        QUnit.test("Direct import from sdkapis/apis/index.js conforms to Apis surface and callable contracts", async function (assert) {
            const { Apis, ApiSamples, DatasetApis, StatecacheApis } = await import("../main/sdkapis/apis/index.js");

            assert.strictEqual(typeof Apis, "function", "Apis class exported");
            assert.strictEqual(typeof ApiSamples, "function", "ApiSamples class exported");
            assert.strictEqual(typeof DatasetApis, "function", "DatasetApis class exported");
            assert.strictEqual(typeof StatecacheApis, "function", "StatecacheApis class exported");

            let capturedOpts = null;
            const mockServices = {
                invoker: () => ({
                    invokeResult: async (opts) => {
                        capturedOpts = opts;
                        return { status: 200, ok: true };
                    }
                }),
                config: () => ({
                    servUrls: { decsuite: "https://decsuite.test" }
                })
            };

            const apis = new Apis(mockServices);

            // Test 1: callable dual syntax on modular group
            assert.strictEqual(typeof apis.dataset, "function", "apis.dataset is callable");
            assert.strictEqual(typeof apis.dataset.customerPortalCreate, "function", "property access works");
            assert.strictEqual(typeof apis.dataset().customerPortalCreate, "function", "invocation access works");

            // Test 2: execution via property, callable, and flat delegation
            const sample = apis.dataset.samples.customerPortalCreate();
            sample.params.dataset = "modular-ds";

            await apis.dataset.customerPortalCreate(sample);
            assert.strictEqual(capturedOpts.url, "https://decsuite.test/api/ds/dataset/modular-ds/portal");

            await apis.dataset().customerPortalCreate(sample);
            assert.strictEqual(capturedOpts.url, "https://decsuite.test/api/ds/dataset/modular-ds/portal");

            await apis.datasetCustomerPortalCreate(sample);
            assert.strictEqual(capturedOpts.url, "https://decsuite.test/api/ds/dataset/modular-ds/portal");
        });

        QUnit.test("Direct import from sdkapis/sdkfuncs/index.js conforms to Product and RelevanceFuncs surface and callable contracts", async function (assert) {
            const { Product, ProductSamples, RelevanceFuncs, RelevanceFuncSamples } = await import("../main/sdkapis/sdkfuncs/index.js");

            assert.strictEqual(typeof Product, "function", "Product class exported");
            assert.strictEqual(typeof ProductSamples, "function", "ProductSamples class exported");
            assert.strictEqual(typeof RelevanceFuncs, "function", "RelevanceFuncs class exported");
            assert.strictEqual(typeof RelevanceFuncSamples, "function", "RelevanceFuncSamples class exported");

            let capturedRun = null;
            let capturedSelect = null;
            const mockServices = {
                _infer: () => ({
                    run: async (opts) => {
                        capturedRun = opts;
                        return { rec_id: "rec-123", results: [] };
                    },
                    selectResults: async (opts) => {
                        capturedSelect = opts;
                        return { results: [] };
                    }
                })
            };

            const relevance = new RelevanceFuncs(mockServices);

            // Test execution via method
            assert.strictEqual(typeof relevance.fashionFbtV1, "function", "property access works");

            await relevance.fashionFbtV1({ input: { dataset: "modular-ds" } });
            assert.strictEqual(capturedRun.dataset, "modular-ds");
            assert.strictEqual(capturedSelect.recId, "rec-123");
        });

    });

})(QUnit);
