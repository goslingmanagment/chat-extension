// The slice of the WebExtension API the platform uses, as plain structural
// types (architecture.md §4, D-01). Every platform factory takes this object
// as a parameter that defaults to the real `browser` namespace, so the
// composition roots get the real thing and tests a fake with the same shape.
// Firefox-only parts are named as Firefox has them: `runtime.getBrowserInfo`,
// the `data_collection` permission type (Firefox 140+), MAIN-world and
// persistent dynamic content scripts (EX-018).

import { browser } from '@wxt-dev/browser';

export interface EventApi<L extends (...args: never[]) => unknown> {
  addListener(listener: L): void;
  removeListener(listener: L): void;
}

export interface TabApi {
  readonly id?: number;
  readonly url?: string;
  /** The window the tab is in (`tabs.update` answers it without the `tabs` permission). */
  readonly windowId?: number;
  /** Its place in the window's strip. */
  readonly index?: number;
  /** The container the tab is in (`firefox-container-N`, `firefox-default`). */
  readonly cookieStoreId?: string;
}

/** Who sent a runtime message or opened a port. */
export interface MessageSenderApi {
  readonly id?: string;
  readonly url?: string;
  readonly origin?: string;
  /** 0 for a top frame; set only when the sender is in a tab. */
  readonly frameId?: number;
  readonly tab?: TabApi;
}

export interface PortApi {
  readonly name: string;
  readonly sender?: MessageSenderApi | undefined;
  readonly error?: { readonly message?: string } | null;
  postMessage(message: unknown): void;
  disconnect(): void;
  readonly onMessage: EventApi<(message: unknown, port: PortApi) => void>;
  readonly onDisconnect: EventApi<(port: PortApi) => void>;
}

export interface BrowserInfoApi {
  readonly name: string;
  readonly version: string;
}

export interface PlatformInfoApi {
  readonly os: string;
  readonly arch?: string;
}

/** `dns.resolve` (Firefox, the `dns` permission): the addresses, and whether DNS over HTTPS answered. */
export interface DnsRecordApi {
  readonly addresses: readonly string[];
  readonly isTRR?: boolean;
}

export interface DnsApi {
  resolve(hostname: string, flags?: string[]): Promise<DnsRecordApi>;
}

/** `runtime.getContexts` (Firefox 129+): our own documents, with the tab they live in. */
export interface ExtensionContextApi {
  readonly contextType: string;
  readonly documentUrl?: string;
  readonly tabId: number;
  readonly windowId: number;
}

export type RuntimeMessageListener = (message: unknown, sender: MessageSenderApi, sendResponse: (response: unknown) => void) => unknown;

/** `runtime.onInstalled` details; `temporary` is Firefox's (an about:debugging or web-ext install). */
export interface InstalledDetailsApi {
  readonly reason: string;
  readonly previousVersion?: string;
  readonly temporary?: boolean;
}

export interface RuntimeApi {
  readonly id: string;
  getURL(path: string): string;
  getManifest(): { readonly version: string };
  /** Firefox only. */
  getBrowserInfo?(): Promise<BrowserInfoApi>;
  getPlatformInfo(): Promise<PlatformInfoApi>;
  connect(connectInfo: { name: string }): PortApi;
  sendMessage(message: unknown): Promise<unknown>;
  getContexts?(filter: { contextTypes?: string[] }): Promise<ExtensionContextApi[]>;
  openOptionsPage?(): Promise<void>;
  readonly onConnect: EventApi<(port: PortApi) => void>;
  readonly onMessage: EventApi<RuntimeMessageListener>;
  readonly onInstalled: EventApi<(details: InstalledDetailsApi) => void>;
  readonly onStartup: EventApi<() => void>;
  /** The event page is about to be unloaded. */
  /** Firefox waits for a promise a listener returns (up to `extensions.webextensions.runtime.timeout`, 5 s) before it unloads the page. */
  readonly onSuspend: EventApi<() => void | Promise<void>>;
  readonly onSuspendCanceled: EventApi<() => void>;
}

export interface StorageChangeApi {
  readonly oldValue?: unknown;
  readonly newValue?: unknown;
}

export interface StorageAreaApi {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>;
  /** Firefox 143+; older builds list keys through `get(null)`. */
  getKeys?(): Promise<string[]>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

export interface StorageApi {
  readonly local: StorageAreaApi;
  readonly session: StorageAreaApi;
  /** What the browser's enterprise policy says to this extension (Firefox `3rdparty.Extensions`); read only. */
  readonly managed?: Pick<StorageAreaApi, 'get'>;
  readonly onChanged: EventApi<(changes: Record<string, StorageChangeApi>, areaName: string) => void>;
}

export interface AlarmApi {
  readonly name: string;
  readonly scheduledTime: number;
  readonly periodInMinutes?: number;
}

export interface AlarmCreateInfoApi {
  when?: number;
  delayInMinutes?: number;
  periodInMinutes?: number;
}

export interface AlarmsApi {
  create(name: string, info: AlarmCreateInfoApi): void | Promise<void>;
  clear(name: string): Promise<boolean>;
  get(name: string): Promise<AlarmApi | undefined>;
  readonly onAlarm: EventApi<(alarm: AlarmApi) => void>;
}

/** `permissions.Permissions` with Firefox's data-collection consent (Firefox 140+). */
export interface PermissionsSetApi {
  permissions?: string[];
  origins?: string[];
  data_collection?: string[];
}

export interface PermissionsApi {
  contains(permissions: PermissionsSetApi): Promise<boolean>;
  getAll(): Promise<PermissionsSetApi>;
  request(permissions: PermissionsSetApi): Promise<boolean>;
  remove(permissions: PermissionsSetApi): Promise<boolean>;
  readonly onAdded: EventApi<(permissions: PermissionsSetApi) => void>;
  readonly onRemoved: EventApi<(permissions: PermissionsSetApi) => void>;
}

export interface RegisteredContentScriptApi {
  id: string;
  js?: string[];
  matches?: string[];
  world?: 'ISOLATED' | 'MAIN';
  runAt?: 'document_start' | 'document_end' | 'document_idle';
  allFrames?: boolean;
  persistAcrossSessions?: boolean;
}

export interface ScriptingApi {
  getRegisteredContentScripts(filter?: { ids?: string[] }): Promise<RegisteredContentScriptApi[]>;
  registerContentScripts(scripts: RegisteredContentScriptApi[]): Promise<void>;
  unregisterContentScripts(filter?: { ids?: string[] }): Promise<void>;
  executeScript(details: { target: { tabId: number }; files: string[]; world: 'ISOLATED' }): Promise<unknown>;
}

/** Without the `tabs` permission: create, update a tab of our own page, and bring a tab we know by its id to the front. */
export interface TabsApi {
  create(properties: { url: string; active?: boolean; windowId?: number; index?: number; openerTabId?: number }): Promise<TabApi>;
  get(tabId: number): Promise<TabApi>;
  update(tabId: number, properties: { url?: string; active?: boolean }): Promise<TabApi>;
  query(query: { url: string[] }): Promise<TabApi[]>;
  reload(tabId: number): Promise<void>;
  readonly onRemoved: EventApi<(tabId: number) => void>;
}

export interface WebRequestDetailsApi {
  readonly requestId: string;
  readonly method?: string;
  readonly url: string;
  readonly tabId: number;
  readonly frameId: number;
  readonly documentUrl?: string;
  readonly originUrl?: string;
  readonly requestHeaders?: readonly { readonly name: string; readonly value?: string }[];
  readonly responseHeaders?: readonly { readonly name: string; readonly value?: string }[];
  readonly statusCode?: number;
  /** Firefox: the container the request belongs to, a request without a tab too. */
  readonly cookieStoreId?: string;
  /** Firefox: the proxy the request goes through (never its password). */
  readonly proxyInfo?: { readonly host?: string; readonly port?: number } | null;
}

/** Firefox's filter of a request's route: what it answers replaces what the filters before it chose; undefined keeps it. */
export interface ProxyEventApi {
  addListener(listener: (details: WebRequestDetailsApi) => unknown, filter: { urls: string[] }, extra?: string[]): void;
  removeListener(listener: (details: WebRequestDetailsApi) => unknown): void;
}

export interface ProxyApi {
  readonly onRequest: ProxyEventApi;
}

export interface WebRequestEventApi {
  addListener(listener: (details: WebRequestDetailsApi) => void, filter: { urls: string[]; types?: string[] }, extra?: string[]): void;
  removeListener(listener: (details: WebRequestDetailsApi) => void): void;
}

export interface WebRequestApi {
  readonly onBeforeRequest: WebRequestEventApi;
  readonly onBeforeSendHeaders: WebRequestEventApi;
  readonly onCompleted: WebRequestEventApi;
  readonly onErrorOccurred: WebRequestEventApi;
}

export interface WindowsApi {
  update(windowId: number, info: { focused?: boolean }): Promise<unknown>;
}

/** Our toolbar button: only its badge (badge.ts); no permission needed. `setBadgeTextColor`: Firefox 63+. */
export interface ActionApi {
  setBadgeText(details: { text: string }): Promise<void>;
  setBadgeBackgroundColor(details: { color: string }): Promise<void>;
  setBadgeTextColor?(details: { color: string }): Promise<void>;
}

export interface BrowserApi {
  readonly runtime: RuntimeApi;
  readonly tabs: TabsApi;
  readonly windows: WindowsApi;
  readonly storage: StorageApi;
  readonly alarms: AlarmsApi;
  readonly permissions: PermissionsApi;
  readonly scripting: ScriptingApi;
  /** The toolbar button; optional so that fakes without it stay whole. */
  readonly action?: ActionApi;
  /** Absent until the optional permission is granted. Read it again on onAdded. */
  readonly webRequest?: WebRequestApi;
  /** Absent until the optional permission is granted. Read it again on onAdded. */
  readonly proxy?: ProxyApi;
  /** Absent without the `dns` permission, which the manifest does not ask for. */
  readonly dns?: DnsApi;
}

/** The real `browser` namespace, read when a factory is called (never at import). */
export function defaultBrowser(): BrowserApi {
  return browser as unknown as BrowserApi;
}
