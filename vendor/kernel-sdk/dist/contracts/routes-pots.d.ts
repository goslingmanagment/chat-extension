/**
 * Workboard pots (0443, H11): owner pot management, pure distribution preview, immutable posted distributions,
 * reversals, unrouted pot sales, legacy ledger pots archive, the K2 feed
 * (`GET /api/v1/agent/pot-distributions/feed`, `read:money`) for the agency ledger, and a person's own share
 * (`GET /api/v1/account/pots`, any session: their own lines and expected share, never a colleague's, never pay).
 */
import { z } from "zod";
export declare const POT_MATTER_KINDS: readonly ["pot.unrouted", "pot.no_participants", "pot.sale_left", "pot.excess_base"];
export type PotMatterKind = (typeof POT_MATTER_KINDS)[number];
export declare function isPotMatterKind(kind: string): boolean;
export declare const POT_INTAKE_REASONS: readonly ["post_tip", "campaign"];
export declare const POT_PARTICIPANTS_MODES: readonly ["page_workers", "listed"];
export declare const POT_FORMULA_KINDS: readonly ["equal", "weights", "manual"];
export declare const POT_STATES: readonly ["open", "closed"];
export declare const potCodeSchema: z.ZodString;
export declare const potParticipantPeriodSchema: z.ZodObject<{
    personCode: z.ZodString;
    fromDay: z.ZodString;
    toDay: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const potFormulaSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        equal: "equal";
        weights: "weights";
        manual: "manual";
    }>;
    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>;
export declare const potDistributionLineSchema: z.ZodObject<{
    personCode: z.ZodString;
    baseMills: z.ZodNumber;
    basis: z.ZodString;
}, z.core.$strip>;
export declare const potDistributionPartSchema: z.ZodObject<{
    transactionId: z.ZodNumber;
    pageId: z.ZodNumber;
    pageLabel: z.ZodString;
    baseMills: z.ZodNumber;
}, z.core.$strip>;
export declare const potSummarySchema: z.ZodObject<{
    id: z.ZodNumber;
    code: z.ZodString;
    name: z.ZodString;
    modelId: z.ZodNumber;
    modelSlug: z.ZodString;
    modelName: z.ZodString;
    pageIds: z.ZodArray<z.ZodNumber>;
    pageLabels: z.ZodArray<z.ZodString>;
    intakeReasons: z.ZodArray<z.ZodEnum<{
        post_tip: "post_tip";
        campaign: "campaign";
    }>>;
    opensOn: z.ZodString;
    closesOn: z.ZodNullable<z.ZodString>;
    participantsMode: z.ZodEnum<{
        page_workers: "page_workers";
        listed: "listed";
    }>;
    participants: z.ZodArray<z.ZodObject<{
        personCode: z.ZodString;
        fromDay: z.ZodString;
        toDay: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    formula: z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>;
    autoPost: z.ZodBoolean;
    state: z.ZodEnum<{
        closed: "closed";
        open: "open";
    }>;
    eligibleBaseMills: z.ZodNumber;
    postedBaseMills: z.ZodNumber;
    balanceMills: z.ZodNumber;
    chargedMills: z.ZodDefault<z.ZodNumber>;
    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
    eligibleCount: z.ZodNumber;
    distributionsCount: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strip>;
export declare const potUnroutedSaleSchema: z.ZodObject<{
    transactionId: z.ZodNumber;
    pageId: z.ZodNumber;
    pageLabel: z.ZodString;
    modelSlug: z.ZodString;
    kind: z.ZodString;
    occurredAt: z.ZodString;
    day: z.ZodString;
    netMills: z.ZodNumber;
    remainingBaseMills: z.ZodNumber;
    reason: z.ZodString;
    pot: z.ZodNullable<z.ZodString>;
    why: z.ZodEnum<{
        unknown_code: "unknown_code";
        closed_or_outside: "closed_or_outside";
        no_matching_page_pot: "no_matching_page_pot";
        ambiguous_page_pot: "ambiguous_page_pot";
    }>;
    matchingPotCodes: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export declare const legacyLedgerPotSchema: z.ZodObject<{
    slug: z.ZodString;
    name: z.ZodString;
    model: z.ZodString;
    pages: z.ZodArray<z.ZodString>;
    startsAt: z.ZodString;
    endsAt: z.ZodNullable<z.ZodString>;
    status: z.ZodString;
    sales: z.ZodNumber;
    netMills: z.ZodNumber;
    participants: z.ZodArray<z.ZodObject<{
        person: z.ZodString;
        from: z.ZodString;
        to: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const potDistributionItemSchema: z.ZodObject<{
    id: z.ZodNumber;
    potId: z.ZodNumber;
    day: z.ZodString;
    formula: z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>;
    baseMills: z.ZodNumber;
    lines: z.ZodArray<z.ZodObject<{
        personCode: z.ZodString;
        baseMills: z.ZodNumber;
        basis: z.ZodString;
    }, z.core.$strip>>;
    parts: z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        pageId: z.ZodNumber;
        pageLabel: z.ZodString;
        baseMills: z.ZodNumber;
    }, z.core.$strip>>;
    postedAt: z.ZodString;
    postedByName: z.ZodNullable<z.ZodString>;
    reversedAt: z.ZodNullable<z.ZodString>;
    reversedByName: z.ZodNullable<z.ZodString>;
    reversedReason: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const potEligibleSaleSchema: z.ZodObject<{
    transactionId: z.ZodNumber;
    pageId: z.ZodNumber;
    pageLabel: z.ZodString;
    kind: z.ZodString;
    occurredAt: z.ZodString;
    day: z.ZodString;
    netMills: z.ZodNumber;
    distributedElsewhereMills: z.ZodNumber;
    distributedHereMills: z.ZodNumber;
    absorbedElsewhereMills: z.ZodDefault<z.ZodNumber>;
    absorbedHereMills: z.ZodDefault<z.ZodNumber>;
    remainingBaseMills: z.ZodNumber;
    chargebackHeld: z.ZodDefault<z.ZodBoolean>;
    reason: z.ZodString;
}, z.core.$strip>;
export declare const potChargeItemSchema: z.ZodObject<{
    deductionId: z.ZodNumber;
    reversalId: z.ZodNumber;
    transactionId: z.ZodNumber;
    pageLabel: z.ZodString;
    fanName: z.ZodNullable<z.ZodString>;
    countedBaseMills: z.ZodNumber;
    baseMills: z.ZodNumber;
    absorbedMills: z.ZodNumber;
    outstandingMills: z.ZodNumber;
    state: z.ZodEnum<{
        cancelled: "cancelled";
        active: "active";
    }>;
    decidedAt: z.ZodString;
}, z.core.$strip>;
export declare const potsListResponseSchema: z.ZodObject<{
    potsFrom: z.ZodNullable<z.ZodString>;
    pots: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        code: z.ZodString;
        name: z.ZodString;
        modelId: z.ZodNumber;
        modelSlug: z.ZodString;
        modelName: z.ZodString;
        pageIds: z.ZodArray<z.ZodNumber>;
        pageLabels: z.ZodArray<z.ZodString>;
        intakeReasons: z.ZodArray<z.ZodEnum<{
            post_tip: "post_tip";
            campaign: "campaign";
        }>>;
        opensOn: z.ZodString;
        closesOn: z.ZodNullable<z.ZodString>;
        participantsMode: z.ZodEnum<{
            page_workers: "page_workers";
            listed: "listed";
        }>;
        participants: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            fromDay: z.ZodString;
            toDay: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        autoPost: z.ZodBoolean;
        state: z.ZodEnum<{
            closed: "closed";
            open: "open";
        }>;
        eligibleBaseMills: z.ZodNumber;
        postedBaseMills: z.ZodNumber;
        balanceMills: z.ZodNumber;
        chargedMills: z.ZodDefault<z.ZodNumber>;
        outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
        eligibleCount: z.ZodNumber;
        distributionsCount: z.ZodNumber;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>>;
    unroutedCount: z.ZodNumber;
    unroutedBaseMills: z.ZodNumber;
    unrouted: z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        pageId: z.ZodNumber;
        pageLabel: z.ZodString;
        modelSlug: z.ZodString;
        kind: z.ZodString;
        occurredAt: z.ZodString;
        day: z.ZodString;
        netMills: z.ZodNumber;
        remainingBaseMills: z.ZodNumber;
        reason: z.ZodString;
        pot: z.ZodNullable<z.ZodString>;
        why: z.ZodEnum<{
            unknown_code: "unknown_code";
            closed_or_outside: "closed_or_outside";
            no_matching_page_pot: "no_matching_page_pot";
            ambiguous_page_pot: "ambiguous_page_pot";
        }>;
        matchingPotCodes: z.ZodArray<z.ZodString>;
    }, z.core.$strip>>;
    models: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        slug: z.ZodString;
        name: z.ZodString;
        pages: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            label: z.ZodString;
            platform: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    people: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        displayName: z.ZodString;
        role: z.ZodString;
        state: z.ZodString;
    }, z.core.$strip>>;
    legacyArchive: z.ZodObject<{
        available: z.ZodBoolean;
        error: z.ZodNullable<z.ZodString>;
        pots: z.ZodArray<z.ZodObject<{
            slug: z.ZodString;
            name: z.ZodString;
            model: z.ZodString;
            pages: z.ZodArray<z.ZodString>;
            startsAt: z.ZodString;
            endsAt: z.ZodNullable<z.ZodString>;
            status: z.ZodString;
            sales: z.ZodNumber;
            netMills: z.ZodNumber;
            participants: z.ZodArray<z.ZodObject<{
                person: z.ZodString;
                from: z.ZodString;
                to: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const potIdParamsSchema: z.ZodObject<{
    potId: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const potDistributionIdParamsSchema: z.ZodObject<{
    distributionId: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const potDetailResponseSchema: z.ZodObject<{
    potsFrom: z.ZodNullable<z.ZodString>;
    pot: z.ZodObject<{
        id: z.ZodNumber;
        code: z.ZodString;
        name: z.ZodString;
        modelId: z.ZodNumber;
        modelSlug: z.ZodString;
        modelName: z.ZodString;
        pageIds: z.ZodArray<z.ZodNumber>;
        pageLabels: z.ZodArray<z.ZodString>;
        intakeReasons: z.ZodArray<z.ZodEnum<{
            post_tip: "post_tip";
            campaign: "campaign";
        }>>;
        opensOn: z.ZodString;
        closesOn: z.ZodNullable<z.ZodString>;
        participantsMode: z.ZodEnum<{
            page_workers: "page_workers";
            listed: "listed";
        }>;
        participants: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            fromDay: z.ZodString;
            toDay: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        autoPost: z.ZodBoolean;
        state: z.ZodEnum<{
            closed: "closed";
            open: "open";
        }>;
        eligibleBaseMills: z.ZodNumber;
        postedBaseMills: z.ZodNumber;
        balanceMills: z.ZodNumber;
        chargedMills: z.ZodDefault<z.ZodNumber>;
        outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
        eligibleCount: z.ZodNumber;
        distributionsCount: z.ZodNumber;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>;
    activeParticipants: z.ZodArray<z.ZodString>;
    sales: z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        pageId: z.ZodNumber;
        pageLabel: z.ZodString;
        kind: z.ZodString;
        occurredAt: z.ZodString;
        day: z.ZodString;
        netMills: z.ZodNumber;
        distributedElsewhereMills: z.ZodNumber;
        distributedHereMills: z.ZodNumber;
        absorbedElsewhereMills: z.ZodDefault<z.ZodNumber>;
        absorbedHereMills: z.ZodDefault<z.ZodNumber>;
        remainingBaseMills: z.ZodNumber;
        chargebackHeld: z.ZodDefault<z.ZodBoolean>;
        reason: z.ZodString;
    }, z.core.$strip>>;
    distributions: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        potId: z.ZodNumber;
        day: z.ZodString;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        baseMills: z.ZodNumber;
        lines: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            baseMills: z.ZodNumber;
            basis: z.ZodString;
        }, z.core.$strip>>;
        parts: z.ZodArray<z.ZodObject<{
            transactionId: z.ZodNumber;
            pageId: z.ZodNumber;
            pageLabel: z.ZodString;
            baseMills: z.ZodNumber;
        }, z.core.$strip>>;
        postedAt: z.ZodString;
        postedByName: z.ZodNullable<z.ZodString>;
        reversedAt: z.ZodNullable<z.ZodString>;
        reversedByName: z.ZodNullable<z.ZodString>;
        reversedReason: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    charges: z.ZodDefault<z.ZodArray<z.ZodObject<{
        deductionId: z.ZodNumber;
        reversalId: z.ZodNumber;
        transactionId: z.ZodNumber;
        pageLabel: z.ZodString;
        fanName: z.ZodNullable<z.ZodString>;
        countedBaseMills: z.ZodNumber;
        baseMills: z.ZodNumber;
        absorbedMills: z.ZodNumber;
        outstandingMills: z.ZodNumber;
        state: z.ZodEnum<{
            cancelled: "cancelled";
            active: "active";
        }>;
        decidedAt: z.ZodString;
    }, z.core.$strip>>>;
    contentHash: z.ZodOptional<z.ZodString>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const potCreateBodySchema: z.ZodObject<{
    code: z.ZodString;
    name: z.ZodString;
    modelId: z.ZodNumber;
    pageIds: z.ZodArray<z.ZodNumber>;
    intakeReasons: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        post_tip: "post_tip";
        campaign: "campaign";
    }>>>;
    opensOn: z.ZodString;
    closesOn: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    participantsMode: z.ZodEnum<{
        page_workers: "page_workers";
        listed: "listed";
    }>;
    participants: z.ZodDefault<z.ZodArray<z.ZodObject<{
        personCode: z.ZodString;
        fromDay: z.ZodString;
        toDay: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>>;
    formula: z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>;
    autoPost: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const potUpdateBodySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    pageIds: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
    intakeReasons: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        post_tip: "post_tip";
        campaign: "campaign";
    }>>>;
    opensOn: z.ZodOptional<z.ZodString>;
    closesOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    participantsMode: z.ZodOptional<z.ZodEnum<{
        page_workers: "page_workers";
        listed: "listed";
    }>>;
    participants: z.ZodOptional<z.ZodArray<z.ZodObject<{
        personCode: z.ZodString;
        fromDay: z.ZodString;
        toDay: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>>;
    formula: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>>;
    autoPost: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const potMutateResponseSchema: z.ZodObject<{
    pot: z.ZodObject<{
        id: z.ZodNumber;
        code: z.ZodString;
        name: z.ZodString;
        modelId: z.ZodNumber;
        modelSlug: z.ZodString;
        modelName: z.ZodString;
        pageIds: z.ZodArray<z.ZodNumber>;
        pageLabels: z.ZodArray<z.ZodString>;
        intakeReasons: z.ZodArray<z.ZodEnum<{
            post_tip: "post_tip";
            campaign: "campaign";
        }>>;
        opensOn: z.ZodString;
        closesOn: z.ZodNullable<z.ZodString>;
        participantsMode: z.ZodEnum<{
            page_workers: "page_workers";
            listed: "listed";
        }>;
        participants: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            fromDay: z.ZodString;
            toDay: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        autoPost: z.ZodBoolean;
        state: z.ZodEnum<{
            closed: "closed";
            open: "open";
        }>;
        eligibleBaseMills: z.ZodNumber;
        postedBaseMills: z.ZodNumber;
        balanceMills: z.ZodNumber;
        chargedMills: z.ZodDefault<z.ZodNumber>;
        outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
        eligibleCount: z.ZodNumber;
        distributionsCount: z.ZodNumber;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>;
    savedAt: z.ZodString;
}, z.core.$strip>;
export declare const potsCreatePagePotsBodySchema: z.ZodObject<{
    opensOn: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const potsCreatePagePotsResponseSchema: z.ZodObject<{
    created: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        code: z.ZodString;
        name: z.ZodString;
        modelId: z.ZodNumber;
        modelSlug: z.ZodString;
        modelName: z.ZodString;
        pageIds: z.ZodArray<z.ZodNumber>;
        pageLabels: z.ZodArray<z.ZodString>;
        intakeReasons: z.ZodArray<z.ZodEnum<{
            post_tip: "post_tip";
            campaign: "campaign";
        }>>;
        opensOn: z.ZodString;
        closesOn: z.ZodNullable<z.ZodString>;
        participantsMode: z.ZodEnum<{
            page_workers: "page_workers";
            listed: "listed";
        }>;
        participants: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            fromDay: z.ZodString;
            toDay: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        autoPost: z.ZodBoolean;
        state: z.ZodEnum<{
            closed: "closed";
            open: "open";
        }>;
        eligibleBaseMills: z.ZodNumber;
        postedBaseMills: z.ZodNumber;
        balanceMills: z.ZodNumber;
        chargedMills: z.ZodDefault<z.ZodNumber>;
        outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
        eligibleCount: z.ZodNumber;
        distributionsCount: z.ZodNumber;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>>;
    skippedPageLabels: z.ZodArray<z.ZodString>;
    savedAt: z.ZodString;
}, z.core.$strip>;
export declare const potDistributionPartInputSchema: z.ZodObject<{
    transactionId: z.ZodNumber;
    baseMills: z.ZodNumber;
}, z.core.$strip>;
export declare const potDistributionRequestBodySchema: z.ZodObject<{
    day: z.ZodOptional<z.ZodString>;
    formula: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>>;
    parts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        baseMills: z.ZodNumber;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const potDistributionPostBodySchema: z.ZodObject<{
    day: z.ZodOptional<z.ZodString>;
    formula: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>>;
    parts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        baseMills: z.ZodNumber;
    }, z.core.$strip>>>;
    expectedContentHash: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const potDistributionPreviewResponseSchema: z.ZodObject<{
    potId: z.ZodNumber;
    day: z.ZodString;
    formula: z.ZodObject<{
        kind: z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>;
        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>;
    participants: z.ZodArray<z.ZodString>;
    parts: z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        pageId: z.ZodNumber;
        pageLabel: z.ZodString;
        baseMills: z.ZodNumber;
    }, z.core.$strip>>;
    baseMills: z.ZodNumber;
    lines: z.ZodArray<z.ZodObject<{
        personCode: z.ZodString;
        baseMills: z.ZodNumber;
        basis: z.ZodString;
    }, z.core.$strip>>;
    error: z.ZodNullable<z.ZodObject<{
        reason: z.ZodString;
        message: z.ZodString;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const potDistributionPostResponseSchema: z.ZodObject<{
    distribution: z.ZodObject<{
        id: z.ZodNumber;
        potId: z.ZodNumber;
        day: z.ZodString;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        baseMills: z.ZodNumber;
        lines: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            baseMills: z.ZodNumber;
            basis: z.ZodString;
        }, z.core.$strip>>;
        parts: z.ZodArray<z.ZodObject<{
            transactionId: z.ZodNumber;
            pageId: z.ZodNumber;
            pageLabel: z.ZodString;
            baseMills: z.ZodNumber;
        }, z.core.$strip>>;
        postedAt: z.ZodString;
        postedByName: z.ZodNullable<z.ZodString>;
        reversedAt: z.ZodNullable<z.ZodString>;
        reversedByName: z.ZodNullable<z.ZodString>;
        reversedReason: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    savedAt: z.ZodString;
}, z.core.$strip>;
export declare const potDistributionReverseBodySchema: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
export declare const potDistributionReverseResponseSchema: z.ZodObject<{
    distribution: z.ZodObject<{
        id: z.ZodNumber;
        potId: z.ZodNumber;
        day: z.ZodString;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        baseMills: z.ZodNumber;
        lines: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            baseMills: z.ZodNumber;
            basis: z.ZodString;
        }, z.core.$strip>>;
        parts: z.ZodArray<z.ZodObject<{
            transactionId: z.ZodNumber;
            pageId: z.ZodNumber;
            pageLabel: z.ZodString;
            baseMills: z.ZodNumber;
        }, z.core.$strip>>;
        postedAt: z.ZodString;
        postedByName: z.ZodNullable<z.ZodString>;
        reversedAt: z.ZodNullable<z.ZodString>;
        reversedByName: z.ZodNullable<z.ZodString>;
        reversedReason: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    savedAt: z.ZodString;
}, z.core.$strip>;
export declare const agentPotDistributionsFeedQuerySchema: z.ZodObject<{
    since: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const agentPotDistributionFeedItemSchema: z.ZodObject<{
    seq: z.ZodNumber;
    change: z.ZodEnum<{
        posted: "posted";
        reversed: "reversed";
    }>;
    at: z.ZodString;
    distribution: z.ZodObject<{
        id: z.ZodNumber;
        pot: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodString;
            modelSlug: z.ZodString;
        }, z.core.$strip>;
        day: z.ZodString;
        formula: z.ZodObject<{
            kind: z.ZodEnum<{
                equal: "equal";
                weights: "weights";
                manual: "manual";
            }>;
            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>;
        inflows: z.ZodArray<z.ZodObject<{
            transactionId: z.ZodNumber;
            pageLabel: z.ZodString;
            baseMills: z.ZodNumber;
        }, z.core.$strip>>;
        baseMills: z.ZodNumber;
        lines: z.ZodArray<z.ZodObject<{
            personCode: z.ZodString;
            baseMills: z.ZodNumber;
            basis: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const agentPotDistributionsFeedResponseSchema: z.ZodObject<{
    changes: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        change: z.ZodEnum<{
            posted: "posted";
            reversed: "reversed";
        }>;
        at: z.ZodString;
        distribution: z.ZodObject<{
            id: z.ZodNumber;
            pot: z.ZodObject<{
                code: z.ZodString;
                name: z.ZodString;
                modelSlug: z.ZodString;
            }, z.core.$strip>;
            day: z.ZodString;
            formula: z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strip>;
            inflows: z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                pageLabel: z.ZodString;
                baseMills: z.ZodNumber;
            }, z.core.$strip>>;
            baseMills: z.ZodNumber;
            lines: z.ZodArray<z.ZodObject<{
                personCode: z.ZodString;
                baseMills: z.ZodNumber;
                basis: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    held: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        distributionId: z.ZodNumber;
        modelSlug: z.ZodString;
        pageLabels: z.ZodArray<z.ZodString>;
        reason: z.ZodEnum<{
            page_outside_key: "page_outside_key";
        }>;
    }, z.core.$strip>>;
    next: z.ZodString;
    more: z.ZodBoolean;
    serverNow: z.ZodString;
}, z.core.$strip>;
/** The widest window: the same as «Мои деньги» (`accountPay`). */
export declare const ACCOUNT_POTS_MAX_DAYS = 61;
export declare const accountPotsQuerySchema: z.ZodObject<{
    from: z.ZodString;
    to: z.ZodString;
}, z.core.$strip>;
/** A pot the caller participates in. Only their own share and aggregate figures, never a colleague's line. */
export declare const accountPotSchema: z.ZodObject<{
    code: z.ZodString;
    name: z.ZodString;
    pageLabels: z.ZodArray<z.ZodString>;
    mineMills: z.ZodNumber;
    distributedMills: z.ZodNumber;
    balanceMills: z.ZodNullable<z.ZodNumber>;
    distributions: z.ZodNumber;
    lastSplit: z.ZodNullable<z.ZodNumber>;
    lastFormula: z.ZodNullable<z.ZodEnum<{
        equal: "equal";
        weights: "weights";
        manual: "manual";
    }>>;
    pendingMills: z.ZodNumber;
    chargeOutstandingMills: z.ZodDefault<z.ZodNumber>;
    participantToday: z.ZodBoolean;
}, z.core.$strip>;
export declare const accountPotsResponseSchema: z.ZodObject<{
    on: z.ZodBoolean;
    potsFrom: z.ZodNullable<z.ZodString>;
    from: z.ZodString;
    to: z.ZodString;
    totalMills: z.ZodNumber;
    distributedMills: z.ZodNumber;
    pendingMills: z.ZodNumber;
    pots: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        name: z.ZodString;
        pageLabels: z.ZodArray<z.ZodString>;
        mineMills: z.ZodNumber;
        distributedMills: z.ZodNumber;
        balanceMills: z.ZodNullable<z.ZodNumber>;
        distributions: z.ZodNumber;
        lastSplit: z.ZodNullable<z.ZodNumber>;
        lastFormula: z.ZodNullable<z.ZodEnum<{
            equal: "equal";
            weights: "weights";
            manual: "manual";
        }>>;
        pendingMills: z.ZodNumber;
        chargeOutstandingMills: z.ZodDefault<z.ZodNumber>;
        participantToday: z.ZodBoolean;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type AccountPotsQuery = z.infer<typeof accountPotsQuerySchema>;
export type AccountPot = z.infer<typeof accountPotSchema>;
export type AccountPotsResponse = z.infer<typeof accountPotsResponseSchema>;
export type PotFormula = z.infer<typeof potFormulaSchema>;
export type PotParticipantPeriod = z.infer<typeof potParticipantPeriodSchema>;
export type PotDistributionLine = z.infer<typeof potDistributionLineSchema>;
export type PotSummary = z.infer<typeof potSummarySchema>;
export type PotUnroutedSale = z.infer<typeof potUnroutedSaleSchema>;
export type LegacyLedgerPot = z.infer<typeof legacyLedgerPotSchema>;
export type PotDistributionItem = z.infer<typeof potDistributionItemSchema>;
export type PotChargeItem = z.infer<typeof potChargeItemSchema>;
export type PotEligibleSale = z.infer<typeof potEligibleSaleSchema>;
export type PotsListResponse = z.infer<typeof potsListResponseSchema>;
export type PotDetailResponse = z.infer<typeof potDetailResponseSchema>;
export type PotCreateBody = z.infer<typeof potCreateBodySchema>;
export type PotUpdateBody = z.infer<typeof potUpdateBodySchema>;
export type PotDistributionPreviewResponse = z.infer<typeof potDistributionPreviewResponseSchema>;
export type AgentPotDistributionFeedItem = z.infer<typeof agentPotDistributionFeedItemSchema>;
export type AgentPotDistributionsFeedResponse = z.infer<typeof agentPotDistributionsFeedResponseSchema>;
export declare const potsRouteSchemas: {
    readonly potsList: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Workboard pots list, computed base balances, unrouted pot sales, and legacy ledger pots archive";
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                potsFrom: z.ZodNullable<z.ZodString>;
                pots: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    name: z.ZodString;
                    modelId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    pageIds: z.ZodArray<z.ZodNumber>;
                    pageLabels: z.ZodArray<z.ZodString>;
                    intakeReasons: z.ZodArray<z.ZodEnum<{
                        post_tip: "post_tip";
                        campaign: "campaign";
                    }>>;
                    opensOn: z.ZodString;
                    closesOn: z.ZodNullable<z.ZodString>;
                    participantsMode: z.ZodEnum<{
                        page_workers: "page_workers";
                        listed: "listed";
                    }>;
                    participants: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        fromDay: z.ZodString;
                        toDay: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    autoPost: z.ZodBoolean;
                    state: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                    }>;
                    eligibleBaseMills: z.ZodNumber;
                    postedBaseMills: z.ZodNumber;
                    balanceMills: z.ZodNumber;
                    chargedMills: z.ZodDefault<z.ZodNumber>;
                    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                    eligibleCount: z.ZodNumber;
                    distributionsCount: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>>;
                unroutedCount: z.ZodNumber;
                unroutedBaseMills: z.ZodNumber;
                unrouted: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    modelSlug: z.ZodString;
                    kind: z.ZodString;
                    occurredAt: z.ZodString;
                    day: z.ZodString;
                    netMills: z.ZodNumber;
                    remainingBaseMills: z.ZodNumber;
                    reason: z.ZodString;
                    pot: z.ZodNullable<z.ZodString>;
                    why: z.ZodEnum<{
                        unknown_code: "unknown_code";
                        closed_or_outside: "closed_or_outside";
                        no_matching_page_pot: "no_matching_page_pot";
                        ambiguous_page_pot: "ambiguous_page_pot";
                    }>;
                    matchingPotCodes: z.ZodArray<z.ZodString>;
                }, z.core.$strip>>;
                models: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    slug: z.ZodString;
                    name: z.ZodString;
                    pages: z.ZodArray<z.ZodObject<{
                        id: z.ZodNumber;
                        label: z.ZodString;
                        platform: z.ZodString;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                people: z.ZodArray<z.ZodObject<{
                    code: z.ZodString;
                    displayName: z.ZodString;
                    role: z.ZodString;
                    state: z.ZodString;
                }, z.core.$strip>>;
                legacyArchive: z.ZodObject<{
                    available: z.ZodBoolean;
                    error: z.ZodNullable<z.ZodString>;
                    pots: z.ZodArray<z.ZodObject<{
                        slug: z.ZodString;
                        name: z.ZodString;
                        model: z.ZodString;
                        pages: z.ZodArray<z.ZodString>;
                        startsAt: z.ZodString;
                        endsAt: z.ZodNullable<z.ZodString>;
                        status: z.ZodString;
                        sales: z.ZodNumber;
                        netMills: z.ZodNumber;
                        participants: z.ZodArray<z.ZodObject<{
                            person: z.ZodString;
                            from: z.ZodString;
                            to: z.ZodNullable<z.ZodString>;
                        }, z.core.$strip>>;
                    }, z.core.$strip>>;
                }, z.core.$strip>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potDetail: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Single pot detail: eligible sales with remaining base, active participants, and distributions";
        readonly params: z.ZodObject<{
            potId: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly querystring: z.ZodObject<{
            day: z.ZodOptional<z.ZodString>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                potsFrom: z.ZodNullable<z.ZodString>;
                pot: z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    name: z.ZodString;
                    modelId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    pageIds: z.ZodArray<z.ZodNumber>;
                    pageLabels: z.ZodArray<z.ZodString>;
                    intakeReasons: z.ZodArray<z.ZodEnum<{
                        post_tip: "post_tip";
                        campaign: "campaign";
                    }>>;
                    opensOn: z.ZodString;
                    closesOn: z.ZodNullable<z.ZodString>;
                    participantsMode: z.ZodEnum<{
                        page_workers: "page_workers";
                        listed: "listed";
                    }>;
                    participants: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        fromDay: z.ZodString;
                        toDay: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    autoPost: z.ZodBoolean;
                    state: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                    }>;
                    eligibleBaseMills: z.ZodNumber;
                    postedBaseMills: z.ZodNumber;
                    balanceMills: z.ZodNumber;
                    chargedMills: z.ZodDefault<z.ZodNumber>;
                    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                    eligibleCount: z.ZodNumber;
                    distributionsCount: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>;
                activeParticipants: z.ZodArray<z.ZodString>;
                sales: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    kind: z.ZodString;
                    occurredAt: z.ZodString;
                    day: z.ZodString;
                    netMills: z.ZodNumber;
                    distributedElsewhereMills: z.ZodNumber;
                    distributedHereMills: z.ZodNumber;
                    absorbedElsewhereMills: z.ZodDefault<z.ZodNumber>;
                    absorbedHereMills: z.ZodDefault<z.ZodNumber>;
                    remainingBaseMills: z.ZodNumber;
                    chargebackHeld: z.ZodDefault<z.ZodBoolean>;
                    reason: z.ZodString;
                }, z.core.$strip>>;
                distributions: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    potId: z.ZodNumber;
                    day: z.ZodString;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    baseMills: z.ZodNumber;
                    lines: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        baseMills: z.ZodNumber;
                        basis: z.ZodString;
                    }, z.core.$strip>>;
                    parts: z.ZodArray<z.ZodObject<{
                        transactionId: z.ZodNumber;
                        pageId: z.ZodNumber;
                        pageLabel: z.ZodString;
                        baseMills: z.ZodNumber;
                    }, z.core.$strip>>;
                    postedAt: z.ZodString;
                    postedByName: z.ZodNullable<z.ZodString>;
                    reversedAt: z.ZodNullable<z.ZodString>;
                    reversedByName: z.ZodNullable<z.ZodString>;
                    reversedReason: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                charges: z.ZodDefault<z.ZodArray<z.ZodObject<{
                    deductionId: z.ZodNumber;
                    reversalId: z.ZodNumber;
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    fanName: z.ZodNullable<z.ZodString>;
                    countedBaseMills: z.ZodNumber;
                    baseMills: z.ZodNumber;
                    absorbedMills: z.ZodNumber;
                    outstandingMills: z.ZodNumber;
                    state: z.ZodEnum<{
                        cancelled: "cancelled";
                        active: "active";
                    }>;
                    decidedAt: z.ZodString;
                }, z.core.$strip>>>;
                contentHash: z.ZodOptional<z.ZodString>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potCreate: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Create a Workboard pot (page pot or event pot)";
        readonly body: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodString;
            modelId: z.ZodNumber;
            pageIds: z.ZodArray<z.ZodNumber>;
            intakeReasons: z.ZodDefault<z.ZodArray<z.ZodEnum<{
                post_tip: "post_tip";
                campaign: "campaign";
            }>>>;
            opensOn: z.ZodString;
            closesOn: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            participantsMode: z.ZodEnum<{
                page_workers: "page_workers";
                listed: "listed";
            }>;
            participants: z.ZodDefault<z.ZodArray<z.ZodObject<{
                personCode: z.ZodString;
                fromDay: z.ZodString;
                toDay: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>>;
            formula: z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strip>;
            autoPost: z.ZodDefault<z.ZodBoolean>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                pot: z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    name: z.ZodString;
                    modelId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    pageIds: z.ZodArray<z.ZodNumber>;
                    pageLabels: z.ZodArray<z.ZodString>;
                    intakeReasons: z.ZodArray<z.ZodEnum<{
                        post_tip: "post_tip";
                        campaign: "campaign";
                    }>>;
                    opensOn: z.ZodString;
                    closesOn: z.ZodNullable<z.ZodString>;
                    participantsMode: z.ZodEnum<{
                        page_workers: "page_workers";
                        listed: "listed";
                    }>;
                    participants: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        fromDay: z.ZodString;
                        toDay: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    autoPost: z.ZodBoolean;
                    state: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                    }>;
                    eligibleBaseMills: z.ZodNumber;
                    postedBaseMills: z.ZodNumber;
                    balanceMills: z.ZodNumber;
                    chargedMills: z.ZodDefault<z.ZodNumber>;
                    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                    eligibleCount: z.ZodNumber;
                    distributionsCount: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potUpdate: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Edit an open Workboard pot and enqueue affected days for re-routing";
        readonly params: z.ZodObject<{
            potId: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            name: z.ZodOptional<z.ZodString>;
            pageIds: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
            intakeReasons: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                post_tip: "post_tip";
                campaign: "campaign";
            }>>>;
            opensOn: z.ZodOptional<z.ZodString>;
            closesOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            participantsMode: z.ZodOptional<z.ZodEnum<{
                page_workers: "page_workers";
                listed: "listed";
            }>>;
            participants: z.ZodOptional<z.ZodArray<z.ZodObject<{
                personCode: z.ZodString;
                fromDay: z.ZodString;
                toDay: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>>;
            formula: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strip>>;
            autoPost: z.ZodOptional<z.ZodBoolean>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                pot: z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    name: z.ZodString;
                    modelId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    pageIds: z.ZodArray<z.ZodNumber>;
                    pageLabels: z.ZodArray<z.ZodString>;
                    intakeReasons: z.ZodArray<z.ZodEnum<{
                        post_tip: "post_tip";
                        campaign: "campaign";
                    }>>;
                    opensOn: z.ZodString;
                    closesOn: z.ZodNullable<z.ZodString>;
                    participantsMode: z.ZodEnum<{
                        page_workers: "page_workers";
                        listed: "listed";
                    }>;
                    participants: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        fromDay: z.ZodString;
                        toDay: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    autoPost: z.ZodBoolean;
                    state: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                    }>;
                    eligibleBaseMills: z.ZodNumber;
                    postedBaseMills: z.ZodNumber;
                    balanceMills: z.ZodNumber;
                    chargedMills: z.ZodDefault<z.ZodNumber>;
                    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                    eligibleCount: z.ZodNumber;
                    distributionsCount: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potClose: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Close an open Workboard pot";
        readonly params: z.ZodObject<{
            potId: z.ZodCoercedNumber<unknown>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                pot: z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    name: z.ZodString;
                    modelId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    pageIds: z.ZodArray<z.ZodNumber>;
                    pageLabels: z.ZodArray<z.ZodString>;
                    intakeReasons: z.ZodArray<z.ZodEnum<{
                        post_tip: "post_tip";
                        campaign: "campaign";
                    }>>;
                    opensOn: z.ZodString;
                    closesOn: z.ZodNullable<z.ZodString>;
                    participantsMode: z.ZodEnum<{
                        page_workers: "page_workers";
                        listed: "listed";
                    }>;
                    participants: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        fromDay: z.ZodString;
                        toDay: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    autoPost: z.ZodBoolean;
                    state: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                    }>;
                    eligibleBaseMills: z.ZodNumber;
                    postedBaseMills: z.ZodNumber;
                    balanceMills: z.ZodNumber;
                    chargedMills: z.ZodDefault<z.ZodNumber>;
                    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                    eligibleCount: z.ZodNumber;
                    distributionsCount: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potsCreatePagePots: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Create default auto-post equal page pots for every active page without one";
        readonly body: z.ZodObject<{
            opensOn: z.ZodOptional<z.ZodString>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                created: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    name: z.ZodString;
                    modelId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    pageIds: z.ZodArray<z.ZodNumber>;
                    pageLabels: z.ZodArray<z.ZodString>;
                    intakeReasons: z.ZodArray<z.ZodEnum<{
                        post_tip: "post_tip";
                        campaign: "campaign";
                    }>>;
                    opensOn: z.ZodString;
                    closesOn: z.ZodNullable<z.ZodString>;
                    participantsMode: z.ZodEnum<{
                        page_workers: "page_workers";
                        listed: "listed";
                    }>;
                    participants: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        fromDay: z.ZodString;
                        toDay: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    autoPost: z.ZodBoolean;
                    state: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                    }>;
                    eligibleBaseMills: z.ZodNumber;
                    postedBaseMills: z.ZodNumber;
                    balanceMills: z.ZodNumber;
                    chargedMills: z.ZodDefault<z.ZodNumber>;
                    outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                    eligibleCount: z.ZodNumber;
                    distributionsCount: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>>;
                skippedPageLabels: z.ZodArray<z.ZodString>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potDistributionPreview: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Pure preview of a pot distribution (no DB write)";
        readonly params: z.ZodObject<{
            potId: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            day: z.ZodOptional<z.ZodString>;
            formula: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strip>>;
            parts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                baseMills: z.ZodNumber;
            }, z.core.$strip>>>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                potId: z.ZodNumber;
                day: z.ZodString;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                participants: z.ZodArray<z.ZodString>;
                parts: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    baseMills: z.ZodNumber;
                }, z.core.$strip>>;
                baseMills: z.ZodNumber;
                lines: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    baseMills: z.ZodNumber;
                    basis: z.ZodString;
                }, z.core.$strip>>;
                error: z.ZodNullable<z.ZodObject<{
                    reason: z.ZodString;
                    message: z.ZodString;
                }, z.core.$strip>>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potDistributionPost: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Post an immutable pot distribution under the global pot lock";
        readonly params: z.ZodObject<{
            potId: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            day: z.ZodOptional<z.ZodString>;
            formula: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strip>>;
            parts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                baseMills: z.ZodNumber;
            }, z.core.$strip>>>;
            expectedContentHash: z.ZodOptional<z.ZodString>;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                distribution: z.ZodObject<{
                    id: z.ZodNumber;
                    potId: z.ZodNumber;
                    day: z.ZodString;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    baseMills: z.ZodNumber;
                    lines: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        baseMills: z.ZodNumber;
                        basis: z.ZodString;
                    }, z.core.$strip>>;
                    parts: z.ZodArray<z.ZodObject<{
                        transactionId: z.ZodNumber;
                        pageId: z.ZodNumber;
                        pageLabel: z.ZodString;
                        baseMills: z.ZodNumber;
                    }, z.core.$strip>>;
                    postedAt: z.ZodString;
                    postedByName: z.ZodNullable<z.ZodString>;
                    reversedAt: z.ZodNullable<z.ZodString>;
                    reversedByName: z.ZodNullable<z.ZodString>;
                    reversedReason: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly potDistributionReverse: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["pots"];
        readonly summary: "Reverse a posted pot distribution with a mandatory reason, restoring remaining base";
        readonly params: z.ZodObject<{
            distributionId: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            reason: z.ZodString;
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
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                distribution: z.ZodObject<{
                    id: z.ZodNumber;
                    potId: z.ZodNumber;
                    day: z.ZodString;
                    formula: z.ZodObject<{
                        kind: z.ZodEnum<{
                            equal: "equal";
                            weights: "weights";
                            manual: "manual";
                        }>;
                        params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                    }, z.core.$strip>;
                    baseMills: z.ZodNumber;
                    lines: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodString;
                        baseMills: z.ZodNumber;
                        basis: z.ZodString;
                    }, z.core.$strip>>;
                    parts: z.ZodArray<z.ZodObject<{
                        transactionId: z.ZodNumber;
                        pageId: z.ZodNumber;
                        pageLabel: z.ZodString;
                        baseMills: z.ZodNumber;
                    }, z.core.$strip>>;
                    postedAt: z.ZodString;
                    postedByName: z.ZodNullable<z.ZodString>;
                    reversedAt: z.ZodNullable<z.ZodString>;
                    reversedByName: z.ZodNullable<z.ZodString>;
                    reversedReason: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly accountPots: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["client"];
        readonly summary: "The caller's pot shares, the totals they came from and the current balances of their active pots";
        readonly description: string;
        readonly querystring: z.ZodObject<{
            from: z.ZodString;
            to: z.ZodString;
        }, z.core.$strip>;
        readonly response: {
            readonly 200: z.ZodObject<{
                on: z.ZodBoolean;
                potsFrom: z.ZodNullable<z.ZodString>;
                from: z.ZodString;
                to: z.ZodString;
                totalMills: z.ZodNumber;
                distributedMills: z.ZodNumber;
                pendingMills: z.ZodNumber;
                pots: z.ZodArray<z.ZodObject<{
                    code: z.ZodString;
                    name: z.ZodString;
                    pageLabels: z.ZodArray<z.ZodString>;
                    mineMills: z.ZodNumber;
                    distributedMills: z.ZodNumber;
                    balanceMills: z.ZodNullable<z.ZodNumber>;
                    distributions: z.ZodNumber;
                    lastSplit: z.ZodNullable<z.ZodNumber>;
                    lastFormula: z.ZodNullable<z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>>;
                    pendingMills: z.ZodNumber;
                    chargeOutstandingMills: z.ZodDefault<z.ZodNumber>;
                    participantToday: z.ZodBoolean;
                }, z.core.$strip>>;
                serverNow: z.ZodString;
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
        };
    };
    readonly agentPotDistributionsFeed: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Feed of posted and reversed Workboard pot distributions after a cursor (Contract K2, needs read:money)";
        readonly description: "Database only. Every posted or reversed pot distribution is placed once committed under an advisory lock so late commits land after the cursor. A distribution is held while any page of its pot or inflows is outside the key's granted pages.";
        readonly querystring: z.ZodObject<{
            since: z.ZodOptional<z.ZodString>;
            limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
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
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                changes: z.ZodArray<z.ZodObject<{
                    seq: z.ZodNumber;
                    change: z.ZodEnum<{
                        posted: "posted";
                        reversed: "reversed";
                    }>;
                    at: z.ZodString;
                    distribution: z.ZodObject<{
                        id: z.ZodNumber;
                        pot: z.ZodObject<{
                            code: z.ZodString;
                            name: z.ZodString;
                            modelSlug: z.ZodString;
                        }, z.core.$strip>;
                        day: z.ZodString;
                        formula: z.ZodObject<{
                            kind: z.ZodEnum<{
                                equal: "equal";
                                weights: "weights";
                                manual: "manual";
                            }>;
                            params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                        }, z.core.$strip>;
                        inflows: z.ZodArray<z.ZodObject<{
                            transactionId: z.ZodNumber;
                            pageLabel: z.ZodString;
                            baseMills: z.ZodNumber;
                        }, z.core.$strip>>;
                        baseMills: z.ZodNumber;
                        lines: z.ZodArray<z.ZodObject<{
                            personCode: z.ZodString;
                            baseMills: z.ZodNumber;
                            basis: z.ZodString;
                        }, z.core.$strip>>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
                held: z.ZodArray<z.ZodObject<{
                    seq: z.ZodNumber;
                    distributionId: z.ZodNumber;
                    modelSlug: z.ZodString;
                    pageLabels: z.ZodArray<z.ZodString>;
                    reason: z.ZodEnum<{
                        page_outside_key: "page_outside_key";
                    }>;
                }, z.core.$strip>>;
                next: z.ZodString;
                more: z.ZodBoolean;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
};
