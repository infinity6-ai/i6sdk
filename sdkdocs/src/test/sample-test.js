((QUnit) => {

    QUnit.module("sdkdocs", function () {

        QUnit.test("hello", async function (assert) {
            assert.ok(true, "sdkdocs test runs successfully in browser");
        });

        QUnit.test("document environment", async function (assert) {
            assert.ok(document, "document exists");
            assert.ok(window, "window exists");
        });

    });

})(QUnit);
