import { z } from "zod";
export declare const modelForbiddenWordSchema: z.ZodObject<{
    id: z.ZodNumber;
    term: z.ZodString;
    matchKind: z.ZodEnum<{
        word: "word";
        hashtag_prefix: "hashtag_prefix";
    }>;
    severity: z.ZodEnum<{
        blocking: "blocking";
        warning: "warning";
    }>;
    note: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
}, z.core.$strip>;
export type ModelForbiddenWord = z.infer<typeof modelForbiddenWordSchema>;
export declare const modelForbiddenWordsResponseSchema: z.ZodObject<{
    models: z.ZodArray<z.ZodObject<{
        modelSlug: z.ZodString;
        modelName: z.ZodString;
        words: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            term: z.ZodString;
            matchKind: z.ZodEnum<{
                word: "word";
                hashtag_prefix: "hashtag_prefix";
            }>;
            severity: z.ZodEnum<{
                blocking: "blocking";
                warning: "warning";
            }>;
            note: z.ZodNullable<z.ZodString>;
            createdAt: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type ModelForbiddenWordsResponse = z.infer<typeof modelForbiddenWordsResponseSchema>;
export declare const modelForbiddenWordParamsSchema: z.ZodObject<{
    modelSlug: z.ZodString;
}, z.core.$strip>;
export declare const modelForbiddenWordAddBodySchema: z.ZodObject<{
    term: z.ZodString;
    matchKind: z.ZodOptional<z.ZodEnum<{
        word: "word";
        hashtag_prefix: "hashtag_prefix";
    }>>;
    severity: z.ZodEnum<{
        blocking: "blocking";
        warning: "warning";
    }>;
    note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export type ModelForbiddenWordAddBody = z.infer<typeof modelForbiddenWordAddBodySchema>;
export declare const modelForbiddenWordRemoveParamsSchema: z.ZodObject<{
    modelSlug: z.ZodString;
    id: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const forbiddenWordRouteSchemas: {
    readonly adminModelForbiddenWords: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Every model's forbidden words";
        readonly response: {
            readonly 200: z.ZodObject<{
                models: z.ZodArray<z.ZodObject<{
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    words: z.ZodArray<z.ZodObject<{
                        id: z.ZodNumber;
                        term: z.ZodString;
                        matchKind: z.ZodEnum<{
                            word: "word";
                            hashtag_prefix: "hashtag_prefix";
                        }>;
                        severity: z.ZodEnum<{
                            blocking: "blocking";
                            warning: "warning";
                        }>;
                        note: z.ZodNullable<z.ZodString>;
                        createdAt: z.ZodString;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
    };
    readonly adminModelForbiddenWordAdd: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Add a word to a model's forbidden words";
        readonly params: z.ZodObject<{
            modelSlug: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            term: z.ZodString;
            matchKind: z.ZodOptional<z.ZodEnum<{
                word: "word";
                hashtag_prefix: "hashtag_prefix";
            }>>;
            severity: z.ZodEnum<{
                blocking: "blocking";
                warning: "warning";
            }>;
            note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                word: z.ZodObject<{
                    id: z.ZodNumber;
                    term: z.ZodString;
                    matchKind: z.ZodEnum<{
                        word: "word";
                        hashtag_prefix: "hashtag_prefix";
                    }>;
                    severity: z.ZodEnum<{
                        blocking: "blocking";
                        warning: "warning";
                    }>;
                    note: z.ZodNullable<z.ZodString>;
                    createdAt: z.ZodString;
                }, z.core.$strip>;
            }, z.core.$strip>;
        };
    };
    readonly adminModelForbiddenWordRemove: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Take a word out of a model's forbidden words (its row stays)";
        readonly params: z.ZodObject<{
            modelSlug: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                removed: z.ZodLiteral<true>;
            }, z.core.$strip>;
        };
    };
};
