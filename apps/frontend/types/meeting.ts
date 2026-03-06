export interface Meeting {
    id: string;
    start: Date;
    end: Date;
    durationMinutes?: number;
    vc_id?: string;
    startup_id?: string;
}

export interface ScheduleMeetingRequest {
    durationMinutes: number;
    vc_id: string;
    startup_id: string;
}