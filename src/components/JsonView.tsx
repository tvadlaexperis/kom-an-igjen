"use client";

import dynamic from "next/dynamic";

// react18-json-view leser document ved import — må lastes klientside, jf. samme
// mønster som FjordLine internal sin ReactJson.tsx-wrapper.
const JsonView = dynamic(() => import("react18-json-view"), { ssr: false });

export function HendelseJsonView({ data }: { data: Record<string, unknown> }) {
  return (
    <JsonView
      src={data}
      className="hendelse-json"
      collapsed={2}
      displaySize={false}
      enableClipboard
      matchesURL={false}
    />
  );
}
