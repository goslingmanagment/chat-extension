/**
 * Workboard's five live numbers of the person's own shift going on (`accountShiftLive`, «Моя смена» on «Сегодня» and
 * the going card of «Мои смены»), polled each minute while a shift goes on:
 *
 * - M4 `threshold` — what the shift still lacks to be counted were it closed now (`shiftThresholdLeft`);
 * - `stalePages` — the pages whose events reach Hub late now, so the other numbers may lag there;
 * - M2 `paid` — fans who paid (a PPV bought, a tip) more than SHIFT_LIVE_PAID_WAIT_SECONDS ago and got no word since;
 * - M3 `waiting` — the person's fans waiting for an answer: over SHIFT_LIVE_WAIT_OVER_SECONDS, the oldest, and the
 *   ones who wrote again after a silence (`cameBack`);
 * - M1 `ppv` — the person's PPVs of the shift not bought and not followed up for SHIFT_LIVE_PPV_MIN_AGE_SECONDS;
 * - M5 `pace` — the reply median of the last hour beside the whole shift's.
 *
 * The rules are shift-live-rules.ts and the review's (shift-review-rules.ts): the same chats, waits and replies as
 * «Разбор смены» and «Смены», live. No amount of money and no colleague's name anywhere. `items` — which fans, at most
 * SHIFT_LIVE_ITEMS_MAX each, the most urgent first, after the full counts — only for a full session: a narrow one (the
 * extension's, no password) gets the counts alone, and Hub reads no fan's name, presence or chat for it.
 */
import { z } from "zod";
export declare const shiftLivePpvItemSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    conversationRef: z.ZodString;
    fanName: z.ZodNullable<z.ZodString>;
    ppvs: z.ZodNumber;
    oldestSeconds: z.ZodNumber;
    fanWrote: z.ZodBoolean;
    fanOnline: z.ZodNullable<z.ZodLiteral<true>>;
    twoInRow: z.ZodBoolean;
}, z.core.$strip>;
export declare const shiftLivePaidItemSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    conversationRef: z.ZodString;
    fanName: z.ZodNullable<z.ZodString>;
    kind: z.ZodEnum<{
        tip: "tip";
        ppv: "ppv";
    }>;
    waitingSeconds: z.ZodNumber;
}, z.core.$strip>;
export declare const shiftLiveWaitingItemSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    conversationRef: z.ZodString;
    fanName: z.ZodNullable<z.ZodString>;
    waitingSeconds: z.ZodNumber;
    cameBack: z.ZodBoolean;
}, z.core.$strip>;
export declare const liveShiftSchema: z.ZodObject<{
    key: z.ZodString;
    startedAt: z.ZodString;
    pages: z.ZodArray<z.ZodString>;
    threshold: z.ZodNullable<z.ZodObject<{
        leftMinutes: z.ZodNumber;
        leftMessages: z.ZodNumber;
    }, z.core.$strip>>;
    ppv: z.ZodObject<{
        count: z.ZodNumber;
        chats: z.ZodNumber;
        oldestSeconds: z.ZodNumber;
        fanActive: z.ZodNumber;
        twoInRowChats: z.ZodNumber;
        items: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            conversationRef: z.ZodString;
            fanName: z.ZodNullable<z.ZodString>;
            ppvs: z.ZodNumber;
            oldestSeconds: z.ZodNumber;
            fanWrote: z.ZodBoolean;
            fanOnline: z.ZodNullable<z.ZodLiteral<true>>;
            twoInRow: z.ZodBoolean;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    paid: z.ZodObject<{
        count: z.ZodNumber;
        oldestSeconds: z.ZodNumber;
        items: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            conversationRef: z.ZodString;
            fanName: z.ZodNullable<z.ZodString>;
            kind: z.ZodEnum<{
                tip: "tip";
                ppv: "ppv";
            }>;
            waitingSeconds: z.ZodNumber;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    waiting: z.ZodObject<{
        over: z.ZodNumber;
        oldestSeconds: z.ZodNumber;
        cameBack: z.ZodNumber;
        items: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            conversationRef: z.ZodString;
            fanName: z.ZodNullable<z.ZodString>;
            waitingSeconds: z.ZodNumber;
            cameBack: z.ZodBoolean;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    pace: z.ZodObject<{
        hourMedianSeconds: z.ZodNullable<z.ZodNumber>;
        hourReplies: z.ZodNumber;
        shiftMedianSeconds: z.ZodNullable<z.ZodNumber>;
        shiftReplies: z.ZodNumber;
    }, z.core.$strip>;
    stalePages: z.ZodArray<z.ZodObject<{
        pageLabel: z.ZodString;
        lagMinutes: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const accountShiftLiveResponseSchema: z.ZodObject<{
    serverNow: z.ZodString;
    shifts: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        startedAt: z.ZodString;
        pages: z.ZodArray<z.ZodString>;
        threshold: z.ZodNullable<z.ZodObject<{
            leftMinutes: z.ZodNumber;
            leftMessages: z.ZodNumber;
        }, z.core.$strip>>;
        ppv: z.ZodObject<{
            count: z.ZodNumber;
            chats: z.ZodNumber;
            oldestSeconds: z.ZodNumber;
            fanActive: z.ZodNumber;
            twoInRowChats: z.ZodNumber;
            items: z.ZodOptional<z.ZodArray<z.ZodObject<{
                pageLabel: z.ZodString;
                platform: z.ZodEnum<{
                    fansly: "fansly";
                    onlyfans: "onlyfans";
                    telegram: "telegram";
                }>;
                conversationRef: z.ZodString;
                fanName: z.ZodNullable<z.ZodString>;
                ppvs: z.ZodNumber;
                oldestSeconds: z.ZodNumber;
                fanWrote: z.ZodBoolean;
                fanOnline: z.ZodNullable<z.ZodLiteral<true>>;
                twoInRow: z.ZodBoolean;
            }, z.core.$strip>>>;
        }, z.core.$strip>;
        paid: z.ZodObject<{
            count: z.ZodNumber;
            oldestSeconds: z.ZodNumber;
            items: z.ZodOptional<z.ZodArray<z.ZodObject<{
                pageLabel: z.ZodString;
                platform: z.ZodEnum<{
                    fansly: "fansly";
                    onlyfans: "onlyfans";
                    telegram: "telegram";
                }>;
                conversationRef: z.ZodString;
                fanName: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    tip: "tip";
                    ppv: "ppv";
                }>;
                waitingSeconds: z.ZodNumber;
            }, z.core.$strip>>>;
        }, z.core.$strip>;
        waiting: z.ZodObject<{
            over: z.ZodNumber;
            oldestSeconds: z.ZodNumber;
            cameBack: z.ZodNumber;
            items: z.ZodOptional<z.ZodArray<z.ZodObject<{
                pageLabel: z.ZodString;
                platform: z.ZodEnum<{
                    fansly: "fansly";
                    onlyfans: "onlyfans";
                    telegram: "telegram";
                }>;
                conversationRef: z.ZodString;
                fanName: z.ZodNullable<z.ZodString>;
                waitingSeconds: z.ZodNumber;
                cameBack: z.ZodBoolean;
            }, z.core.$strip>>>;
        }, z.core.$strip>;
        pace: z.ZodObject<{
            hourMedianSeconds: z.ZodNullable<z.ZodNumber>;
            hourReplies: z.ZodNumber;
            shiftMedianSeconds: z.ZodNullable<z.ZodNumber>;
            shiftReplies: z.ZodNumber;
        }, z.core.$strip>;
        stalePages: z.ZodArray<z.ZodObject<{
            pageLabel: z.ZodString;
            lagMinutes: z.ZodNumber;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type LiveShift = z.infer<typeof liveShiftSchema>;
export type ShiftLivePpvItem = z.infer<typeof shiftLivePpvItemSchema>;
export type ShiftLivePaidItem = z.infer<typeof shiftLivePaidItemSchema>;
export type ShiftLiveWaitingItem = z.infer<typeof shiftLiveWaitingItemSchema>;
export type AccountShiftLiveResponse = z.infer<typeof accountShiftLiveResponseSchema>;
export declare const shiftLiveRouteSchemas: {
    readonly accountShiftLive: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["client"];
        readonly summary: "The caller's own shift going on, live: five numbers of who waits for them now";
        readonly description: string;
        readonly response: {
            readonly 200: z.ZodObject<{
                serverNow: z.ZodString;
                shifts: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    startedAt: z.ZodString;
                    pages: z.ZodArray<z.ZodString>;
                    threshold: z.ZodNullable<z.ZodObject<{
                        leftMinutes: z.ZodNumber;
                        leftMessages: z.ZodNumber;
                    }, z.core.$strip>>;
                    ppv: z.ZodObject<{
                        count: z.ZodNumber;
                        chats: z.ZodNumber;
                        oldestSeconds: z.ZodNumber;
                        fanActive: z.ZodNumber;
                        twoInRowChats: z.ZodNumber;
                        items: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            pageLabel: z.ZodString;
                            platform: z.ZodEnum<{
                                fansly: "fansly";
                                onlyfans: "onlyfans";
                                telegram: "telegram";
                            }>;
                            conversationRef: z.ZodString;
                            fanName: z.ZodNullable<z.ZodString>;
                            ppvs: z.ZodNumber;
                            oldestSeconds: z.ZodNumber;
                            fanWrote: z.ZodBoolean;
                            fanOnline: z.ZodNullable<z.ZodLiteral<true>>;
                            twoInRow: z.ZodBoolean;
                        }, z.core.$strip>>>;
                    }, z.core.$strip>;
                    paid: z.ZodObject<{
                        count: z.ZodNumber;
                        oldestSeconds: z.ZodNumber;
                        items: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            pageLabel: z.ZodString;
                            platform: z.ZodEnum<{
                                fansly: "fansly";
                                onlyfans: "onlyfans";
                                telegram: "telegram";
                            }>;
                            conversationRef: z.ZodString;
                            fanName: z.ZodNullable<z.ZodString>;
                            kind: z.ZodEnum<{
                                tip: "tip";
                                ppv: "ppv";
                            }>;
                            waitingSeconds: z.ZodNumber;
                        }, z.core.$strip>>>;
                    }, z.core.$strip>;
                    waiting: z.ZodObject<{
                        over: z.ZodNumber;
                        oldestSeconds: z.ZodNumber;
                        cameBack: z.ZodNumber;
                        items: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            pageLabel: z.ZodString;
                            platform: z.ZodEnum<{
                                fansly: "fansly";
                                onlyfans: "onlyfans";
                                telegram: "telegram";
                            }>;
                            conversationRef: z.ZodString;
                            fanName: z.ZodNullable<z.ZodString>;
                            waitingSeconds: z.ZodNumber;
                            cameBack: z.ZodBoolean;
                        }, z.core.$strip>>>;
                    }, z.core.$strip>;
                    pace: z.ZodObject<{
                        hourMedianSeconds: z.ZodNullable<z.ZodNumber>;
                        hourReplies: z.ZodNumber;
                        shiftMedianSeconds: z.ZodNullable<z.ZodNumber>;
                        shiftReplies: z.ZodNumber;
                    }, z.core.$strip>;
                    stalePages: z.ZodArray<z.ZodObject<{
                        pageLabel: z.ZodString;
                        lagMinutes: z.ZodNumber;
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
};
