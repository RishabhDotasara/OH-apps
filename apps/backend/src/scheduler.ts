import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import { createClient } from "redis";

interface Room {
    id: number;
    name: string;
    freeSlots: Array<{ start: number; end: number }>;
    activeMeetings: Array<{ id: string; start: number; end: number; vc_id?: string; startup_id?: string; startup_name?: string }>;
}

export class Scheduler {
    private startTicks: number;
    private endTicks: number;
    private db:any;
    private rooms: Room[];
    private waitingList: Array<{ durationMinutes: number; vc_id: string; startup_id: string }>;
    private redisClient: any;
    private redisKey: string = 'scheduler:state';

    constructor(db: any, numberOfRooms: number = 1, startHour: number = 8,
        endHour: number = 18,
        daysAhead: number = 0, redisUrl: string = 'redis://localhost:6379') {
        
        this.redisClient = createClient({ url: redisUrl });
        this.redisClient.on('error', (err: any) => console.log('Redis Client Error:', err));
        
        const startTime = new Date();
        startTime.setDate(startTime.getDate() + daysAhead);
        startTime.setHours(startHour, 0, 0, 0);

        const endTime = new Date();
        endTime.setDate(endTime.getDate() + daysAhead);
        endTime.setHours(endHour, 0, 0, 0);

        this.startTicks = startTime.getTime();
        this.endTicks = endTime.getTime();
        this.db = db;
        this.rooms = []; // Initialize empty array
        this.waitingList = [];
        
        // Try to restore from Redis first, otherwise initialize new
        this.initializeScheduler(numberOfRooms);
    }

    scheduleMeeting({ durationMinutes, vc_id, startup_id, startup_name }: { durationMinutes: number; vc_id: string; startup_id: string; startup_name?: string }): { id: string; roomId: number; roomName: string; start: Date; end: Date } | null {
        const durationTicks = durationMinutes * 60 * 1000;
        const meetingId = randomUUID();
        const tickNow = Date.now();

        // Find the room with the earliest available slot that fits the meeting
        let bestRoom: Room | null = null;
        let bestSlotIndex: number = -1;
        let bestEffectiveStart: number = Infinity;

        for (const room of this.rooms) {
            for (let i = 0; i < room.freeSlots.length; i++) {
                const slot = room.freeSlots[i];

                if (slot.end <= tickNow) continue;

                const effectiveStart = Math.max(slot.start, tickNow) + 5 * 60 * 1000; // 5-minute buffer
                const remainingTime = slot.end - effectiveStart;

                if (remainingTime >= durationTicks && effectiveStart < bestEffectiveStart) {
                    bestRoom = room;
                    bestSlotIndex = i;
                    bestEffectiveStart = effectiveStart;
                }
            }
        }

        if (bestRoom && bestSlotIndex !== -1) {
            const slot = bestRoom.freeSlots[bestSlotIndex];
            const meetingStart = bestEffectiveStart;
            const meetingEnd = meetingStart + durationTicks;

            // Remove the used slot
            bestRoom.freeSlots.splice(bestSlotIndex, 1);

            // Add remaining free time after the meeting back
            if (meetingEnd < slot.end) {
                bestRoom.freeSlots.push({ start: meetingEnd, end: slot.end });
            }

            bestRoom.freeSlots.sort((a, b) => a.start - b.start);

            // Add the meeting to the room's active meetings
            bestRoom.activeMeetings.push({ id: meetingId, start: meetingStart, end: meetingEnd, vc_id, startup_id, startup_name });

            // Backup to Redis
            this.backupToRedis();

            return { id: meetingId, roomId: bestRoom.id, roomName: bestRoom.name, start: new Date(meetingStart), end: new Date(meetingEnd) };
        }

        return null; // No suitable slot found in any room
    }

    cancelMeeting(uuid: string): boolean {
        for (const room of this.rooms) {
            const meetingIndex = room.activeMeetings.findIndex(meeting => meeting.id === uuid);
            if (meetingIndex !== -1) {
                const meeting = room.activeMeetings[meetingIndex];
                room.freeSlots.push({ start: meeting.start, end: meeting.end });
                room.freeSlots.sort((a, b) => a.start - b.start);
                this.mergeFreeSlots(room);
                room.activeMeetings.splice(meetingIndex, 1);
                
                // Backup to Redis
                this.backupToRedis();
                
                return true;
            }
        }
        return false;
    }

    markMeetingAsCompleted(uuid: string): boolean {
        for (const room of this.rooms) {
            const meetingIndex = room.activeMeetings.findIndex(meeting => meeting.id === uuid);
            if (meetingIndex !== -1) {
                const meeting = room.activeMeetings[meetingIndex];
                if (meeting.end > Date.now()) {
                    room.freeSlots.push({ start: Date.now() + 5 * 60 * 1000, end: meeting.end });
                    room.freeSlots.sort((a, b) => a.start - b.start);
                    this.mergeFreeSlots(room);
                }
                room.activeMeetings.splice(meetingIndex, 1);
                
                // Backup to Redis
                this.backupToRedis();
                
                return true;
            }
        }
        return false;
    }

    getActiveMeetings(): Array<{ id: string; roomId: number; roomName: string; start: Date; end: Date; vc_id?: string; startup_id?: string; startup_name?: string }> {
        const result: Array<{ id: string; roomId: number; roomName: string; start: Date; end: Date; vc_id?: string; startup_id?: string; startup_name?: string }> = [];
        
        // Auto-complete meetings that have ended
        this.autoCompleteExpiredMeetings();
        
        for (const room of this.rooms) {
            for (const meeting of room.activeMeetings) {
                result.push({
                    id: meeting.id,
                    roomId: room.id,
                    roomName: room.name,
                    start: new Date(meeting.start),
                    end: new Date(meeting.end),
                    vc_id: meeting.vc_id,
                    startup_id: meeting.startup_id,
                    startup_name: meeting.startup_name,
                });
            }
        }
        return result;
    }

    private autoCompleteExpiredMeetings(): void {
        const now = Date.now();
        let updated = false;
        
        for (const room of this.rooms) {
            for (let i = room.activeMeetings.length - 1; i >= 0; i--) {
                const meeting = room.activeMeetings[i];
                
                // If meeting has ended, automatically complete it
                if (meeting.end <= now) {
                    console.log(`Auto-completing expired meeting ${meeting.id}`);
                    
                    // Add remaining time back to free slots if any
                    room.freeSlots.push({ start: meeting.end, end: meeting.end });
                    room.freeSlots.sort((a, b) => a.start - b.start);
                    this.mergeFreeSlots(room);
                    
                    // Remove from active meetings
                    room.activeMeetings.splice(i, 1);
                    updated = true;
                }
            }
        }
        
        // Backup to Redis if any meetings were auto-completed
        if (updated) {
            this.backupToRedis();
        }
    }

    private mergeFreeSlots(room: Room): void {
        const merged: Array<{ start: number; end: number }> = [];

        for (const slot of room.freeSlots) {
            const last = merged[merged.length - 1];

            if (last && last.end === slot.start) {
                last.end = slot.end;
            } else {
                merged.push({ ...slot });
            }
        }

        room.freeSlots = merged;
    }

    private generateRoomNames(count: number): string[] {
        const names = [
            "Aurora", "Phoenix", "Nexus", "Zenith", "Quantum", "Horizon", 
            "Velocity", "Infinity", "Summit", "Catalyst", "Vertex", "Pinnacle",
            "Momentum", "Legacy", "Odyssey", "Synergy", "Triumph", "Visionary",
            "Innovation", "Excellence", "Dynamic", "Elevation", "Genesis"
        ];
        
        if (count <= names.length) {
            return names.slice(0, count);
        }
        
        // If more rooms than names, add numbers
        const result = [...names];
        for (let i = names.length; i < count; i++) {
            result.push(`Room ${i + 1}`);
        }
        return result;
    }

    getRoomNames(): Array<{ id: number; name: string }> {
        return this.rooms.map(room => ({ id: room.id, name: room.name }));
    }

    // Initialize scheduler data from Redis or create new
    private async initializeScheduler(numberOfRooms: number): Promise<void> {
        try {
            await this.redisClient.connect();
            const restoredData = await this.restoreFromRedis();
            
            if (restoredData) {
                console.log(`Scheduler restored from Redis with ${restoredData.rooms.length} room(s)`);
            } else {
                // Initialize new rooms with names
                const roomNames = this.generateRoomNames(numberOfRooms);
                this.rooms = [];
                for (let r = 0; r < numberOfRooms; r++) {
                    this.rooms.push({
                        id: r + 1,
                        name: roomNames[r],
                        freeSlots: [{ start: this.startTicks, end: this.endTicks }],
                        activeMeetings: [],
                    });
                }
                
                console.log(`Scheduler initialized with ${numberOfRooms} room(s):`, roomNames.join(', '));
                
                // Save initial state to Redis
                this.backupToRedis();
            }
        } catch (error) {
            console.error('Redis connection failed, initializing without backup:', error);
            
            // Fallback: Initialize without Redis
            const roomNames = this.generateRoomNames(numberOfRooms);
            this.rooms = [];
            for (let r = 0; r < numberOfRooms; r++) {
                this.rooms.push({
                    id: r + 1,
                    name: roomNames[r],
                    freeSlots: [{ start: this.startTicks, end: this.endTicks }],
                    activeMeetings: [],
                });
            }
            
            console.log(`Scheduler initialized with ${numberOfRooms} room(s) (no Redis backup):`, roomNames.join(', '));
        }
    }

    // Backup scheduler state to Redis
    private async backupToRedis(): Promise<void> {
        try {
            if (this.redisClient && this.redisClient.isOpen) {
                const state = {
                    rooms: this.rooms,
                    waitingList: this.waitingList,
                    startTicks: this.startTicks,
                    endTicks: this.endTicks,
                    timestamp: new Date().toISOString(),
                    version: '1.0'
                };
                
                await this.redisClient.set(this.redisKey, JSON.stringify(state));
                console.log('Scheduler state backed up to Redis');
            }
        } catch (error) {
            console.error('Failed to backup to Redis:', error);
        }
    }

    // Restore scheduler state from Redis
    private async restoreFromRedis(): Promise<any | null> {
        try {
            if (this.redisClient && this.redisClient.isOpen) {
                const data = await this.redisClient.get(this.redisKey);
                
                if (data) {
                    const state = JSON.parse(data);
                    
                    // Validate state structure
                    if (state.rooms && Array.isArray(state.rooms) && state.version === '1.0') {
                        this.rooms = state.rooms;
                        this.waitingList = state.waitingList || [];
                        
                        // Validate restored time windows are still valid
                        const now = Date.now();
                        if (state.endTicks > now) {
                            this.startTicks = state.startTicks;
                            this.endTicks = state.endTicks;
                            
                            console.log('Successfully restored scheduler state from Redis backup');
                            console.log(`Backup created: ${state.timestamp}`);
                            return state;
                        } else {
                            console.log('Redis backup expired (past end time), initializing fresh scheduler');
                            await this.redisClient.del(this.redisKey);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Failed to restore from Redis:', error);
        }
        
        return null;
    }

    // Get Redis connection status
    public getRedisStatus(): { connected: boolean; error?: string } {
        try {
            return {
                connected: this.redisClient ? this.redisClient.isOpen : false
            };
        } catch (error) {
            return {
                connected: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Manual backup trigger
    public async forceBackup(): Promise<boolean> {
        try {
            await this.backupToRedis();
            return true;
        } catch (error) {
            console.error('Force backup failed:', error);
            return false;
        }
    }

    // Cleanup Redis connection
    public async cleanup(): Promise<void> {
        try {
            if (this.redisClient && this.redisClient.isOpen) {
                await this.redisClient.quit();
                console.log('Redis connection closed');
            }
        } catch (error) {
            console.error('Error closing Redis connection:', error);
        }
    }
}