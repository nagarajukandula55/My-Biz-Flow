"use client";

import { forwardRef, type ComponentProps } from "react";
import Link from "next/link";

/** Partner pages are dynamic; do not render linked pages until clicked. */
const NoPrefetchLink = forwardRef<HTMLAnchorElement, ComponentProps<typeof Link>>(
  function NoPrefetchLink({ prefetch = false, ...props }, ref) {
    return <Link {...props} prefetch={prefetch} ref={ref} />;
  },
);

export default NoPrefetchLink;
