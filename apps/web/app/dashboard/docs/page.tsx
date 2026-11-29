"use client";

import * as React from "react";
import { SdkDocumentation } from "@/components/sdk-documentation";
import { getStoredAuth, listApiKeys, type KeySummary } from "@/lib/api";

export default function DocsPage() {
  const [activeKeyPrefix, setActiveKeyPrefix] = React.useState<string>("zc_live_your_api_key");

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) return;

    listApiKeys(stored.access_token)
      .then((keys: KeySummary[]) => {
        const active = keys.find((k) => !k.revoked);
        if (active) {
          setActiveKeyPrefix(active.key_prefix);
        }
      })
      .catch(() => {
        // fallback to placeholder
      });
  }, []);

  return <SdkDocumentation apiKey={activeKeyPrefix} />;
}
