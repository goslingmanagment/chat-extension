// ChatSpace's `["userPermissions"]` in both shapes it has kept (≤ 0.395.0: the bare list; 0.397.1+: `{ codes, isOwner }`)
// and its own rules for Send and the upload, as MAIN repeats them (§6.7.4 п. 8, attach.ts).

import { describe, expect, it } from 'vitest';

import { roleBlocksSend, roleCanUpload, rolePermissions } from './permissions';

describe('the role ChatSpace keeps in ["userPermissions"]', () => {
  it.each<[string, unknown, ReturnType<typeof rolePermissions>]>([
    ['not there', undefined, null],
    ['an empty list (≤ 0.395.0, also after a failed load)', [], { codes: [], isOwner: false }],
    ['a list of codes (≤ 0.395.0)', ['a'], { codes: ['a'], isOwner: false }],
    ['the owner (0.397.1+)', { codes: ['a'], isOwner: true }, { codes: ['a'], isOwner: true }],
    ['not the owner (0.397.1+)', { codes: ['a'], isOwner: false }, { codes: ['a'], isOwner: false }],
    ['no owner field', { codes: ['a'] }, { codes: ['a'], isOwner: false }],
    ['an owner field of null', { codes: ['a'], isOwner: null }, { codes: ['a'], isOwner: false }],
    ['fields we do not read', { codes: ['a'], isOwner: false, extra: 1 }, { codes: ['a'], isOwner: false }],
    ['null', null, null],
    ['a number', 42, null],
    ['a string', 'x', null],
    ['an empty object', {}, null],
    ['codes that are a string', { codes: 'x' }, null],
    ['a list with a number', [17], null],
    ['a sparse list', new Array(2), null],
    ['codes with a number', { codes: [17] }, null],
    ['sparse codes', { codes: new Array(2), isOwner: false }, null],
    ['codes as objects', { codes: [{ code: 'of_block_message_sending' }], isOwner: false }, null],
    ['an owner field that is not a boolean', { codes: [], isOwner: 'yes' }, null],
    ['codes of null', { codes: null, isOwner: true }, null],
  ])('%s', (_name, value, expected) => {
    expect(rolePermissions(value)).toEqual(expected);
  });

  it('the blocking code takes Send away unless the person is the owner; the bare list never says the owner', () => {
    const blocked = (value: unknown): boolean | null => {
      const role = rolePermissions(value);
      return role === null ? null : roleBlocksSend(role);
    };
    expect(blocked({ codes: ['of_block_message_sending'], isOwner: false })).toBe(true);
    expect(blocked(['of_block_message_sending'])).toBe(true);
    expect(blocked({ codes: ['of_block_message_sending'], isOwner: true })).toBe(false);
    expect(blocked({ codes: ['om_message_translator'], isOwner: false })).toBe(false);
    expect(blocked([])).toBe(false);
  });

  it('either upload code lets a file in; the owner without one gets no exception', () => {
    const uploads = (value: unknown): boolean | null => {
      const role = rolePermissions(value);
      return role === null ? null : roleCanUpload(role);
    };
    expect(uploads({ codes: ['om_view_media_uploader'], isOwner: false })).toBe(true);
    expect(uploads({ codes: ['om_upload_media_hub'], isOwner: false })).toBe(true);
    expect(uploads(['om_upload_media_hub'])).toBe(true);
    expect(uploads({ codes: ['om_message_translator'], isOwner: false })).toBe(false);
    expect(uploads({ codes: [], isOwner: true })).toBe(false);
  });
});
