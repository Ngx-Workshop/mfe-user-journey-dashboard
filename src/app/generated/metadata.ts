// Generated metadata DTO snapshot. Source: service-user-metadata/openapi.json
export type DashboardDto = {
    revision: number;
    layout: Array<TileDto> | null;
    lists: Array<TaskListDto>;
    note: string;
    goal: number;
    zone: string;
    bookmarks: Array<BookmarkDto>;
};

export type DashboardReadDto = {
    state: DashboardDto;
    days: Array<number>;
};

export type AttemptSummaryDto = {
    id: string;
    labId: string;
    versionId: string;
    title: string;
    status: string;
    updatedAt: string;
    passed?: boolean;
    passedTests?: number;
    totalTests?: number;
};

export type TaskListDto = {
    id: string;
    tasks: Array<StudyTaskDto>;
};

export type StudyTaskDto = {
    id: string;
    title: string;
    done: boolean;
};

export type BookmarkDto = {
    workshopId: string;
    pageId: string;
};

export type TileDto = {
    id: string;
    kind: 'lesson' | 'goal' | 'tasks' | 'labs' | 'assessments' | 'activity' | 'bookmarks' | 'timer' | 'notes' | 'subjects';
    wide: boolean;
    minutes?: number;
};

export type WorkshopProgressDto = {
    demo: boolean;
    sections: Array<WorkshopSectionProgressDto>;
};

export type WorkshopSectionProgressDto = {
    sectionId: string;
    title: string;
    description: string;
    assessmentCompleted: boolean;
    assessmentAvailable: boolean;
    unlockedLevel: number;
    totalCount: number;
    completedCount: number;
    lockedCount: number;
    workshops: Array<EligibleWorkshopDto>;
};

export type EligibleWorkshopDto = {
    _id: string;
    sectionId: string;
    name: string;
    summary: string;
    level: number;
    sortId: number;
    status: 'available' | 'in-progress' | 'completed';
    viewedPageIds: Array<string>;
    pageCount: number;
    completedAssessmentIds: Array<string>;
    assessmentCount: number;
    assessmentsCompleted: boolean;
    workshopDocuments: Array<JourneyEntryDto>;
};

export type JourneyEntryDto = {
    _id: string;
    kind: 'PAGE' | 'ASSESSMENT_TEST' | 'CODING_LAB';
    name: string;
    sortId: number;
    viewedAt?: string;
    estimatedMinutes?: number;
    resourceId?: string;
};
