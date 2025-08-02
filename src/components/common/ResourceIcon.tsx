
"use client";

import type { ResourceType } from "@/types";
import { Video, ClipboardList, AppWindow, StickyNote, Link as LinkIcon } from "lucide-react";

interface ResourceIconProps {
  type: ResourceType;
  className?: string;
}

export function ResourceIcon({ type, className }: ResourceIconProps) {
  const iconProps = { className: className || "h-4 w-4" };

  switch (type) {
    case "video":
      return <Video {...iconProps} />;
    case "document":
      return <ClipboardList {...iconProps} />;
    case "app":
      return <AppWindow {...iconProps} />;
    case "note":
      return <StickyNote {...iconProps} />;
    case "other":
    default:
      return <LinkIcon {...iconProps} />;
  }
}
