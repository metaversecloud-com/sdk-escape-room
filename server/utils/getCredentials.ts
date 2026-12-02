import { Credentials } from "../types/Credentials.js";
import { errorHandler } from "./errorHandler.js";

export const getCredentials = (query: any): Credentials => {
  try {
    const requiredFields = ["interactiveNonce", "interactivePublicKey", "urlSlug", "visitorId"];
    // Some Stride launches send the literal string "undefined" for urlSlug; no API call can succeed with it.
    const missingFields = requiredFields.filter((variable) => !query[variable] || query[variable] === "undefined");
    if (missingFields.length > 0) {
      throw new Error(`Missing required parameters: ${missingFields.join(", ")}`);
    }

    if (process.env.INTERACTIVE_KEY !== query.interactivePublicKey) {
      throw new Error("Provided public key does not match INTERACTIVE_KEY");
    }

    const sceneDropId = (query.sceneDropId as string) || "default";

    return {
      assetId: query.assetId as string,
      displayName: query.displayName as string,
      groupId: (query.groupId as string | undefined) || undefined,
      identityId: query.identityId as string,
      interactiveNonce: query.interactiveNonce as string,
      interactivePublicKey: query.interactivePublicKey as string,
      profileId: query.profileId as string,
      sceneDropId,
      uniqueName: query.uniqueName as string,
      urlSlug: query.urlSlug as string,
      username: query.username as string,
      visitorId: Number(query.visitorId),
    };
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    // Tag as client error so controllers can return 400 instead of generic 500
    (err as any).status = 400;
    throw err;
  }
};
