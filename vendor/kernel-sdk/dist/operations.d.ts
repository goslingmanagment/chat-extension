export declare const kernelOperations: {
    readonly accountChatterStats: {
        readonly method: "GET";
        readonly path: "/api/v1/account/stats";
    };
    readonly accountCurrentShift: {
        readonly method: "GET";
        readonly path: "/api/v1/account/current-shift";
    };
    readonly accountHomePreferences: {
        readonly method: "GET";
        readonly path: "/api/v1/account/home-preferences";
    };
    readonly accountHomePreferencesSet: {
        readonly method: "PUT";
        readonly path: "/api/v1/account/home-preferences";
    };
    readonly accountPay: {
        readonly method: "GET";
        readonly path: "/api/v1/account/pay";
    };
    readonly accountPayoutDetailsSet: {
        readonly method: "PUT";
        readonly path: "/api/v1/account/payout-details";
    };
    readonly accountPots: {
        readonly method: "GET";
        readonly path: "/api/v1/account/pots";
    };
    readonly accountReports: {
        readonly method: "GET";
        readonly path: "/api/v1/account/reports";
    };
    readonly accountShiftJournal: {
        readonly method: "GET";
        readonly path: "/api/v1/account/shift-journal";
    };
    readonly accountShiftLive: {
        readonly method: "GET";
        readonly path: "/api/v1/account/shift-live";
    };
    readonly accountShiftNumbers: {
        readonly method: "GET";
        readonly path: "/api/v1/account/shift-numbers";
    };
    readonly accountShifts: {
        readonly method: "GET";
        readonly path: "/api/v1/account/shifts";
    };
    readonly accountStart: {
        readonly method: "GET";
        readonly path: "/api/v1/account/start";
    };
    readonly adminAiAccountUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/ai/accounts/:accountId";
    };
    readonly adminAiAccountsList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/accounts";
    };
    readonly adminAiChatterLimitUpdate: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/ai/chatter-limits/:userId";
    };
    readonly adminAiChatterLimits: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/chatter-limits";
    };
    readonly adminAiPersonaArchive: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/ai/personas/:key";
    };
    readonly adminAiPersonaCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ai/personas";
    };
    readonly adminAiPersonaOpenerCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ai/personas/:key/openers";
    };
    readonly adminAiPersonaOpenerUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/ai/personas/:key/openers/:id";
    };
    readonly adminAiPersonaOpenersList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/personas/:key/openers";
    };
    readonly adminAiPersonaUpdate: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/ai/personas/:key";
    };
    readonly adminAiPersonasList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/personas";
    };
    readonly adminAiReconciliation: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/reconciliation";
    };
    readonly adminAiReconciliationImport: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ai/reconciliation/import";
    };
    readonly adminAiReconciliationKeyUpdate: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/ai/reconciliation/keys";
    };
    readonly adminAiSpend: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/spend";
    };
    readonly adminAiSpendLogins: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/spend/logins";
    };
    readonly adminAssignPage: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/users/by-id/:userId/pages";
    };
    readonly adminChatterUsage: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/usage/chatters";
    };
    readonly adminClientHealth: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/client-health";
    };
    readonly adminConfig: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/config";
    };
    readonly adminConfigClear: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/config/:key";
    };
    readonly adminConfigUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/config";
    };
    readonly adminConnections: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/connections";
    };
    readonly adminConnectivityReport: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/connectivity-reports/:receiptId";
    };
    readonly adminConnectivityReports: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/connectivity-reports";
    };
    readonly adminCreateAccountLink: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/users/by-id/:userId/links";
    };
    readonly adminCreateInvite: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/invites";
    };
    readonly adminCreateModel: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/models";
    };
    readonly adminCreatePage: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages";
    };
    readonly adminDbStats: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/db/stats";
    };
    readonly adminDeactivateUser: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/users/by-id/:userId/deactivate";
    };
    readonly adminDeleteModel: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/models/:modelSlug";
    };
    readonly adminDeletePage: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/pages/:pageLabel";
    };
    readonly adminDeleteUser: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/users/by-id/:userId";
    };
    readonly adminDiagTicketIssue: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/diag-tickets";
    };
    readonly adminDiagTicketRevoke: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/diag-tickets/:id/revoke";
    };
    readonly adminDiagTickets: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/diag-tickets";
    };
    readonly adminFollowersReconcileOverrideApply: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/followers-reconcile/blast-radius/apply";
    };
    readonly adminFollowersReconcileOverridePreview: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/followers-reconcile/blast-radius/preview";
    };
    readonly adminFollowersReconcileReset: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/followers-reconcile/reset";
    };
    readonly adminIncidents: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/incidents";
    };
    readonly adminListAccountLinks: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/users/by-id/:userId/links";
    };
    readonly adminListDeviceTokens: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/users/by-id/:userId/device-tokens";
    };
    readonly adminListUsers: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/users";
    };
    readonly adminLogs: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/logs";
    };
    readonly adminModelApplication: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/model-applications/:ref";
    };
    readonly adminModelApplications: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/model-applications";
    };
    readonly adminModelForbiddenWordAdd: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/models/:modelSlug/forbidden-words";
    };
    readonly adminModelForbiddenWordRemove: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/models/:modelSlug/forbidden-words/:id";
    };
    readonly adminModelForbiddenWords: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/forbidden-words";
    };
    readonly adminModels: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/models";
    };
    readonly adminOfapiBindingRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/bindings";
    };
    readonly adminOfapiCaptureAttemptResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/capture/attempts/:attemptId/resolve";
    };
    readonly adminOfapiCaptureControl: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/capture/controls";
    };
    readonly adminOfapiCaptureJobCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/capture/jobs/:jobId/cancel";
    };
    readonly adminOfapiCaptureJobReplay: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/capture/jobs/:jobId/replay";
    };
    readonly adminOfapiCaptureJobsSeed: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/capture-jobs/seed";
    };
    readonly adminOfapiCaptureOperatorStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/capture/operator";
    };
    readonly adminOfapiCoverageRevoke: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/capture/coverage/:pageId/:chatId/revoke";
    };
    readonly adminOfapiCredentialPreflight: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/webhook/preflight";
    };
    readonly adminOfapiCreditsDaily: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/credits/daily";
    };
    readonly adminOfapiCreditsLedger: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/credits/ledger";
    };
    readonly adminOfapiCreditsLedgerCsv: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/credits/ledger.csv";
    };
    readonly adminOfapiCreditsSummary: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/credits/summary";
    };
    readonly adminOfapiDmColdArchiveStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/dm-archive/status";
    };
    readonly adminOfapiExportArtifactCapture: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/export-quotes/:jobId/capture-artifact";
    };
    readonly adminOfapiExportCreateReconcile: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/export-quotes/:jobId/reconcile-create";
    };
    readonly adminOfapiExportPilotApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/export-quotes/:jobId/approve-pilot";
    };
    readonly adminOfapiExportQuoteCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/export-quotes/:jobId/cancel";
    };
    readonly adminOfapiExportQuoteStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/export-quotes/:jobId";
    };
    readonly adminOfapiExportQuotesCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/export-quotes";
    };
    readonly adminOfapiSpendComparison: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/spend/comparison";
    };
    readonly adminOfapiWebhookCollectionPolicy: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/webhook/collection-policy";
    };
    readonly adminOfapiWebhookCollectionPolicyApply: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/collection-policy/apply";
    };
    readonly adminOfapiWebhookCollectionPolicySave: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/ofapi/webhook/collection-policy";
    };
    readonly adminOfapiWebhookDeliveries: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/webhook/deliveries";
    };
    readonly adminOfapiWebhookDeliverySync: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/deliveries/sync";
    };
    readonly adminOfapiWebhookEventCatalog: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/webhook/event-catalog";
    };
    readonly adminOfapiWebhookEventCatalogRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/event-catalog/refresh";
    };
    readonly adminOfapiWebhookReconcile: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/reconcile";
    };
    readonly adminOfapiWebhookRedeliver: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/deliveries/redeliver";
    };
    readonly adminOfapiWebhookRegister: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook";
    };
    readonly adminOfapiWebhookReplay: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/webhook/replay";
    };
    readonly adminOfapiWebhookStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/webhook";
    };
    readonly adminPageChangeApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes/:id/approve";
    };
    readonly adminPageChangeDiscard: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes/:id/discard";
    };
    readonly adminPageChangeList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes";
    };
    readonly adminPageChangePrepare: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes";
    };
    readonly adminPageChangeResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes/:id/resolve";
    };
    readonly adminPageChangeShow: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes/:id";
    };
    readonly adminPageChangeUndo: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes/:id/undo";
    };
    readonly adminPageManageState: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/pages/:pageLabel/page-changes/state";
    };
    readonly adminPageManageSwitch: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/manage";
    };
    readonly adminPages: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/pages";
    };
    readonly adminPeopleProposals: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/people-proposals";
    };
    readonly adminPerson: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/people/:code";
    };
    readonly adminPersonCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/people";
    };
    readonly adminPersonImportNoteSettle: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/people/:code/import-notes/settle";
    };
    readonly adminPersonPayTermSet: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/people/:code/pay-terms";
    };
    readonly adminPersonProposalDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/people-proposals/:proposalId/decide";
    };
    readonly adminPersonUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/people/:code";
    };
    readonly adminPublicationApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/approve";
    };
    readonly adminPublicationCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/:id/cancel";
    };
    readonly adminPublicationCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications";
    };
    readonly adminPublicationDeletePost: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/:id/delete-post";
    };
    readonly adminPublicationFileGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/publications/files/:fileId";
    };
    readonly adminPublicationFileList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/publications/files";
    };
    readonly adminPublicationFileUpload: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/files";
    };
    readonly adminPublicationGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/publications/:id";
    };
    readonly adminPublicationList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/publications";
    };
    readonly adminPublicationQueueList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/publications/queue";
    };
    readonly adminPublicationQueueRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/queue/refresh";
    };
    readonly adminPublicationReplace: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/:id/replace";
    };
    readonly adminPublicationResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/:id/resolve";
    };
    readonly adminPublicationSettingsList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/publications/settings";
    };
    readonly adminPublicationSettingsUpdate: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/publications/settings/:pageLabel";
    };
    readonly adminPublicationUpdate: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/publications/:id";
    };
    readonly adminPublicationWithdraw: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/:id/withdraw";
    };
    readonly adminPublicationWithdrawPage: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/publications/withdraw-page";
    };
    readonly adminQueueJobs: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/queue/jobs";
    };
    readonly adminReactivateUser: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/users/by-id/:userId/reactivate";
    };
    readonly adminRevokeAccountLink: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/users/by-id/:userId/links/:linkId/revoke";
    };
    readonly adminRevokeDeviceToken: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/users/by-id/:userId/device-tokens/:tokenId";
    };
    readonly adminRevokeDeviceTokens: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/users/by-id/:userId/device-tokens";
    };
    readonly adminSyncBlockPause: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/blocks/pause";
    };
    readonly adminSyncBlockReset: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/blocks/reset";
    };
    readonly adminSyncBlockResume: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/blocks/resume";
    };
    readonly adminSyncBlockTrigger: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/blocks/trigger";
    };
    readonly adminSyncRunDetail: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/sync/runs/:runId";
    };
    readonly adminSyncTrigger: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/sync/trigger";
    };
    readonly adminTerminateAllAccess: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/users/by-id/:userId/terminate-access";
    };
    readonly adminUnassignPage: {
        readonly method: "DELETE";
        readonly path: "/api/v1/admin/users/by-id/:userId/pages/:pageLabel";
    };
    readonly adminUpdateModel: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/models/:modelSlug";
    };
    readonly adminUpdatePage: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/pages/:pageLabel";
    };
    readonly adminVerifyCredentials: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/credentials/verify";
    };
    readonly adminVerifyPage: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/pages/:pageLabel/verify";
    };
    readonly adminVoiceAccount: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ai/voice-account";
    };
    readonly agentCapabilities: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/capabilities";
    };
    readonly agentCoverage: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/coverage";
    };
    readonly agentCrossSpenders: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/cross-spenders";
    };
    readonly agentCustomCandidates: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/custom-candidates";
    };
    readonly agentCustomCards: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/custom-orders/cards";
    };
    readonly agentCustomEvents: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/custom-orders/events";
    };
    readonly agentCustomFindingAct: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/custom-findings/:findingId";
    };
    readonly agentCustomFindings: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/custom-findings";
    };
    readonly agentCustomOrderCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/custom-orders";
    };
    readonly agentCustomOrderUpdate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/custom-orders/:code";
    };
    readonly agentCustomOrders: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/custom-orders";
    };
    readonly agentCustomStatuses: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/custom-statuses";
    };
    readonly agentDatasetQuery: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/datasets/:dataset/query";
    };
    readonly agentErasuresFeed: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/erasures";
    };
    readonly agentFanQueueAppend: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/fan-queues/:queueId/fans";
    };
    readonly agentFanQueueCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/fan-queues";
    };
    readonly agentFanQueueGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/fan-queues/:queueId";
    };
    readonly agentFanQueueList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/fan-queues";
    };
    readonly agentFanQueuePreview: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/fan-queues/preview";
    };
    readonly agentFanQueueUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/agent/fan-queues/:queueId";
    };
    readonly agentFanWatch: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/team/fan-watch";
    };
    readonly agentHistoryRequestCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/history-requests/:requestRef/cancel";
    };
    readonly agentHistoryRequestCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/history-requests";
    };
    readonly agentHistoryRequestGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/history-requests/:requestRef";
    };
    readonly agentHistoryRequestList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/history-requests";
    };
    readonly agentHydrationRequestCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/threads/:conversationRef/hydration-requests";
    };
    readonly agentHydrationRequestDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/hydration-requests/:requestRef/decision";
    };
    readonly agentHydrationRequestGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/hydration-requests/:requestRef";
    };
    readonly agentHydrationRequestList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/hydration-requests";
    };
    readonly agentKeyCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/keys";
    };
    readonly agentKeyIntrospect: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/keys/introspect";
    };
    readonly agentKeyList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/keys";
    };
    readonly agentKeyReplace: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/keys/:id/replace";
    };
    readonly agentKeyRevoke: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/keys/:id/revoke";
    };
    readonly agentKeyUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/agent/keys/:id";
    };
    readonly agentMatterClose: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/matters/close";
    };
    readonly agentMatterComment: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/matters/comment";
    };
    readonly agentMatterOpen: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/matters";
    };
    readonly agentMediaLookCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/media-looks";
    };
    readonly agentMediaLookGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/media-looks/:lookId";
    };
    readonly agentObservationPayload: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/observations/:observationRef/payload";
    };
    readonly agentObservations: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/observations";
    };
    readonly agentPageChangeApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes/:id/approve";
    };
    readonly agentPageChangeDiscard: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes/:id/discard";
    };
    readonly agentPageChangeList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes";
    };
    readonly agentPageChangePrepare: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes";
    };
    readonly agentPageChangeResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes/:id/resolve";
    };
    readonly agentPageChangeShow: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes/:id";
    };
    readonly agentPageChangeUndo: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes/:id/undo";
    };
    readonly agentPageManageState: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/page-changes/state";
    };
    readonly agentPeople: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/people";
    };
    readonly agentPerson: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/people/:platform/:platformUserId";
    };
    readonly agentPersonProposalCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/people/proposals";
    };
    readonly agentPersonProposals: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/people/proposals";
    };
    readonly agentPersonTimeline: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/people/:platform/:platformUserId/timeline";
    };
    readonly agentPostDelete: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/posts/:postRef/delete";
    };
    readonly agentPostWithdraw: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/posts/:postRef/withdraw";
    };
    readonly agentPotDistributionsFeed: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pot-distributions/feed";
    };
    readonly agentPublicationApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/publications/approve";
    };
    readonly agentPublicationCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/publications/:id/cancel";
    };
    readonly agentPublicationChanges: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/publications/changes";
    };
    readonly agentPublicationCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/publications";
    };
    readonly agentPublicationFileLookup: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-files/lookup";
    };
    readonly agentPublicationFileUpload: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-files";
    };
    readonly agentPublicationGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/publications/:id";
    };
    readonly agentPublicationList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/publications";
    };
    readonly agentPublicationMedia: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-media";
    };
    readonly agentPublicationQueue: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-queue";
    };
    readonly agentPublicationQueueRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-queue/refresh";
    };
    readonly agentPublicationStatuses: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-statuses";
    };
    readonly agentPublicationTargets: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/publication-targets";
    };
    readonly agentPublicationUpdate: {
        readonly method: "PUT";
        readonly path: "/api/v1/agent/publications/:id";
    };
    readonly agentPublicationWithdraw: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/publications/:id/withdraw";
    };
    readonly agentReportList: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/reports";
    };
    readonly agentReportPut: {
        readonly method: "PUT";
        readonly path: "/api/v1/agent/reports/:slug";
    };
    readonly agentResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/resolve";
    };
    readonly agentReversalDeductions: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/reversal-deductions";
    };
    readonly agentSaleAppeal: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-appeals";
    };
    readonly agentSaleChain: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/team/sale-chain";
    };
    readonly agentSaleClaimAnswer: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-claims/answer";
    };
    readonly agentSaleClaims: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-claims";
    };
    readonly agentSaleContext: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/team/sale-context";
    };
    readonly agentSaleDecisionAdd: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-decisions";
    };
    readonly agentSaleDecisionApplied: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-decisions/applied";
    };
    readonly agentSaleDecisionCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-decisions/cancel";
    };
    readonly agentSaleDecisions: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-decisions";
    };
    readonly agentSaleDecisionsFeed: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-decisions/feed";
    };
    readonly agentSaleDisputeOpen: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-disputes";
    };
    readonly agentSaleDisputes: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-disputes";
    };
    readonly agentSaleHomesFeed: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-homes/feed";
    };
    readonly agentSaleQuestionAnswer: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-questions/answer";
    };
    readonly agentSaleQuestionAsk: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-questions";
    };
    readonly agentSaleQuestionClose: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-questions/close";
    };
    readonly agentSaleQuestions: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-questions";
    };
    readonly agentSaleVerdict: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-disputes/:transactionId/verdict";
    };
    readonly agentSaleVerdictAnnounce: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/sale-disputes/:decisionId/announce";
    };
    readonly agentSaleVerdictsUnannounced: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sale-disputes/unannounced";
    };
    readonly agentSearchMessages: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/search/messages";
    };
    readonly agentSendCoverage: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/team/send-coverage";
    };
    readonly agentShiftReport: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/shift-reports/draft";
    };
    readonly agentShiftReportCheckAnswer: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/shift-reports/checks/:candidateId";
    };
    readonly agentShiftReportChecks: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/shift-reports/checks";
    };
    readonly agentShiftReportClaimable: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/shift-reports/claimable";
    };
    readonly agentShiftReportCommentSet: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/shift-reports/comment";
    };
    readonly agentShiftReportLineSet: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/shift-reports/line";
    };
    readonly agentShiftReportOffPlatformAdd: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/shift-reports/off-platform";
    };
    readonly agentShiftReportReportSale: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/shift-reports/report-sale";
    };
    readonly agentShiftReportSubmit: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/shift-reports/submit";
    };
    readonly agentShiftReportsFeed: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/shift-reports";
    };
    readonly agentShiftReview: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/team/shift-review";
    };
    readonly agentSyncStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/sync/pages";
    };
    readonly agentSyncWhy: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/sync/work";
    };
    readonly agentSystemCopies: {
        readonly method: "PUT";
        readonly path: "/api/v1/agent/system/copies";
    };
    readonly agentSystemRoutines: {
        readonly method: "PUT";
        readonly path: "/api/v1/agent/system/routines";
    };
    readonly agentTeamSales: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/team/sales";
    };
    readonly agentThreadAvailability: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/threads/:conversationRef/availability";
    };
    readonly agentThreadMessages: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/threads/:conversationRef/messages";
    };
    readonly agentThreads: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/threads";
    };
    readonly agentVaultAlbumDelete: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-deletions";
    };
    readonly agentVaultAlbumDeleteGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-deletions/:commandId";
    };
    readonly agentVaultAlbumQuote: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-quote";
    };
    readonly agentVaultAlbumRemove: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-removals";
    };
    readonly agentVaultAlbumRemoveGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-removals/:commandId";
    };
    readonly agentVaultAlbumRename: {
        readonly method: "POST";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-renames";
    };
    readonly agentVaultAlbumRenameGet: {
        readonly method: "GET";
        readonly path: "/api/v1/agent/pages/:pageLabel/vault-album-renames/:commandId";
    };
    readonly aiFeatureStream: {
        readonly method: "POST";
        readonly path: "/api/v1/ai/features/:feature";
    };
    readonly aiGatewayStream: {
        readonly method: "POST";
        readonly path: "/api/v1/ai/gateway/stream";
    };
    readonly aiPersonaArchive: {
        readonly method: "DELETE";
        readonly path: "/api/v1/ai/personas/:key";
    };
    readonly aiPersonaCatalog: {
        readonly method: "GET";
        readonly path: "/api/v1/ai/persona-catalog";
    };
    readonly aiPersonaUpsert: {
        readonly method: "PUT";
        readonly path: "/api/v1/ai/personas/:key";
    };
    readonly aiPersonasList: {
        readonly method: "GET";
        readonly path: "/api/v1/ai/personas";
    };
    readonly aiRecapStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/ai/recap-status";
    };
    readonly aiRestrictedGenerationDetail: {
        readonly method: "GET";
        readonly path: "/api/v1/ai/restricted/generations/:generationRef";
    };
    readonly aiRestrictedGenerations: {
        readonly method: "GET";
        readonly path: "/api/v1/ai/restricted/generations";
    };
    readonly archiveSearch: {
        readonly method: "GET";
        readonly path: "/api/v1/archive/search";
    };
    readonly authChangePassword: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/change-password";
    };
    readonly authInspectAccountLink: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/links/inspect";
    };
    readonly authIntrospect: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/introspect";
    };
    readonly authIssueDeviceTokenWithPassword: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/device-tokens/password";
    };
    readonly authListDevices: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/devices";
    };
    readonly authMyUsage: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/usage";
    };
    readonly authRedeemAccountLink: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/links/redeem";
    };
    readonly authRevokeAllDevices: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/devices/revoke-all";
    };
    readonly authRevokeCurrentDeviceToken: {
        readonly method: "DELETE";
        readonly path: "/api/v1/auth/device-tokens/current";
    };
    readonly authRevokeDevice: {
        readonly method: "DELETE";
        readonly path: "/api/v1/auth/devices/:deviceId";
    };
    readonly authSso: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/sso";
    };
    readonly authSsoAccept: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/sso/accept";
    };
    readonly authSsoBegin: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/sso/begin";
    };
    readonly authSsoCheck: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/check";
    };
    readonly authSsoLink: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/link";
    };
    readonly authSsoLogout: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/logout";
    };
    readonly authSsoPassword: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/password";
    };
    readonly authSsoPasswordChange: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/password-change";
    };
    readonly authSsoRedeem: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/redeem";
    };
    readonly authSsoWaiting: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/sso/waiting";
    };
    readonly authStaticReports: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/static-reports";
    };
    readonly authWebLink: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/web-link";
    };
    readonly avatar: {
        readonly method: "GET";
        readonly path: "/api/v1/avatars/:key";
    };
    readonly chatspaceBrowserScreen: {
        readonly method: "GET";
        readonly path: "/api/v1/chatspace-browser/screen/*";
    };
    readonly chatspaceBrowserScreenOpen: {
        readonly method: "GET";
        readonly path: "/api/v1/chatspace-browser/screen";
    };
    readonly clientActivity: {
        readonly method: "POST";
        readonly path: "/api/v1/client/activity";
    };
    readonly clientAiLimit: {
        readonly method: "GET";
        readonly path: "/api/v1/client/ai/limit";
    };
    readonly clientAiUsageDaily: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/ai-usage";
    };
    readonly clientAudienceNew: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/audience-new";
    };
    readonly clientBootstrap: {
        readonly method: "GET";
        readonly path: "/api/v1/client/bootstrap";
    };
    readonly clientChatspaceTabState: {
        readonly method: "POST";
        readonly path: "/api/v1/client/chatspace/tab-state";
    };
    readonly clientConnectivityReport: {
        readonly method: "POST";
        readonly path: "/api/v1/client/connectivity-reports";
    };
    readonly clientConnectivityTicket: {
        readonly method: "POST";
        readonly path: "/api/v1/client/connectivity-ticket";
    };
    readonly clientConversationFeed: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/conversations/:fanRef/feed";
    };
    readonly clientConversationRecaps: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/conversations/:fanRef/recaps";
    };
    readonly clientDeletedMessages: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/deleted-messages";
    };
    readonly clientFanBadges: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fan-badges";
    };
    readonly clientFanCard: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/card";
    };
    readonly clientFanClaim: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/claim";
    };
    readonly clientFanClaimStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/claim";
    };
    readonly clientFanFactChange: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/facts/:factId";
    };
    readonly clientFanLinkDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/links";
    };
    readonly clientFanMarks: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/marks";
    };
    readonly clientFanNoteAttributions: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/note-attributions";
    };
    readonly clientFanProfileFromGeneration: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/profile/from-generation";
    };
    readonly clientFanQueueItemDone: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fan-queues/items/:itemId/done";
    };
    readonly clientFanQueueRelease: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fan-queues/:queueId/release";
    };
    readonly clientFanQueueTake: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/fan-queues/:queueId/take";
    };
    readonly clientFanQueues: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fan-queues";
    };
    readonly clientFanslyProxies: {
        readonly method: "GET";
        readonly path: "/api/v1/client/fansly-proxies";
    };
    readonly clientHandoff: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/handoff";
    };
    readonly clientInConversation: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/in-conversation";
    };
    readonly clientMatters: {
        readonly method: "GET";
        readonly path: "/api/v1/client/matters";
    };
    readonly clientMessageAuthors: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/fans/:fanRef/message-authors";
    };
    readonly clientNoteAttributions: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/note-attributions";
    };
    readonly clientOnline: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/online";
    };
    readonly clientOnlineAttempt: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/online/attempts";
    };
    readonly clientOnlinePresence: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/online/presence";
    };
    readonly clientOnlineProbe: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/online/probe";
    };
    readonly clientOnlyfansFeed: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/onlyfans-feed";
    };
    readonly clientOnlyfansPoll: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/onlyfans-feed/poll";
    };
    readonly clientOtherPages: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/other-pages";
    };
    readonly clientOutreach: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/outreaches/:outreachId";
    };
    readonly clientOutreachSave: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/outreaches/:outreachId";
    };
    readonly clientOutreachSend: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/outreaches/:outreachId/sends";
    };
    readonly clientOutreachTouches: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/outreach-touches";
    };
    readonly clientOutreaches: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/outreaches";
    };
    readonly clientSaleSightings: {
        readonly method: "POST";
        readonly path: "/api/v1/client/sale-sightings";
    };
    readonly clientSendAttributions: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/send-attributions";
    };
    readonly clientSendCustodyList: {
        readonly method: "GET";
        readonly path: "/api/v1/client-send-custody";
    };
    readonly clientSendCustodyResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/pages/:pageLabel/client-send-custody/:attemptId/resolve";
    };
    readonly clientSpenderAwaitingReply: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/spenders/awaiting-reply";
    };
    readonly clientSpenderStats: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/spenders/stats";
    };
    readonly clientWinBack: {
        readonly method: "GET";
        readonly path: "/api/v1/client/pages/:pageLabel/win-back";
    };
    readonly clientWinBackAttempt: {
        readonly method: "POST";
        readonly path: "/api/v1/client/pages/:pageLabel/win-back/attempts";
    };
    readonly contentComments: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/content/comments";
    };
    readonly createFanNote: {
        readonly method: "POST";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/notes";
    };
    readonly creatorStatsAudience: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/creator/audience";
    };
    readonly creatorStatsContent: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/creator/content";
    };
    readonly creatorStatsMedia: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/creator/media/:mediaOfferId";
    };
    readonly creatorStatsOverview: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/creator";
    };
    readonly crossPageFanDetail: {
        readonly method: "GET";
        readonly path: "/api/v1/fans/:platform/:platformUserId";
    };
    readonly crossPageFanTransactions: {
        readonly method: "GET";
        readonly path: "/api/v1/fans/:platform/:platformUserId/transactions";
    };
    readonly crossPageTransactions: {
        readonly method: "GET";
        readonly path: "/api/v1/transactions";
    };
    readonly customFindingAct: {
        readonly method: "POST";
        readonly path: "/api/v1/custom-orders/findings/:findingId";
    };
    readonly customFindingsList: {
        readonly method: "GET";
        readonly path: "/api/v1/custom-orders/findings";
    };
    readonly customOrder: {
        readonly method: "GET";
        readonly path: "/api/v1/custom-orders/:code";
    };
    readonly customOrderAct: {
        readonly method: "POST";
        readonly path: "/api/v1/custom-orders/:code";
    };
    readonly customOrderChanges: {
        readonly method: "GET";
        readonly path: "/api/v1/custom-orders/changes";
    };
    readonly customOrderCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/custom-orders";
    };
    readonly customOrderTakers: {
        readonly method: "GET";
        readonly path: "/api/v1/custom-orders/takers";
    };
    readonly customOrdersBoard: {
        readonly method: "GET";
        readonly path: "/api/v1/custom-orders";
    };
    readonly customOrdersDone: {
        readonly method: "GET";
        readonly path: "/api/v1/custom-orders/done";
    };
    readonly diagReportSubmit: {
        readonly method: "POST";
        readonly path: "/api/v1/diag/reports";
    };
    readonly diagSession: {
        readonly method: "POST";
        readonly path: "/api/v1/diag/session";
    };
    readonly diagVpnProbe: {
        readonly method: "POST";
        readonly path: "/api/v1/diag/vpn-probe";
    };
    readonly fanContact: {
        readonly method: "PUT";
        readonly path: "/api/v1/fan-pulse/:pageLabel/members/:member/contact";
    };
    readonly fanContactHands: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-pulse/:pageLabel/hands";
    };
    readonly fanPages: {
        readonly method: "GET";
        readonly path: "/api/v1/fans/pages";
    };
    readonly fanPulseDate: {
        readonly method: "PUT";
        readonly path: "/api/v1/fan-pulse/:pageLabel/members/:member/date";
    };
    readonly fanPulseHistory: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-pulse/:pageLabel/members/:member";
    };
    readonly fanPulseList: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-pulse/:pageLabel";
    };
    readonly fanPulsePages: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-pulse";
    };
    readonly fanPulsePreviews: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-pulse/:pageLabel/previews";
    };
    readonly fanSourceHistory: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-sources/:binding/members/:member";
    };
    readonly fanSourceHold: {
        readonly method: "PUT";
        readonly path: "/api/v1/fan-sources/:binding/members/:member/hold";
    };
    readonly fanSourceList: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-sources/:binding";
    };
    readonly fanSourceSaveView: {
        readonly method: "PUT";
        readonly path: "/api/v1/fan-sources/:binding/view";
    };
    readonly fanSources: {
        readonly method: "GET";
        readonly path: "/api/v1/fan-sources";
    };
    readonly fansSearch: {
        readonly method: "GET";
        readonly path: "/api/v2/fans/search";
    };
    readonly health: {
        readonly method: "GET";
        readonly path: "/api/v1/health";
    };
    readonly healthSync: {
        readonly method: "GET";
        readonly path: "/api/v1/health/sync";
    };
    readonly ingestObservations: {
        readonly method: "POST";
        readonly path: "/api/v1/ingest/observations";
    };
    readonly learnPage: {
        readonly method: "GET";
        readonly path: "/api/v1/learn/:slug";
    };
    readonly learnPageApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/learn/:slug/approval";
    };
    readonly learnPages: {
        readonly method: "GET";
        readonly path: "/api/v1/learn";
    };
    readonly login: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/login";
    };
    readonly logout: {
        readonly method: "POST";
        readonly path: "/api/v1/auth/logout";
    };
    readonly mattersList: {
        readonly method: "GET";
        readonly path: "/api/v1/matters";
    };
    readonly mattersWaiting: {
        readonly method: "GET";
        readonly path: "/api/v1/matters/waiting";
    };
    readonly me: {
        readonly method: "GET";
        readonly path: "/api/v1/auth/me";
    };
    readonly modelApplicationProgress: {
        readonly method: "POST";
        readonly path: "/api/v1/model-applications/progress";
    };
    readonly modelApplicationSubmit: {
        readonly method: "POST";
        readonly path: "/api/v1/model-applications";
    };
    readonly modelRevenueDaily: {
        readonly method: "GET";
        readonly path: "/api/v1/models/:modelSlug/revenue/daily";
    };
    readonly models: {
        readonly method: "GET";
        readonly path: "/api/v1/models";
    };
    readonly moneyPayouts: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/money/payouts";
    };
    readonly moneyRevenueMix: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/money/revenue-mix";
    };
    readonly notificationsDiscoverChats: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/notifications/discover-chats";
    };
    readonly notificationsIncidents: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/notifications/incidents";
    };
    readonly notificationsReportHistory: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/notifications/reports/history";
    };
    readonly notificationsReportPreview: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/notifications/reports/preview";
    };
    readonly notificationsReportSend: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/notifications/reports/send";
    };
    readonly notificationsResolveIncident: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/notifications/incidents/:incidentId/resolve";
    };
    readonly notificationsSettings: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/notifications/settings";
    };
    readonly notificationsSettingsUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/admin/notifications/settings";
    };
    readonly notificationsTestMessage: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/notifications/test";
    };
    readonly ofLinkFansGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/of-links/fans";
    };
    readonly ofLinkSourceGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/of-links/source";
    };
    readonly ofLinkSourcePut: {
        readonly method: "PUT";
        readonly path: "/api/v1/admin/of-links/source";
    };
    readonly ofLinksChannelsGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/of-links/channels";
    };
    readonly ofLinksGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/of-links";
    };
    readonly ofLinksHistoryGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/of-links/history";
    };
    readonly ofapiActionCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/actions/:id/cancel";
    };
    readonly ofapiActionDispatch: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/actions/:id/dispatch";
    };
    readonly ofapiActionGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/actions/:id";
    };
    readonly ofapiActionList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/actions";
    };
    readonly ofapiActionPrepare: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/actions";
    };
    readonly ofapiActionRepair: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/actions/:id/repair";
    };
    readonly ofapiBannedWordsAdminGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/banned-words";
    };
    readonly ofapiBannedWordsRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/banned-words/refresh";
    };
    readonly ofapiCollectionApply: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/collection/apply";
    };
    readonly ofapiCollectionGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/collection";
    };
    readonly ofapiCollectionJobCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/collection/jobs";
    };
    readonly ofapiCollectionJobFinishIncomplete: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/collection/jobs/:id/finish-incomplete";
    };
    readonly ofapiCollectionJobResume: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/collection/jobs/:id/resume";
    };
    readonly ofapiCollectionPreview: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/collection/preview";
    };
    readonly ofapiExportInventoryGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/export-inventory";
    };
    readonly ofapiExportInventoryRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/export-inventory/refresh";
    };
    readonly ofapiKeyScopeApply: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/key-scope";
    };
    readonly ofapiKeyScopeGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/key-scope";
    };
    readonly ofapiMarketingDispatch: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/marketing/intents/:id/dispatch";
    };
    readonly ofapiMarketingGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/marketing";
    };
    readonly ofapiMarketingPostbacksRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/marketing/postbacks/refresh";
    };
    readonly ofapiMarketingPrepare: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/marketing/intents";
    };
    readonly ofapiMarketingRebuild: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/marketing/rebuild";
    };
    readonly ofapiMediaGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/media";
    };
    readonly ofapiMediaHandoff: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/media/handoff";
    };
    readonly ofapiMediaSourceCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/media/sources";
    };
    readonly ofapiMediaUploadCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/media/uploads";
    };
    readonly ofapiMediaUploadResume: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/media/uploads/:jobId/resume";
    };
    readonly ofapiProfileVisitorsGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/profile-visitors";
    };
    readonly ofapiReadCollectionsGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/collection/results";
    };
    readonly ofapiTypedExportApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/exports/:jobId/approve";
    };
    readonly ofapiTypedExportArtifact: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/exports/:jobId/artifact";
    };
    readonly ofapiTypedExportControl: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/exports/:jobId/control";
    };
    readonly ofapiTypedExportCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/exports";
    };
    readonly ofapiTypedExportList: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/exports";
    };
    readonly ofapiTypedExportResume: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/exports/:jobId/resume";
    };
    readonly ofapiTypedExportRows: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/exports/:jobId/rows";
    };
    readonly ofapiVaultListsGet: {
        readonly method: "GET";
        readonly path: "/api/v1/admin/ofapi/media/vault-lists";
    };
    readonly ofapiVaultListsRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/media/vault-lists/refresh";
    };
    readonly ofapiVendorUsageRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/admin/ofapi/vendor-usage";
    };
    readonly ofapiWebhookReceive: {
        readonly method: "POST";
        readonly path: "/api/v1/ofapi/webhook";
    };
    readonly offPlatformDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/off-platform/:offPlatformId/decide";
    };
    readonly offPlatformPending: {
        readonly method: "GET";
        readonly path: "/api/v1/off-platform";
    };
    readonly openApiJson: {
        readonly method: "GET";
        readonly path: "/api/v1/openapi.json";
    };
    readonly opsLive: {
        readonly method: "GET";
        readonly path: "/api/v1/ops/live";
    };
    readonly opsMetrics: {
        readonly method: "GET";
        readonly path: "/api/v1/ops/metrics";
    };
    readonly overview: {
        readonly method: "GET";
        readonly path: "/api/v1/overview";
    };
    readonly overviewRevenue: {
        readonly method: "GET";
        readonly path: "/api/v1/overview/revenue";
    };
    readonly overviewRevenueDaily: {
        readonly method: "GET";
        readonly path: "/api/v1/overview/revenue/daily";
    };
    readonly ownerAgentCall: {
        readonly method: "POST";
        readonly path: "/api/v1/owner-agent/call";
    };
    readonly pageBrowserDraftDelete: {
        readonly method: "DELETE";
        readonly path: "/api/v1/page-browser/drafts/:name";
    };
    readonly pageBrowserDraftSave: {
        readonly method: "PUT";
        readonly path: "/api/v1/page-browser/drafts/:name";
    };
    readonly pageBrowserDrafts: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/drafts";
    };
    readonly pageBrowserLoginCode: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login/code";
    };
    readonly pageBrowserLoginFinish: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login/finish";
    };
    readonly pageBrowserLoginGet: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login";
    };
    readonly pageBrowserLoginOpen: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login/open";
    };
    readonly pageBrowserLoginScreenshot: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login/screenshot";
    };
    readonly pageBrowserLoginStart: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login/start";
    };
    readonly pageBrowserLoginSubmit: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/login/submit";
    };
    readonly pageBrowserProfileClose: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/close";
    };
    readonly pageBrowserProfileGet: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/profiles/:profileId";
    };
    readonly pageBrowserProfileLoginCode: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/login/code";
    };
    readonly pageBrowserProfileLoginFinish: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/login/finish";
    };
    readonly pageBrowserProfileLoginOpen: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/login/open";
    };
    readonly pageBrowserProfileLoginScreenshot: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/profiles/:profileId/login/screenshot";
    };
    readonly pageBrowserProfileLoginStart: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/login/start";
    };
    readonly pageBrowserProfileLoginSubmit: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/login/submit";
    };
    readonly pageBrowserProfilePin: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/pin";
    };
    readonly pageBrowserProfileProxy: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/profiles/:profileId/proxy";
    };
    readonly pageBrowserProfileScreen: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/profiles/:profileId/screen/*";
    };
    readonly pageBrowserProfiles: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/profiles";
    };
    readonly pageBrowserProxyCheck: {
        readonly method: "POST";
        readonly path: "/api/v1/page-browser/proxy-check";
    };
    readonly pageBrowserScreen: {
        readonly method: "GET";
        readonly path: "/api/v1/page-browser/pages/:pageLabel/screen/*";
    };
    readonly pageConversationPreview: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/conversations/:platformConversationId/preview";
    };
    readonly pageConversationProfile: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/conversations/:conversationId/profile";
    };
    readonly pageDeletedFans: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/deleted-fans";
    };
    readonly pageFanCard: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/card";
    };
    readonly pageFanDetail: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId";
    };
    readonly pageFanProfile: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/profile";
    };
    readonly pageFanProfileVersion: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/profile/versions/:version";
    };
    readonly pageFanProfileVersions: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/profile/versions";
    };
    readonly pageFanTransactions: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/transactions";
    };
    readonly pageFanWorkedWith: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/fans/:platformUserId/worked-with";
    };
    readonly pageFollowers: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/followers";
    };
    readonly pageMassMessages: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/mass-messages";
    };
    readonly pageProfile: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/profile";
    };
    readonly pagePromo: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/promo";
    };
    readonly pageRevenue: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/revenue";
    };
    readonly pageRevenueDaily: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/revenue/daily";
    };
    readonly pageSettings: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/settings";
    };
    readonly pageSpenderAutoListDetail: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/spender-autolists/:bucketKey";
    };
    readonly pageSpenderAutoLists: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/spender-autolists";
    };
    readonly pageSubscribers: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/subscribers";
    };
    readonly pageSyncBlocks: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/sync/blocks";
    };
    readonly pages: {
        readonly method: "GET";
        readonly path: "/api/v1/pages";
    };
    readonly paymentReversalAck: {
        readonly method: "POST";
        readonly path: "/api/v1/payment-reversals/:id/ack";
    };
    readonly peopleMessagePress: {
        readonly method: "POST";
        readonly path: "/api/v1/system/people-messages/press";
    };
    readonly peopleMessageRecipient: {
        readonly method: "GET";
        readonly path: "/api/v1/system/people-messages/recipient";
    };
    readonly peopleMessageSwitch: {
        readonly method: "POST";
        readonly path: "/api/v1/system/people-messages/kinds/:kind";
    };
    readonly peopleMessages: {
        readonly method: "GET";
        readonly path: "/api/v1/system/people-messages";
    };
    readonly personContentComments: {
        readonly method: "POST";
        readonly path: "/api/v1/person/stats/comments";
    };
    readonly personCreatorStatsContent: {
        readonly method: "POST";
        readonly path: "/api/v1/person/stats/content";
    };
    readonly personCreatorStatsMedia: {
        readonly method: "POST";
        readonly path: "/api/v1/person/stats/media";
    };
    readonly personCustomOrderList: {
        readonly method: "POST";
        readonly path: "/api/v1/person/custom-orders/list";
    };
    readonly personCustomOrderStep: {
        readonly method: "POST";
        readonly path: "/api/v1/person/custom-orders/step";
    };
    readonly personFanslyLoginPages: {
        readonly method: "POST";
        readonly path: "/api/v1/person/fansly/login-pages";
    };
    readonly personPublicationApprove: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/approve";
    };
    readonly personPublicationCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/cancel";
    };
    readonly personPublicationDeletePost: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/delete-post";
    };
    readonly personPublicationGet: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/get";
    };
    readonly personPublicationList: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/list";
    };
    readonly personPublicationQueueList: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/queue";
    };
    readonly personPublicationQueueRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/queue/refresh";
    };
    readonly personPublicationReplace: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/replace";
    };
    readonly personPublicationResolve: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/resolve";
    };
    readonly personPublicationSettingsList: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/settings";
    };
    readonly personPublicationSettingsUpdate: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/settings/update";
    };
    readonly personPublicationSwitchSet: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/switches/set";
    };
    readonly personPublicationSwitches: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/switches";
    };
    readonly personPublicationTargets: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/targets";
    };
    readonly personPublicationWithdraw: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/withdraw";
    };
    readonly personPublicationWithdrawPage: {
        readonly method: "POST";
        readonly path: "/api/v1/person/publications/withdraw-page";
    };
    readonly potClose: {
        readonly method: "POST";
        readonly path: "/api/v1/pots/:potId/close";
    };
    readonly potCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/pots";
    };
    readonly potDetail: {
        readonly method: "GET";
        readonly path: "/api/v1/pots/:potId";
    };
    readonly potDistributionPost: {
        readonly method: "POST";
        readonly path: "/api/v1/pots/:potId/distributions";
    };
    readonly potDistributionPreview: {
        readonly method: "POST";
        readonly path: "/api/v1/pots/:potId/preview";
    };
    readonly potDistributionReverse: {
        readonly method: "POST";
        readonly path: "/api/v1/pots/distributions/:distributionId/reverse";
    };
    readonly potUpdate: {
        readonly method: "PATCH";
        readonly path: "/api/v1/pots/:potId";
    };
    readonly potsCreatePagePots: {
        readonly method: "POST";
        readonly path: "/api/v1/pots/create-page-pots";
    };
    readonly potsList: {
        readonly method: "GET";
        readonly path: "/api/v1/pots";
    };
    readonly publicVaultUploadFile: {
        readonly method: "GET";
        readonly path: "/api/v1/public/vault-upload-files/:token";
    };
    readonly reportGet: {
        readonly method: "GET";
        readonly path: "/api/v1/reports/:slug";
    };
    readonly reportsList: {
        readonly method: "GET";
        readonly path: "/api/v1/reports";
    };
    readonly reversalDeductionsDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/reversal-deductions/decide";
    };
    readonly reversalDeductionsQueue: {
        readonly method: "GET";
        readonly path: "/api/v1/reversal-deductions";
    };
    readonly reversalDeductionsQuote: {
        readonly method: "POST";
        readonly path: "/api/v1/reversal-deductions/quote";
    };
    readonly reviewNoteAdd: {
        readonly method: "POST";
        readonly path: "/api/v1/team/review-notes";
    };
    readonly reviewNotes: {
        readonly method: "GET";
        readonly path: "/api/v1/team/review-notes";
    };
    readonly saleChain: {
        readonly method: "GET";
        readonly path: "/api/v1/sales/chain";
    };
    readonly saleClaimAnswer: {
        readonly method: "POST";
        readonly path: "/api/v1/sale-claims/:claimId/answer";
    };
    readonly saleDecisionLink: {
        readonly method: "POST";
        readonly path: "/api/v1/sale-decisions/:decisionId/link";
    };
    readonly saleDecisionsUnlinked: {
        readonly method: "GET";
        readonly path: "/api/v1/sale-decisions/unlinked";
    };
    readonly saleDeliveryLand: {
        readonly method: "POST";
        readonly path: "/api/v1/sale-decisions/:decisionId/deliveries/:userId/land";
    };
    readonly saleDispute: {
        readonly method: "GET";
        readonly path: "/api/v1/sale-disputes/:transactionId";
    };
    readonly saleDisputeDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/sale-disputes/decide";
    };
    readonly saleDisputeOfClaim: {
        readonly method: "GET";
        readonly path: "/api/v1/sale-disputes/claim/:claimId";
    };
    readonly saleNobody: {
        readonly method: "GET";
        readonly path: "/api/v1/sale-nobody";
    };
    readonly saleNobodyGive: {
        readonly method: "POST";
        readonly path: "/api/v1/sale-nobody/give";
    };
    readonly saleNobodyKeep: {
        readonly method: "POST";
        readonly path: "/api/v1/sale-nobody/keep";
    };
    readonly shiftReport: {
        readonly method: "GET";
        readonly path: "/api/v1/shift-reports/:shiftId";
    };
    readonly shiftReportAppeal: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/appeals";
    };
    readonly shiftReportAsk: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/asks";
    };
    readonly shiftReportAskWithdraw: {
        readonly method: "DELETE";
        readonly path: "/api/v1/shift-reports/:shiftId/asks/:transactionId";
    };
    readonly shiftReportClaimable: {
        readonly method: "GET";
        readonly path: "/api/v1/shift-reports/:shiftId/claimable";
    };
    readonly shiftReportCommentSet: {
        readonly method: "PUT";
        readonly path: "/api/v1/shift-reports/:shiftId/comment";
    };
    readonly shiftReportConfirm: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/confirm";
    };
    readonly shiftReportCurrent: {
        readonly method: "GET";
        readonly path: "/api/v1/shift-reports/current";
    };
    readonly shiftReportDispute: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/disputes";
    };
    readonly shiftReportGoneDecide: {
        readonly method: "POST";
        readonly path: "/api/v1/team/shift-reports/:shiftId/gone-decision";
    };
    readonly shiftReportLineSet: {
        readonly method: "PUT";
        readonly path: "/api/v1/shift-reports/:shiftId/lines/:transactionId";
    };
    readonly shiftReportLive: {
        readonly method: "GET";
        readonly path: "/api/v1/shift-reports/live";
    };
    readonly shiftReportMove: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/moves";
    };
    readonly shiftReportMoveWithdraw: {
        readonly method: "DELETE";
        readonly path: "/api/v1/shift-reports/:shiftId/moves/:transactionId";
    };
    readonly shiftReportNotes: {
        readonly method: "GET";
        readonly path: "/api/v1/shift-report-notes";
    };
    readonly shiftReportOffPlatformAdd: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/off-platform";
    };
    readonly shiftReportOffPlatformWithdraw: {
        readonly method: "DELETE";
        readonly path: "/api/v1/shift-reports/:shiftId/off-platform/:offPlatformId";
    };
    readonly shiftReportPostCopied: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/post-copied";
    };
    readonly shiftReportProposalAnswer: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/proposals/:proposalId/answer";
    };
    readonly shiftReportReopen: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/reopen";
    };
    readonly shiftReportReopenCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/reopen/cancel";
    };
    readonly shiftReportReportSale: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/report-sale";
    };
    readonly shiftReportResend: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/resend";
    };
    readonly shiftReportSightingAdd: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/sightings/:sightingId/add";
    };
    readonly shiftReportSubmit: {
        readonly method: "POST";
        readonly path: "/api/v1/shift-reports/:shiftId/submit";
    };
    readonly shiftReportsList: {
        readonly method: "GET";
        readonly path: "/api/v1/shift-reports";
    };
    readonly spenderBatch: {
        readonly method: "POST";
        readonly path: "/api/v2/spenders:batch";
    };
    readonly spenderDetail: {
        readonly method: "GET";
        readonly path: "/api/v2/spenders/:platform/:platformUserId";
    };
    readonly spenderSeries: {
        readonly method: "GET";
        readonly path: "/api/v2/spenders/:platform/:platformUserId/series";
    };
    readonly spenders: {
        readonly method: "GET";
        readonly path: "/api/v2/spenders";
    };
    readonly statsCoverage: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/coverage";
    };
    readonly statsHoldings: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/holdings";
    };
    readonly statsTags: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/stats/tags";
    };
    readonly syncHistoryRequestCancel: {
        readonly method: "POST";
        readonly path: "/api/v1/sync/history-requests/:requestRef/cancel";
    };
    readonly syncHistoryRequestCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/sync/pages/:pageLabel/history-requests";
    };
    readonly syncHistoryRequestGet: {
        readonly method: "GET";
        readonly path: "/api/v1/sync/history-requests/:requestRef";
    };
    readonly syncHistoryRequests: {
        readonly method: "GET";
        readonly path: "/api/v1/sync/history-requests";
    };
    readonly syncOverview: {
        readonly method: "GET";
        readonly path: "/api/v1/sync/overview";
    };
    readonly syncPageRefresh: {
        readonly method: "POST";
        readonly path: "/api/v1/sync/pages/:pageLabel/refresh";
    };
    readonly syncPageWork: {
        readonly method: "GET";
        readonly path: "/api/v1/sync/pages/:pageLabel/work";
    };
    readonly syncPageWorkGet: {
        readonly method: "GET";
        readonly path: "/api/v1/sync/pages/:pageLabel/work/:workId";
    };
    readonly syncPages: {
        readonly method: "GET";
        readonly path: "/api/v1/sync/pages";
    };
    readonly systemState: {
        readonly method: "GET";
        readonly path: "/api/v1/system/state";
    };
    readonly teamAuthorship: {
        readonly method: "GET";
        readonly path: "/api/v1/team/authorship";
    };
    readonly teamChatterNumbers: {
        readonly method: "GET";
        readonly path: "/api/v1/team/chatter-numbers";
    };
    readonly teamChatterStats: {
        readonly method: "GET";
        readonly path: "/api/v1/team/chatter-stats";
    };
    readonly teamEmptyHours: {
        readonly method: "GET";
        readonly path: "/api/v1/team/empty-hours";
    };
    readonly teamGreetings: {
        readonly method: "GET";
        readonly path: "/api/v1/team/greetings";
    };
    readonly teamLedgerMonth: {
        readonly method: "GET";
        readonly path: "/api/v1/team/ledger-month";
    };
    readonly teamLedgerPayoutPerson: {
        readonly method: "GET";
        readonly path: "/api/v1/team/ledger-payouts/person";
    };
    readonly teamLedgerPayoutPrepare: {
        readonly method: "GET";
        readonly path: "/api/v1/team/ledger-payouts/prepare";
    };
    readonly teamLedgerPayouts: {
        readonly method: "GET";
        readonly path: "/api/v1/team/ledger-payouts";
    };
    readonly teamLedgerQuestions: {
        readonly method: "GET";
        readonly path: "/api/v1/team/ledger-questions";
    };
    readonly teamLedgerReports: {
        readonly method: "GET";
        readonly path: "/api/v1/team/ledger-reports";
    };
    readonly teamNewcomers: {
        readonly method: "GET";
        readonly path: "/api/v1/team/newcomers";
    };
    readonly teamPeople: {
        readonly method: "GET";
        readonly path: "/api/v1/team/people";
    };
    readonly teamPeopleSummary: {
        readonly method: "GET";
        readonly path: "/api/v1/team/people-summary";
    };
    readonly teamPersonShifts: {
        readonly method: "GET";
        readonly path: "/api/v1/team/person-shifts";
    };
    readonly teamQuestionAnswer: {
        readonly method: "POST";
        readonly path: "/api/v1/team/questions/:id/answer";
    };
    readonly teamQuestionAsk: {
        readonly method: "POST";
        readonly path: "/api/v1/team/questions";
    };
    readonly teamQuestionClose: {
        readonly method: "POST";
        readonly path: "/api/v1/team/questions/:id/close";
    };
    readonly teamQuestions: {
        readonly method: "GET";
        readonly path: "/api/v1/team/questions";
    };
    readonly teamRoleSet: {
        readonly method: "POST";
        readonly path: "/api/v1/team/roles";
    };
    readonly teamRoles: {
        readonly method: "GET";
        readonly path: "/api/v1/team/roles";
    };
    readonly teamSalesList: {
        readonly method: "GET";
        readonly path: "/api/v1/team/sales/list";
    };
    readonly teamSalesPpv: {
        readonly method: "GET";
        readonly path: "/api/v1/team/sales/ppv";
    };
    readonly teamSalesReplies: {
        readonly method: "GET";
        readonly path: "/api/v1/team/sales/replies";
    };
    readonly teamShiftReports: {
        readonly method: "GET";
        readonly path: "/api/v1/team/shift-reports";
    };
    readonly teamShiftReview: {
        readonly method: "GET";
        readonly path: "/api/v1/team/shift-review";
    };
    readonly teamShiftReviewChat: {
        readonly method: "GET";
        readonly path: "/api/v1/team/shift-review/chat";
    };
    readonly teamShiftReviewSearch: {
        readonly method: "POST";
        readonly path: "/api/v1/team/shift-review/search";
    };
    readonly teamShiftReviewSummary: {
        readonly method: "GET";
        readonly path: "/api/v1/team/shift-review/summary";
    };
    readonly teamShiftSales: {
        readonly method: "GET";
        readonly path: "/api/v1/team/shift-sales";
    };
    readonly teamShifts: {
        readonly method: "GET";
        readonly path: "/api/v1/team/shifts";
    };
    readonly teamSwapRevoke: {
        readonly method: "POST";
        readonly path: "/api/v1/team/questions/:id/swap/revoke";
    };
    readonly teamSwaps: {
        readonly method: "GET";
        readonly path: "/api/v1/team/swaps";
    };
    readonly teamWinBackApproachSave: {
        readonly method: "POST";
        readonly path: "/api/v1/team/win-back/approaches";
    };
    readonly teamWinBackApproaches: {
        readonly method: "GET";
        readonly path: "/api/v1/team/win-back/approaches";
    };
    readonly teamWinBackResults: {
        readonly method: "GET";
        readonly path: "/api/v1/team/win-back/results";
    };
    readonly voiceNoteAllowance: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/voice-notes/allowance";
    };
    readonly voiceNoteAudio: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/voice-notes/:id/audio";
    };
    readonly voiceNoteCreate: {
        readonly method: "POST";
        readonly path: "/api/v1/pages/:pageLabel/voice-notes";
    };
    readonly voiceNoteStatus: {
        readonly method: "GET";
        readonly path: "/api/v1/pages/:pageLabel/voice-notes/:id";
    };
    readonly workboardLive: {
        readonly method: "GET";
        readonly path: "/api/v1/workboard/live";
    };
    readonly workboardNav: {
        readonly method: "GET";
        readonly path: "/api/v1/workboard/nav";
    };
    readonly workboardPreviewChatters: {
        readonly method: "GET";
        readonly path: "/api/v1/workboard/preview-chatters";
    };
    readonly workboardRows: {
        readonly method: "GET";
        readonly path: "/api/v1/workboard/rows";
    };
    readonly workboardSpeed: {
        readonly method: "POST";
        readonly path: "/api/v1/workboard/speed";
    };
    readonly workboardStream: {
        readonly method: "GET";
        readonly path: "/api/v1/workboard/stream";
    };
    readonly workboardToday: {
        readonly method: "GET";
        readonly path: "/api/v1/workboard/today";
    };
};
