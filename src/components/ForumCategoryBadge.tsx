"use client";

import { FORUM_CATEGORY_LABELS, FORUM_CATEGORY_COLORS } from "@/lib/constants";
import { ForumCategory } from "@/lib/types";

interface ForumCategoryBadgeProps {
  category: ForumCategory;
}

export default function ForumCategoryBadge({ category }: ForumCategoryBadgeProps) {
  const label = FORUM_CATEGORY_LABELS[category] || category;
  const colorClass = FORUM_CATEGORY_COLORS[category] || "bg-gray-100 text-gray-800";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
      {label}
    </span>
  );
}
