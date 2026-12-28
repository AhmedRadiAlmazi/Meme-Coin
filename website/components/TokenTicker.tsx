import React from "react";

/**
 * Always isolates token ticker symbols like $USDC in LTR direction so RTL
 * locales (Arabic) never flip them into "USDC$".
 */
export default function TokenTicker({
  symbol,
  className = "",
}: {
  symbol: string;
  className?: string;
}) {
  const clean = symbol.replace(/^\$+/, "");
  return (
    <bdi dir="ltr" className={`font-mono-num inline-block ${className}`}>
      ${clean}
    </bdi>
  );
}
