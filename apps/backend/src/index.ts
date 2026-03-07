import express from "express"; 
import { Scheduler } from "./scheduler";
import { Mutex } from "async-mutex";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import cors from "cors";
import cookieParser from "cookie-parser"; // Add this import

const app = express();
const port = 4000;

const client = postgres(process.env.DATABASE_URL || "")
const db = drizzle({ client });
const scheduler = new Scheduler(db, 3, 8, 18, 1);
const schedulerLock = new Mutex();

app.use(express.json());
app.use(cookieParser()); // Add cookie parser middleware
app.use(cors({
  origin: ["http://localhost:3000"],
  credentials: true,
  methods: ["GET","POST","PUT","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"]
}));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.get("/rooms", async (req, res) => {
    try {
        await schedulerLock.runExclusive(() => {
            const rooms = scheduler.getRoomNames();
            res.json(rooms);
        });
    } catch (err) {
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.get("/redis-status", async (req, res) => {
    try {
        const status = scheduler.getRedisStatus();
        res.json(status);
    } catch (err) {
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.post("/backup", async (req, res) => {
    try {
        const success = await scheduler.forceBackup();
        if (success) {
            res.json({ message: "Backup completed successfully" });
        } else {
            res.status(500).json({ error: "Backup failed" });
        }
    } catch (err) {
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.get("/meetings/:startupId", async (req, res) => {
    try {
        const { startupId } = req.params;
        await schedulerLock.runExclusive(() => {
            const allMeetings = scheduler.getActiveMeetings();
            const startupMeetings = allMeetings.filter(meeting => 
                meeting.startup_id === startupId
            );
            res.json(startupMeetings);
        });
    } catch (err) {
        console.log("Error fetching startup meetings:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.get("/schedule/:startupName", (req, res) => {
    const { startupName } = req.params;
    const { vc_id } = req.query;
    
    if (!vc_id) {
        return res.status(400).json({ error: "vc_id query parameter is required" });
    }
    
    // Generate startup_id from name for consistency
    const startup_id = `startup_${startupName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Math.random().toString(36).slice(2, 6)}`;
    
    // Redirect to frontend with both vc_id and startup_id
    res.redirect(`http://localhost:3000/schedule?vc_id=${vc_id}&startup_id=${startup_id}&startup_name=${encodeURIComponent(startupName)}`);
});

app.post("/schedule", async (req, res) => { // Make async
    try {
        const { durationMinutes, vc_id, startup_id, startup_name } = req.body;
        console.log("Received schedule request:", { durationMinutes, vc_id, startup_id, startup_name });
        await schedulerLock.runExclusive(() => { // Add await
            const meeting = scheduler.scheduleMeeting({durationMinutes, vc_id, startup_id, startup_name});
            if (meeting) {
                res.json(meeting);
            } else {
                res.status(400).json({ error: "No suitable time slot available" });
            }
        });
    } catch(err) {
        console.log("Error scheduling meeting:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.post("/register-vc", (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: "VC name is required" });
    }

    if (req.cookies.vc_id) {
      return res.json({ vc_id: req.cookies.vc_id });
    }

    const vc_id = `vc_${Math.random().toString(36).slice(2, 9)}`;

    res.cookie("vc_id", vc_id, {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({ vc_id });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/cancel", async (req, res) => { // Make async
    try {
        const { meetingId } = req.body;
        await schedulerLock.runExclusive(() => { // Add await
            const success = scheduler.cancelMeeting(meetingId);
            if (success) {
                res.json({ message: "Meeting cancelled successfully" });
            } else {
                res.status(404).json({ error: "Meeting not found" });
            }
        });
    } catch (err) {
        console.log("Error cancelling meeting:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.post("/mark-meeting-complete", async (req, res) => { // Make async
    try {
        const { meetingId } = req.body;
        await schedulerLock.runExclusive(() => { // Add await
            const success = scheduler.markMeetingAsCompleted(meetingId);
            if (success) {
                res.json({ message: "Meeting marked as completed successfully" });
            } else {
                res.status(404).json({ error: "Meeting not found" });
            }
        });
    } catch (err) {
        console.log("Error marking meeting as completed:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.post("/admin/complete-meeting", async (req, res) => {
    try {
        const { meetingId, adminKey } = req.body;
        
        // Simple admin authentication - you can enhance this
        if (adminKey !== "admin123") {
            return res.status(403).json({ error: "Unauthorized" });
        }
        
        await schedulerLock.runExclusive(() => {
            const success = scheduler.markMeetingAsCompleted(meetingId);
            if (success) {
                res.json({ message: "Meeting completed by admin" });
            } else {
                res.status(404).json({ error: "Meeting not found" });
            }
        });
    } catch (err) {
        console.log("Error completing meeting (admin):", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.get("/active-meetings", async (req, res) => { // Make async
    try {
        await schedulerLock.runExclusive(() => { // Add await
            const {meetingId} = req.query;
            if (meetingId) {
                const meeting = scheduler.getActiveMeetings().find(m => m.id === meetingId);
                if (meeting) {
                    res.json(meeting);
                } else {
                    res.status(404).json({ error: "Meeting not found" });
                }
                return;
            }
            const activeMeetings = scheduler.getActiveMeetings();
            res.json(activeMeetings);
        });
    } catch (err) {
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Received SIGINT, shutting down gracefully...');
    await scheduler.cleanup();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('Received SIGTERM, shutting down gracefully...');
    await scheduler.cleanup();
    process.exit(0);
});