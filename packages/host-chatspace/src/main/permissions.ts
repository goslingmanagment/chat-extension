// ChatSpace's `["userPermissions"]` as one shape (§6.2 anchor `userPermissions`, §6.7.4 п. 8, attach.ts). Up to
// 0.395.0 the page held the role's codes as a bare list (`api/user/permissions`); from 0.397.1 it holds
// `{ codes, isOwner }` (`api/v0/users/me/permissions` and the person's memberships). Both are read here, and nothing
// else: a list with a non-string item, or an `isOwner` that is neither a boolean nor unset, is not the role. The rules
// are ChatSpace's own: the owner keeps Send whatever the codes say, but uploads only by an upload code.

import { isPlain } from '@cg/host-kit/main/check';
import { PERMISSION_NO_SEND, PERMISSIONS_UPLOAD } from './protocol';

/** The role's permissions, whichever shape the page holds them in. */
export interface RolePermissions {
  readonly codes: readonly string[];
  readonly isOwner: boolean;
}

const isStringArray = (list: unknown): list is string[] => {
  if (!Array.isArray(list)) return false;
  for (let i = 0; i < list.length; i += 1) {
    if (typeof list[i] !== 'string') return false;
  }
  return true;
};

/** The role read from `["userPermissions"]`; null — not there, or not either shape ChatSpace keeps. */
export function rolePermissions(value: unknown): RolePermissions | null {
  if (isStringArray(value)) return { codes: value, isOwner: false };
  if (!isPlain(value)) return null;
  const codes = value['codes'];
  const owner = value['isOwner'];
  if (!isStringArray(codes) || (owner !== undefined && owner !== null && typeof owner !== 'boolean')) return null;
  return { codes, isOwner: owner === true };
}

/** §6.7.4 п. 8, as ChatSpace's chat view takes Send away: the blocking code, unless the person owns the organisation. */
export const roleBlocksSend = (role: RolePermissions): boolean => role.codes.includes(PERMISSION_NO_SEND) && !role.isOwner;

/** «Media uploader»: either upload code; the owner gets no exception (ChatSpace's own send of media asks the same). */
export const roleCanUpload = (role: RolePermissions): boolean => PERMISSIONS_UPLOAD.some((code) => role.codes.includes(code));
