import { VisitorInterface } from "@rtsdk/topia";
import { describeError } from "./errorHandler.js";

interface FireToastArgs {
  visitor: VisitorInterface;
  groupId: string;
  title: string;
  text: string;
}

/**
 * Fire a Topia in-world toast on behalf of the given visitor. Mirrors the
 * `.fireToast(...).catch(...)` pattern in `awardBadge.ts`: toast failures
 * are non-fatal — we log and move on so a flaky toast call can't break
 * puzzle completion or session timeout flows.
 */
export const fireToast = async ({ visitor, groupId, title, text }: FireToastArgs): Promise<void> => {
  await visitor.fireToast({ title, text }).catch((err) => {
    console.error(JSON.stringify({ message: `Failed to fire toast "${title}"`, error: describeError(err) }));
  });
};
