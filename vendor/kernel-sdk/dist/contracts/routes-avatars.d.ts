import { z } from "zod";
/** The name an avatar is asked for by: random, a new one for a new picture. */
export declare const avatarKeySchema: z.ZodString;
export declare const avatarRouteSchemas: {
    readonly avatar: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["pages"];
        readonly summary: "Binary image/webp — the avatar of a fan or of a page (at most 128 px) by its key, for whoever reads the page; a key never changes its picture";
        readonly params: z.ZodObject<{
            key: z.ZodString;
        }, z.core.$strip>;
        readonly response: {
            readonly 200: z.ZodString;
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
        };
    };
};
