/**
 * @fileoverview Keeps a remote file cached in the browser's file system (see fs.js),
 * downloading it only when its etag changes.
 */

import { fs } from '../fs/fs.js'
import { debugLogger } from '../debug/debug.js'

/** Prints only when `window.I6_SDK_DEBUG` is true. */
const debug = debugLogger('downloader')

/**
 * @typedef {import('../fs/fs.js').FileRef} FileRef
 */

/**
 * @param {string} message
 * @param {number} status - HTTP status code of the response.
 * @returns {Error} An error with `status`.
 */
function httpError(message, status) {
    return Object.assign(new Error(message), { status })
}

/**
 * Downloads remote files into the versioned file store. Use the `downloader` singleton.
 */
class Downloader {
    constructor() {
        /** @type {Map<string, Promise<FileRef>>} */
        this.downloads = new Map()
    }

    /**
     * Downloads or revalidates the file by name.
     * If minPreloadTime is specified:
     *   - If no file exists, downloads and awaits the new file.
     *   - If a file exists and is older than minPreloadTime, starts updating in the background and returns the existing file immediately.
     *   - If a file exists and is newer than minPreloadTime, returns the existing file immediately without network requests.
     * If minPreloadTime is omitted, always performs an update check and waits for it (legacy behavior).
     * @param {Object} opts
     * @param {string} opts.name - required, name to store the file under (see fs.js)
     * @param {string} opts.url - required, URL of the file; answers HEAD with an etag, or else GET (the etag then comes from the GET)
     * @param {number} [opts.minPreloadTime] - optional, seconds before triggering a background update check
     * @returns {Promise<FileRef>} the FileRef of the up-to-date file (basically to get the version)
     * @throws {TypeError} If name or url is missing.
     * @throws {Error} If the GET request fails (a failed HEAD falls back to GET).
     *   When the server answered, the error has `status` (the HTTP status code).
    */
    async update(opts) {
        if (!opts || !opts.name) throw new TypeError('downloader: opts.name is required')
        if (!opts.url) throw new TypeError('downloader: opts.url is required')

        const current = await fs.get({ name: opts.name })

        if (opts.minPreloadTime === undefined) {
            debug(`${opts.name}: checking for updates (blocking)`)
            return this._startDownload(opts)
        }

        const lastChecked = current
            ? new Date(current.checkedAt || current.version).getTime()
            : 0
        const age = current ? (Date.now() - lastChecked) / 1000 : Infinity

        if (!current) {
            debug(`${opts.name}: no cached file, downloading...`)
            return this._startDownload(opts)
        }

        if (age >= opts.minPreloadTime) {
            debug(`${opts.name}: stale file (age: ${Math.round(age)}s >= minPreloadTime: ${opts.minPreloadTime}s), starting background update`)
            this._startDownload(opts)
        } else {
            debug(`${opts.name}: fresh file (age: ${Math.round(age)}s < minPreloadTime: ${opts.minPreloadTime}s), using cached`, current)
        }

        return current
    }

    /**
     * Starts an in-flight download or re-uses an existing one.
     * @param {Object} opts
     * @returns {Promise<FileRef>}
     * @private
     */
    _startDownload(opts) {
        if (this.downloads.has(opts.name)) {
            debug(`${opts.name}: reusing in-flight download promise`)
            return this.downloads.get(opts.name)
        }

        const promise = this._fetchAndUpdate(opts).finally(() => {
            this.downloads.delete(opts.name)
        })

        // Catch background errors so detached background promises do not trigger unhandledrejection
        promise.catch((err) => {
            debug(`${opts.name}: background update failed`, err)
        })

        this.downloads.set(opts.name, promise)
        return promise
    }

    /**
     * @param {Object} opts
     * @param {string} opts.name
     * @param {string} opts.url
     * @param {HeadersInit} [opts.headers]
     * @returns {Promise<FileRef>}
     * @private
     */
    async _fetchAndUpdate(opts) {
        // HEAD (gcs) to get the current etag without downloading. Some servers do not answer HEAD
        // (decsuite's statecache sqlite answers 404 to HEAD and 200 to GET): then fall back to a
        // plain GET and take the etag from its response, like sdkgo and sdkpy, which only GET.
        // No If-None-Match on that GET: it is not a CORS-safelisted header, so it would add a
        // preflight to every cross-origin download.
        let etag = null
        let response = null
        const head = await fetch(opts.url, { method: 'HEAD', headers: opts.headers })
        if (head.ok && head.headers.get('etag')) {
            etag = head.headers.get('etag')
        } else {
            debug(`${opts.name}: HEAD ${opts.url} gave ${head.status}${head.ok ? ' without etag' : ''}, falling back to GET`)
            response = await fetch(opts.url, { headers: opts.headers })
            if (!response.ok) throw httpError(`downloader: GET ${opts.url} failed (${response.status})`, response.status)
            // Without an etag (decsuite's statecache sends an empty one) the file cannot be
            // revalidated: it gets a one-off etag that never matches, so every check downloads it
            // again, like sdkgo does with an empty etag.
            etag = response.headers.get('etag') || `no-etag-${crypto.randomUUID()}`
        }

        // Same etag as the released version, nothing to download
        const current = await fs.get({ name: opts.name })
        if (current && current.etag === etag) {
            debug(`${opts.name}: remote etag matches released version (${etag}), touching checkedat.txt`)
            if (response) await response.body?.cancel()
            const checkedAt = await fs.touch({ name: opts.name })
            return { ...current, checkedAt }
        }

        debug(`${opts.name}: new etag detected (${etag}), downloading from ${opts.url}`)

        // Create the version in the fs, the blob is not written by it
        const ref = await fs.create({ name: opts.name, etag })

        let success = false
        try {
            if (!response) {
                response = await fetch(opts.url, { headers: opts.headers })
                if (!response.ok) throw httpError(`downloader: GET ${opts.url} failed (${response.status})`, response.status)
            }

            // Stream the body straight into the opfs file, never held in memory
            let dir = await navigator.storage.getDirectory()
            for (const segment of (await fs.resolve(ref)).split('/')) {
                dir = segment === 'blob.bin'
                    ? await dir.getFileHandle(segment, { create: true })
                    : await dir.getDirectoryHandle(segment)
            }
            await response.body.pipeTo(await dir.createWritable())

            const released = await fs.release({ ...ref, beforeRelease: opts.beforeRelease })
            success = true
            debug(`${opts.name}: released new version`, released)
            return released
        } finally {
            if (!success) {
                // Do not leave a half-written version behind
                debug(`${opts.name}: download failed or aborted, discarding unreleased version`, ref.version)
                await fs.discard(ref)
            }
        }
    }
}

/** Shared Downloader instance. */
const downloader = new Downloader()

export { downloader };
