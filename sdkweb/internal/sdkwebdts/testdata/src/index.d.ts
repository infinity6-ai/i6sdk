export class I6Sdk {
    /**
     * Runs.
     * @param {SampleOptions} opts - The options.
     * @returns {SampleResult} The result.
     */
    run(opts: SampleOptions): SampleResult;
}
export type SampleOptions = {
    /**
     * - Name of the model.
     */
    modelName: string;
};
export type SampleResult = {
    /**
     * - Score.
     */
    score: number;
};
