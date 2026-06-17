export const COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

export const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

export const INSTRUMENT_LABELS: Record<string, string> = {
  GUITAR: "吉他",
  PIANO: "钢琴",
  VIOLIN: "小提琴",
  DRUMS: "架子鼓",
  FLUTE: "长笛",
  SAXOPHONE: "萨克斯",
  TRUMPET: "小号",
  CLARINET: "单簧管",
  VOICE: "声乐",
  OTHER: "其他",
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  BEGINNER: "入门",
  INTERMEDIATE: "进阶",
  ADVANCED: "高级",
};

export const ROLE_LABELS: Record<string, string> = {
  STUDENT: "学生",
  TEACHER: "教师",
  ADMIN: "管理员",
};

export const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-gray-100 text-gray-800",
  SUBMITTED: "bg-blue-100 text-blue-800",
  GRADED: "bg-green-100 text-green-800",
  RESUBMIT: "bg-orange-100 text-orange-800",
};

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "待提交",
  SUBMITTED: "已提交",
  GRADED: "已评分",
  RESUBMIT: "需重新提交",
};

export const FORUM_CATEGORY_LABELS: Record<string, string> = {
  GENERAL: "综合讨论",
  TIPS: "技巧分享",
  REQUEST_SHEET: "求谱专区",
  USED_INSTRUMENTS: "二手乐器",
  PERFORMANCE: "演奏展示",
  THEORY: "乐理知识",
};

export const FORUM_CATEGORY_COLORS: Record<string, string> = {
  GENERAL: "bg-blue-100 text-blue-800",
  TIPS: "bg-green-100 text-green-800",
  REQUEST_SHEET: "bg-purple-100 text-purple-800",
  USED_INSTRUMENTS: "bg-orange-100 text-orange-800",
  PERFORMANCE: "bg-pink-100 text-pink-800",
  THEORY: "bg-indigo-100 text-indigo-800",
};
