import { User, Assignment, Submission, Course, Lesson, SheetMusic, SheetAnnotation, ForumPost, ForumComment } from "../generated/prisma/client";
import { UserRole, InstrumentType, AssignmentStatus, DifficultyLevel, ForumCategory } from "../generated/prisma/enums";

export type { User, Assignment, Submission, Course, Lesson, SheetMusic, SheetAnnotation, ForumPost, ForumComment };
export { UserRole, InstrumentType, AssignmentStatus, DifficultyLevel, ForumCategory };

export interface CreateForumPostRequest {
  title: string;
  content: string;
  category: ForumCategory;
}

export interface UpdateForumPostRequest extends Partial<CreateForumPostRequest> {}

export interface CreateForumCommentRequest {
  content: string;
}

export interface UpdateForumCommentRequest extends Partial<CreateForumCommentRequest> {}

export interface ForumPostWithAuthor extends ForumPost {
  author: {
    id: number;
    name: string;
    avatarUrl?: string | null;
  };
  _count: {
    comments: number;
  };
}

export interface ForumPostWithDetails extends ForumPostWithAuthor {
  comments: (ForumComment & {
    author: {
      id: number;
      name: string;
      avatarUrl?: string | null;
    };
  })[];
}

export interface ForumCommentWithAuthor extends ForumComment {
  author: {
    id: number;
    name: string;
    avatarUrl?: string | null;
  };
}

export interface SheetMusicWithAnnotations extends SheetMusic {
  uploader: {
    id: number;
    name: string;
    avatarUrl?: string | null;
  };
  lesson?: {
    id: number;
    title: string;
    course: {
      id: number;
      title: string;
    };
  } | null;
  annotations: (SheetAnnotation & {
    user: {
      id: number;
      name: string;
    };
  })[];
}

export interface CreateSheetMusicRequest {
  title: string;
  description?: string;
  pdfUrl: string;
  instrument: InstrumentType;
  difficulty: DifficultyLevel;
  pageCount: number;
  lessonId?: number;
}

export interface UpdateSheetMusicRequest extends Partial<CreateSheetMusicRequest> {}

export interface CreateAnnotationRequest {
  pageNumber: number;
  xPosition: number;
  yPosition: number;
  text: string;
  color: string;
}

export interface UpdateAnnotationRequest extends Partial<CreateAnnotationRequest> {}

export interface AnnotationWithUser extends SheetAnnotation {
  user: {
    id: number;
    name: string;
  };
}

export interface CreateCourseRequest {
  title: string;
  description: string;
  instrument: InstrumentType;
  difficulty: DifficultyLevel;
  thumbnailUrl?: string;
  price: number;
  isPublished: boolean;
}

export interface UpdateCourseRequest extends Partial<CreateCourseRequest> {}

export interface CreateLessonRequest {
  title: string;
  description: string;
  videoUrl?: string;
  audioUrl?: string;
  duration: number;
  orderIndex: number;
  courseId: number;
}

export interface UpdateLessonRequest extends Partial<CreateLessonRequest> {}

export interface TeacherDashboardStats {
  totalCourses: number;
  totalStudents: number;
  totalLessons: number;
  pendingAssignments: number;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  instrument?: InstrumentType;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Omit<User, "password">;
  token: string;
}

export interface AuthContextType {
  user: Omit<User, "password"> | null;
  isLoading: boolean;
  login: (token: string, user: Omit<User, "password">) => void;
  logout: () => void;
  checkAuth: () => Promise<void>;
}
