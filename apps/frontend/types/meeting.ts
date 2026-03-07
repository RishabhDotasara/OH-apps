export interface Meeting {
    id: string;
    roomId: number;
    roomName: string;
    start: Date;
    end: Date;
    durationMinutes?: number;
    vc_id?: string;
    startup_id?: string;
    startup_name?: string;
}

export interface ScheduleMeetingRequest {
    durationMinutes: number;
    vc_id: string;
    startup_id: string;
    startup_name?: string;
}