import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/postgres-js";

export class Scheduler {
    private startTicks: number;
    private endTicks: number;
    private db;
    private freeSlots: Array<{ start: number; end: number }>;
    private activeMeetings: Array<{ id: string, start: number; end: number, vc_id?: string, startup_id?: string }>;
    private waitingList: Array<{ durationMinutes: number, vc_id: string, startup_id: string }>;

    constructor(db: any) {
        const startTime = new Date();
        startTime.setHours(8, 0, 0, 0); // 8:00 AM
        this.db = db;
        const endTime = new Date();
        endTime.setHours(18, 0, 0, 0); // 6:00 PM

        // Get milliseconds (ticks)
        this.startTicks = startTime.getTime();
        this.endTicks = endTime.getTime();

        this.freeSlots = [];

        // populate the free slots array with the initial free time from 8:00 AM to 6:00 PM
        this.freeSlots.push({ start: this.startTicks, end: this.endTicks });
        console.log("Scheduler initialized with free slots:", this.freeSlots);

        this.activeMeetings = [];
        this.waitingList = [];
    }


    scheduleMeeting({ durationMinutes, vc_id, startup_id }: { durationMinutes: number, vc_id: string, startup_id: string }): { id: string, start: Date; end: Date } | null {
        const durationTicks = durationMinutes * 60 * 1000;
        let tempFreeSlots: Array<{ start: number; end: number }> = [];
        const meetingId = randomUUID();
        const timeNow = new Date(); 
        const tickNow = timeNow.getTime();
        
        for (let i = 0; i < this.freeSlots.length; i++) {
            const slot = this.freeSlots[i];
            
            if (slot.end <= tickNow) continue;

            const effectiveStart = Math.max(slot.start, tickNow) + 5 * 60 * 1000;
            const remainingTime = slot.end - effectiveStart;

            if (remainingTime >= durationTicks) {
                // Schedule the meeting
                const meetingStart = effectiveStart;
                const meetingEnd = meetingStart + durationTicks;
                // Update the free slot
                if (meetingEnd < slot.end) {
                    tempFreeSlots.push({ start: meetingEnd, end: slot.end });
                }
                // Remove the used slot
                this.freeSlots.splice(i, 1);
                // Add any remaining free slots back to the list
                this.freeSlots = this.freeSlots.concat(tempFreeSlots);

                // // add meeting to the db 
                // const meetingFromDb =this.db.insert('meetings').values({
                //     id: meetingId,
                //     startTick: meetingStart,
                //     endTick: meetingEnd,
                //     vc_id,
                //     startup_id
                // }).run();

                // Add the meeting to active meetings
                this.activeMeetings.push({ id: meetingId, start: meetingStart, end: meetingEnd, vc_id, startup_id });
                this.freeSlots.sort((a, b) => a.start - b.start); // Sort free slots by start time

                

                return { id: meetingId, start: new Date(meetingStart), end: new Date(meetingEnd) };
            }
        }
        return null; // No suitable slot found
    }

    cancelMeeting(uuid: string): boolean {
        const meetingIndex = this.activeMeetings.findIndex(meeting => meeting.id === uuid);
        if (meetingIndex !== -1) {
            const meeting = this.activeMeetings[meetingIndex];
            // Add the cancelled meeting's time back to free slots
            this.freeSlots.push({ start: meeting.start, end: meeting.end });
            this.freeSlots.sort((a, b) => a.start - b.start); // Sort free slots by start time
            this.mergeFreeSlots(); // Merge adjacent free slots
            // Remove the meeting from active meetings
            this.activeMeetings.splice(meetingIndex, 1);
            return true; // Meeting cancelled successfully
        }
        return false; // Meeting not found
    }

    markMeetingAsCompleted(uuid: string): boolean {
        const meetingIndex = this.activeMeetings.findIndex(meeting => meeting.id === uuid);
        if (meetingIndex !== -1) {
            // Remove the meeting from active meetings
            // also if the meeting ends before the alloted time, we can free that slot for another meeting
            if (this.activeMeetings[meetingIndex].end > Date.now()) {
                this.freeSlots.push({ start: Date.now() + 5 * 60 * 1000, end: this.activeMeetings[meetingIndex].end });
                this.freeSlots.sort((a, b) => a.start - b.start); // Sort free slots by start time
                this.mergeFreeSlots(); // Merge adjacent free slots
            }
            this.activeMeetings.splice(meetingIndex, 1);
            return true; // Meeting marked as completed successfully
        }
        return false; // Meeting not found
    }

    getActiveMeetings(): Array<{ id: string, start: Date; end: Date }> {
        return this.activeMeetings.map(meeting => ({
            id: meeting.id,
            start: new Date(meeting.start),
            end: new Date(meeting.end)
        }));
    }

    private mergeFreeSlots(): void {
        const merged: Array<{ start: number; end: number }> = [];

        for (const slot of this.freeSlots) {
            const last = merged[merged.length - 1];

            if (last && last.end === slot.start) {
                // Merge adjacent slots
                last.end = slot.end;
            } else {
                merged.push({ ...slot });
            }
        }

        this.freeSlots = merged;
    }
}