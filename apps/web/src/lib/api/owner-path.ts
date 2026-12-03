/**
 * Our own data, or the same data of a friend. The API mirrors its read-only friend endpoints on the
 * owner's ones, so a page shows a friend's data by passing their id along.
 */
export function ownerPath(path: string, friendId: string | undefined): string {
  return friendId === undefined ? path : `/friends/${encodeURIComponent(friendId)}${path}`;
}
