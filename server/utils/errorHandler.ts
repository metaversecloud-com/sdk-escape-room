// Request fields that help debugging without identifying the player.
// Never add interactiveNonce (a credential), displayName, username, profileId or identityId.
const LOGGED_REQUEST_FIELDS = ["urlSlug", "assetId", "uniqueName", "sceneDropId", "groupId", "puzzleNumber"];

const pickLoggedFields = (req: any) => {
  const fields: Record<string, unknown> = {};
  for (const source of [req?.query, req?.body]) {
    if (!source || typeof source !== "object") continue;
    for (const key of LOGGED_REQUEST_FIELDS) {
      if (source[key] !== undefined && fields[key] === undefined) fields[key] = source[key];
    }
  }
  return fields;
};

// Status and API message only. SDK and Axios errors also carry the response body (whole HTML pages
// from CloudFront), request config and stacks, which turn one failure into many log lines.
export const describeError = (error: any) => {
  if (typeof error === "string") return { message: error };
  const original = error?.originalError || error;
  const status = original?.status || original?.response?.status;
  const message = original?.response?.data?.errors?.[0]?.message || original?.message || error?.message;
  return {
    status,
    message: String(message ?? error).slice(0, 300),
    sdkMethod: original?.sdkMethod,
  };
};

export const errorHandler = ({
  error,
  functionName,
  message,
  req,
  res,
}: {
  error: any;
  functionName: string;
  message: string;
  req?: any;
  res?: any;
}) => {
  try {
    if (process.env.NODE_ENV === "development") console.error("❌ Error:", error);

    // Requests rejected on purpose: plain-string throws, and getCredentials' errors (tagged 400; SDK errors
    // never reach here as an Error with their own status). Not an app failure: one info line, no "error" text.
    const isRejected = typeof error === "string" || (error instanceof Error && (error as any).status === 400);
    if (isRejected) {
      console.info(
        JSON.stringify({ level: "info", event: "rejected", functionName, reason: describeError(error).message }),
      );
    } else {
      console.error(
        JSON.stringify({
          errorContext: { message, functionName },
          requestContext: { requestId: req?.id, ...pickLoggedFields(req) },
          error: describeError(error),
        }),
      );
    }

    const status = error?.status || 500;
    const errorMessage = typeof error?.message === "string" ? error.message : String(error);
    const errorName = typeof error?.name === "string" ? error.name : undefined;
    const responseBody = {
      success: false,
      message,
      error: { message: errorMessage, name: errorName },
    };

    if (res && !res.headersSent) return res.status(status).send(responseBody);
    return { error: responseBody.error };
  } catch (e: any) {
    console.error("❌ Error printing the logs", e);
    if (res && !res.headersSent) {
      return res.status(500).send({
        success: false,
        message,
        error: { message: e?.message || String(e), name: e?.name },
      });
    }
    return { error: e };
  }
};
