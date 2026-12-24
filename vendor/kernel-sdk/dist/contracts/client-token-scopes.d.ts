/**
 * The clients a device token may be issued to. A client may ask, at password sign-in, for a token bound to its profile;
 * the token stores the profile's NAME (`device_tokens.client_profile`, immutable).
 *
 * What such a token may do is its person's ordinary rights, an owner's as a chatter's (`withoutPassword`,
 * apps/runtime/src/services/auth.ts): it signs in without a password from then on. The capture lane accepts only
 * `ingestKinds` from it, under the profile's own producer.
 */
export declare const CLIENT_TOKEN_PROFILES: {
    readonly "chat-extension": {
        readonly ingestKinds: readonly ["ai_acceptance", "client_health"];
    };
};
export type ClientTokenProfile = keyof typeof CLIENT_TOKEN_PROFILES;
/** The profile names, as the sign-in body and the database CHECK spell them. */
export declare const CLIENT_TOKEN_PROFILE_NAMES: readonly ClientTokenProfile[];
export declare function isClientTokenProfile(value: unknown): value is ClientTokenProfile;
