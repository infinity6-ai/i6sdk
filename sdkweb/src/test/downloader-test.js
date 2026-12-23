((QUnit) => {

    QUnit.module("i6sdkweb downloader", function (hooks) {

        const name = `test-dl-${Date.now()}`
        const url = 'https://example.test/file.bin'

        /** @type {import('../main/internal/downloader/downloader.js').downloader} */
        let downloader
        /** @type {import('../main/internal/fs/fs.js').fs} */
        let fs

        const realFetch = window.fetch
        let calls

        /**
         * Replaces fetch by a fake server.
         * @param {Object} server
         * @param {string} server.etag - etag returned by HEAD.
         * @param {string} [server.body] - body returned by GET.
         * @param {number} [server.status] - status of both responses.
         */
        const serve = ({ etag, body = '', status = 200 }) => {
            calls = []
            window.fetch = async (input, init = {}) => {
                const method = init.method || 'GET'
                calls.push(method)
                const headers = etag === undefined ? {} : { etag }
                return new Response(method === 'HEAD' ? null : body, { status, headers })
            }
        }

        /**
         * @param {{name: string, version: string}} ref
         * @returns {Promise<string>} the blob.bin content.
         */
        const readBlob = async (ref) => {
            let dir = await navigator.storage.getDirectory()
            const segments = (await fs.resolve(ref)).split('/')
            for (const segment of segments.slice(0, -1)) {
                dir = await dir.getDirectoryHandle(segment)
            }
            return (await (await dir.getFileHandle('blob.bin')).getFile()).text()
        }

        hooks.beforeEach(async function () {
            ({ downloader } = await import('../main/internal/downloader/downloader.js'));
            ({ fs } = await import('../main/internal/fs/fs.js'))
        })

        hooks.afterEach(async function () {
            window.fetch = realFetch
            try {
                const fsDir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('i6')).getDirectoryHandle('fs')
                await fsDir.removeEntry(name, { recursive: true })
            } catch (e) { }
        })

        QUnit.test("update requires name and url", async function (assert) {
            await assert.rejects(downloader.update({ url }), /opts.name/)
            await assert.rejects(downloader.update({ name }), /opts.url/)
        })

        QUnit.test("update fails when HEAD and the GET fallback both fail", async function (assert) {
            serve({ etag: 'e1', status: 404 })
            await assert.rejects(downloader.update({ name, url }), /GET .* failed \(404\)/)
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.strictEqual(await fs.get({ name }), null, "nothing released")
        })

        QUnit.test("update falls back to GET when HEAD fails (e.g. decsuite statecache)", async function (assert) {
            calls = []
            window.fetch = async (input, init = {}) => {
                const method = init.method || 'GET'
                calls.push(method)
                return method === 'HEAD'
                    ? new Response(null, { status: 404 })
                    : new Response('cache', { status: 200, headers: { etag: 'e-get' } })
            }
            const ref = await downloader.update({ name, url })
            assert.deepEqual(calls, ['HEAD', 'GET'], "one GET, its body is the file")
            assert.strictEqual(ref.etag, 'e-get', "etag from the GET")
            assert.strictEqual(await readBlob(ref), 'cache')

            calls = []
            const again = await downloader.update({ name, url })
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.strictEqual(again.version, ref.version, "same etag: no new version")
        })

        QUnit.test("update without any etag downloads with GET every time, like sdkgo", async function (assert) {
            serve({ etag: undefined, body: 'no-etag' })
            const ref = await downloader.update({ name, url })
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.strictEqual(await readBlob(ref), 'no-etag')

            calls = []
            const again = await downloader.update({ name, url })
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.notStrictEqual(again.version, ref.version, "no etag to compare: a new version each time")
        })

        QUnit.test("update downloads and releases a new file", async function (assert) {
            serve({ etag: 'e1', body: 'hello' })
            const ref = await downloader.update({ name, url })

            assert.strictEqual(ref.name, name)
            assert.strictEqual(ref.etag, 'e1')
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.deepEqual(await fs.get({ name }), ref, "released")
            assert.strictEqual(await readBlob(ref), 'hello')
        })

        QUnit.test("update with the same etag does not download", async function (assert) {
            serve({ etag: 'e1', body: 'hello' })
            const ref1 = await downloader.update({ name, url })

            serve({ etag: 'e1', body: 'changed' })
            const ref2 = await downloader.update({ name, url })

            assert.deepEqual(calls, ['HEAD'])
            assert.strictEqual(ref2.version, ref1.version)
            assert.strictEqual(ref2.etag, ref1.etag)
            assert.true(ref2.checkedAt >= ref1.checkedAt)
            assert.deepEqual(await fs.get({ name }), ref2)
            assert.strictEqual(await readBlob(ref2), 'hello')
        })

        QUnit.test("concurrent update calls deduplicate in flight", async function (assert) {
            serve({ etag: 'e1', body: 'hello' })
            const [ref1, ref2] = await Promise.all([
                downloader.update({ name, url }),
                downloader.update({ name, url })
            ])
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.deepEqual(ref1, ref2)
            assert.strictEqual(downloader.downloads.has(name), false)
        })

        QUnit.test("update with another etag downloads a new version", async function (assert) {
            serve({ etag: 'e1', body: 'one' })
            const ref1 = await downloader.update({ name, url })
            await new Promise((resolve) => setTimeout(resolve, 5))

            serve({ etag: 'e2', body: 'two' })
            const ref2 = await downloader.update({ name, url })

            assert.true(ref2.version > ref1.version)
            assert.deepEqual(await fs.get({ name }), ref2, "new one released")
            assert.strictEqual(await fs.get({ name, version: ref1.version }), null, "old one cleaned")
            assert.strictEqual(await readBlob(ref2), 'two')
        })

        QUnit.test("update fails when GET fails and does not release", async function (assert) {
            serve({ etag: 'e1', body: 'one' })
            const okFetch = window.fetch
            window.fetch = async (input, init = {}) => init.method === 'HEAD'
                ? okFetch(input, init)
                : new Response('boom', { status: 500 })

            await assert.rejects(downloader.update({ name, url }), /GET/)
            assert.strictEqual(await fs.get({ name }), null, "nothing released")
        })

        QUnit.test("update retries after a failed download", async function (assert) {
            serve({ etag: 'e1', body: 'one' })
            const okFetch = window.fetch
            window.fetch = async (input, init = {}) => init.method === 'HEAD'
                ? okFetch(input, init)
                : new Response('boom', { status: 500 })
            await assert.rejects(downloader.update({ name, url }))

            serve({ etag: 'e1', body: 'one' })
            const ref = await downloader.update({ name, url })
            assert.deepEqual(await fs.get({ name }), ref)
            assert.strictEqual(await readBlob(ref), 'one')
        })

        QUnit.test("update streams the body without reading it into memory", async function (assert) {
            serve({ etag: 'e1' })
            let pulled = 0
            const okFetch = window.fetch
            window.fetch = async (input, init = {}) => {
                if (init.method === 'HEAD') return okFetch(input, init)
                const body = new ReadableStream({
                    pull(controller) {
                        if (pulled === 3) return controller.close()
                        controller.enqueue(new TextEncoder().encode(`chunk${pulled++};`))
                    }
                })
                return new Response(body, { status: 200 })
            }

            const ref = await downloader.update({ name, url })
            assert.strictEqual(pulled, 3)
            assert.strictEqual(await readBlob(ref), 'chunk0;chunk1;chunk2;')
        })

        QUnit.test("update with minPreloadTime and missing file downloads and awaits", async function (assert) {
            serve({ etag: 'e1', body: 'initial' })
            const ref = await downloader.update({ name, url, minPreloadTime: 3600 })
            assert.strictEqual(ref.etag, 'e1')
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.deepEqual(await fs.get({ name }), ref)
            assert.strictEqual(await readBlob(ref), 'initial')
        })

        QUnit.test("update with minPreloadTime and fresh file returns immediately without network calls", async function (assert) {
            serve({ etag: 'e1', body: 'initial' })
            const ref1 = await downloader.update({ name, url })
            calls.length = 0

            serve({ etag: 'e2', body: 'changed' })
            const ref2 = await downloader.update({ name, url, minPreloadTime: 3600 })

            assert.deepEqual(calls, [], "no network calls made")
            assert.deepEqual(ref2, ref1)
            assert.strictEqual(await readBlob(ref2), 'initial')
        })

        QUnit.test("update with minPreloadTime and stale file triggers background update and returns stale file immediately", async function (assert) {
            serve({ etag: 'e1', body: 'initial' })
            const ref1 = await downloader.update({ name, url })

            // Simulate file verified long ago
            await fs.touch({ name, checkedAt: '2026-01-01T00:00:00.000Z' })
            calls.length = 0

            serve({ etag: 'e2', body: 'updated' })
            const ref2 = await downloader.update({ name, url, minPreloadTime: 60 })

            // Returns immediately with stale file
            assert.strictEqual(ref2.version, ref1.version)
            assert.strictEqual(ref2.etag, 'e1')

            // Background download is running
            assert.strictEqual(downloader.downloads.has(name), true)

            // Wait for background download to finish
            const backgroundRef = await downloader.downloads.get(name)
            assert.strictEqual(backgroundRef.etag, 'e2')
            assert.deepEqual(calls, ['HEAD', 'GET'])
            assert.deepEqual(await fs.get({ name }), backgroundRef)
            assert.strictEqual(await readBlob(backgroundRef), 'updated')
        })

        QUnit.test("update with beforeRelease callback executes before releasing", async function (assert) {
            serve({ etag: 'e1', body: 'content' })
            let hookRan = false
            let hookRef = null

            const ref = await downloader.update({
                name,
                url,
                beforeRelease: async (r) => {
                    hookRan = true
                    hookRef = r
                    // Confirm version is not released yet when hook runs
                    const current = await fs.get({ name })
                    assert.strictEqual(current, null)
                }
            })

            assert.strictEqual(hookRan, true)
            assert.strictEqual(hookRef.name, name)
            assert.strictEqual(ref.etag, 'e1')
            assert.deepEqual(await fs.get({ name }), ref)
        })

        QUnit.test("update with failing beforeRelease discards unreleased version", async function (assert) {
            serve({ etag: 'e1', body: 'content' })

            await assert.rejects(
                downloader.update({
                    name,
                    url,
                    beforeRelease: async () => {
                        throw new Error('hook failure')
                    }
                }),
                /hook failure/
            )

            // Confirm version was discarded and never released
            assert.strictEqual(await fs.get({ name }), null)
        })

        QUnit.test("update sends custom headers to HEAD and GET", async function (assert) {
            const capturedHeaders = []
            window.fetch = async (input, init = {}) => {
                const method = init.method || 'GET'
                capturedHeaders.push({ method, auth: init.headers?.Authorization || init.headers?.get?.('Authorization') })
                return new Response(method === 'HEAD' ? null : 'content', { status: 200, headers: { etag: 'e-headers' } })
            }

            const ref = await downloader.update({
                name,
                url,
                headers: { 'Authorization': 'Bearer web-token' }
            })

            assert.ok(ref)
            assert.strictEqual(capturedHeaders.length, 2)
            assert.strictEqual(capturedHeaders[0].method, 'HEAD')
            assert.strictEqual(capturedHeaders[0].auth, 'Bearer web-token')
            assert.strictEqual(capturedHeaders[1].method, 'GET')
            assert.strictEqual(capturedHeaders[1].auth, 'Bearer web-token')
        })

    })

})(QUnit)
