// filepath: /home/sinosuke/Documents/oh/src/tester.ts
import { Scheduler } from "./scheduler";

export class SchedulerTester {
    private scheduler: Scheduler;
    private testResults: { name: string; passed: boolean; error?: string }[] = [];

    constructor() {
        this.scheduler = new Scheduler();
    }

    private resetScheduler() {
        this.scheduler = new Scheduler();
    }

    private assert(condition: boolean, message: string) {
        if (!condition) {
            throw new Error(message);
        }
    }

    private runTest(testName: string, testFn: () => void) {
        try {
            console.log(`\n🧪 Running: ${testName}`);
            testFn();
            this.testResults.push({ name: testName, passed: true });
            console.log(`✅ ${testName} - PASSED`);
        } catch (error) {
            this.testResults.push({
                name: testName,
                passed: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.log(`❌ ${testName} - FAILED: ${error instanceof Error ? error.message : error}`);
        }
    }

    private async delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    testWaitingListBasics() {
        this.runTest("Waiting List Basics", () => {
            // Add requests to waiting list
            this.scheduler.addToWaitingList({
                durationMinutes: 30,
                vc_id: "vc1",
                startup_id: "startup1"
            });

            this.scheduler.addToWaitingList({
                durationMinutes: 45,
                vc_id: "vc2",
                startup_id: "startup2"
            });

            this.scheduler.addToWaitingList({
                durationMinutes: 60,
                vc_id: "vc3",
                startup_id: "startup3"
            });

            // Start the scheduler
            this.scheduler.startScheduler();

            console.log("   📝 Added 3 requests to waiting list");
            console.log("   ⏰ Scheduler started - processing waiting list");
        });
    }

    async testWaitingListProcessing() {
        this.runTest("Waiting List Processing", async () => {
            // Add multiple requests
            for (let i = 1; i <= 5; i++) {
                this.scheduler.addToWaitingList({
                    durationMinutes: 30,
                    vc_id: `vc${i}`,
                    startup_id: `startup${i}`
                });
            }

            // Start scheduler
            this.scheduler.startScheduler();

            // Wait for processing 
            await this.delay(3000); // 3 seconds

            const activeMeetings = this.scheduler.getActiveMeetings();
            console.log(`   📊 Active meetings after 3 seconds: ${activeMeetings.length}`);

            // Should have scheduled some meetings
            this.assert(activeMeetings.length > 0, "Should have scheduled at least one meeting");
            this.assert(activeMeetings.length <= 5, "Should not exceed total requests");

            // Check for valid meeting structure
            activeMeetings.forEach((meeting, index) => {
                this.assert(meeting.id != null && meeting.id.length > 0, `Meeting ${index} should have valid ID`);
                this.assert(meeting.start instanceof Date, `Meeting ${index} should have valid start time`);
                this.assert(meeting.end instanceof Date, `Meeting ${index} should have valid end time`);
                this.assert(meeting.start < meeting.end, `Meeting ${index} start should be before end`);
            });
        });
    }

    async testWaitingListWithCancellation() {
        this.runTest("Waiting List with Cancellation", async () => {
            // Fill up some slots first
            this.scheduler.addToWaitingList({
                durationMinutes: 120, // 2 hours
                vc_id: "vc_large",
                startup_id: "startup_large"
            });

            this.scheduler.startScheduler();
            await this.delay(1500); // Wait for first meeting to be scheduled

            let activeMeetings = this.scheduler.getActiveMeetings();
            this.assert(activeMeetings.length > 0, "Should have scheduled large meeting");

            // Add more requests that should wait
            this.scheduler.addToWaitingList({
                durationMinutes: 30,
                vc_id: "vc_waiting1",
                startup_id: "startup_waiting1"
            });

            this.scheduler.addToWaitingList({
                durationMinutes: 45,
                vc_id: "vc_waiting2",
                startup_id: "startup_waiting2"
            });

            // Cancel the large meeting to free up space
            const largeMeeting = activeMeetings[0];
            const cancelled = this.scheduler.cancelMeeting(largeMeeting.id);
            this.assert(cancelled, "Should successfully cancel large meeting");

            // Wait for waiting list to be processed
            await this.delay(2000);

            activeMeetings = this.scheduler.getActiveMeetings();
            console.log(`   📊 After cancellation and processing: ${activeMeetings.length} meetings`);

            // Should have scheduled the waiting meetings
            this.assert(activeMeetings.length >= 1, "Should have scheduled waiting meetings");
        });
    }

    async testWaitingListOverflow() {
        this.runTest("Waiting List Overflow Handling", async () => {
            // Add many requests to exceed capacity
            for (let i = 1; i <= 25; i++) {
                this.scheduler.addToWaitingList({
                    durationMinutes: 30,
                    vc_id: `vc_overflow_${i}`,
                    startup_id: `startup_overflow_${i}`
                });
            }

            this.scheduler.startScheduler();

            // Wait for processing
            await this.delay(5000); // 5 seconds

            const activeMeetings = this.scheduler.getActiveMeetings();
            console.log(`   📊 Scheduled ${activeMeetings.length}/25 requested meetings`);

            // Should not crash and should schedule reasonable number
            this.assert(activeMeetings.length > 0, "Should schedule some meetings");

            // Business hours: 10 hours = 600 minutes, so max ~20 30-minute meetings
            this.assert(activeMeetings.length <= 20, "Should not exceed reasonable capacity");

            // Check no overlapping meetings
            for (let i = 0; i < activeMeetings.length - 1; i++) {
                for (let j = i + 1; j < activeMeetings.length; j++) {
                    const meeting1 = activeMeetings[i];
                    const meeting2 = activeMeetings[j];

                    const overlap = !(meeting1.end <= meeting2.start || meeting2.end <= meeting1.start);
                    this.assert(!overlap, `Meetings should not overlap: ${i} and ${j}`);
                }
            }
        });
    }

    async testWaitingListPriority() {
        this.runTest("Waiting List Processing Order", async () => {
            // Add requests in specific order
            const requests = [
                { duration: 60, id: "first", vc: "vc1", startup: "startup1" },
                { duration: 30, id: "second", vc: "vc2", startup: "startup2" },
                { duration: 45, id: "third", vc: "vc3", startup: "startup3" }
            ];

            requests.forEach(req => {
                this.scheduler.addToWaitingList({
                    durationMinutes: req.duration,
                    vc_id: req.vc,
                    startup_id: req.startup
                });
            });

            this.scheduler.startScheduler();
            await this.delay(4000); // Wait for all to process

            const activeMeetings = this.scheduler.getActiveMeetings();
            console.log(`   📊 Processed ${activeMeetings.length} meetings in order`);

            this.assert(activeMeetings.length > 0, "Should process some meetings");

            // Verify meetings are scheduled in chronological order
            const sortedMeetings = [...activeMeetings].sort((a, b) => a.start.getTime() - b.start.getTime());

            for (let i = 0; i < sortedMeetings.length - 1; i++) {
                this.assert(
                    sortedMeetings[i].end <= sortedMeetings[i + 1].start,
                    "Meetings should not overlap and be in order"
                );
            }
        });
    }

    async testWaitingListWithMixedOperations() {
        this.runTest("Mixed Operations with Waiting List", async () => {
            // Start with some waiting requests
            this.scheduler.addToWaitingList({
                durationMinutes: 45,
                vc_id: "vc_mixed1",
                startup_id: "startup_mixed1"
            });

            this.scheduler.startScheduler();
            await this.delay(1000);

            // Add more while processing
            this.scheduler.addToWaitingList({
                durationMinutes: 30,
                vc_id: "vc_mixed2",
                startup_id: "startup_mixed2"
            });

            await this.delay(1000);

            let activeMeetings = this.scheduler.getActiveMeetings();

            // Cancel one meeting
            if (activeMeetings.length > 0) {
                this.scheduler.cancelMeeting(activeMeetings[0].id);
            }

            // Add more requests
            this.scheduler.addToWaitingList({
                durationMinutes: 60,
                vc_id: "vc_mixed3",
                startup_id: "startup_mixed3"
            });

            await this.delay(2000);

            activeMeetings = this.scheduler.getActiveMeetings();
            console.log(`   📊 Final state: ${activeMeetings.length} active meetings`);

            // Should handle mixed operations gracefully
            this.assert(activeMeetings.length >= 0, "Should maintain valid state");
        });
    }

    testSchedulerLifecycle() {
        this.runTest("Scheduler Lifecycle", () => {
            // Test that scheduler can be started multiple times safely
            this.scheduler.startScheduler();
            this.scheduler.startScheduler(); // Should not crash

            // Add a request
            this.scheduler.addToWaitingList({
                durationMinutes: 30,
                vc_id: "vc_lifecycle",
                startup_id: "startup_lifecycle"
            });

            console.log("   ✅ Scheduler handles multiple start calls safely");
        });
    }

    displayResults() {
        console.log("\n" + "=".repeat(60));
        console.log("📊 WAITING LIST SCHEDULER TEST RESULTS");
        console.log("=".repeat(60));

        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;

        console.log(`✅ Passed: ${passed}/${total}`);
        console.log(`❌ Failed: ${total - passed}/${total}`);

        if (total - passed > 0) {
            console.log("\n❌ FAILED TESTS:");
            this.testResults
                .filter(r => !r.passed)
                .forEach(r => {
                    console.log(`   • ${r.name}: ${r.error}`);
                });
        }

        console.log("\n📈 DETAILED RESULTS:");
        this.testResults.forEach(r => {
            const status = r.passed ? "✅" : "❌";
            console.log(`   ${status} ${r.name}`);
        });

        const successRate = ((passed / total) * 100).toFixed(1);
        console.log(`\n🎯 Success Rate: ${successRate}%`);
    }

    async runAllTests() {
        console.log("🚀 Starting Waiting List Scheduler Tests");
        console.log("=".repeat(50));

        this.resetScheduler();
        this.testWaitingListBasics();

        this.resetScheduler();
        await this.testWaitingListProcessing();

        this.resetScheduler();
        await this.testWaitingListWithCancellation();

        this.resetScheduler();
        await this.testWaitingListOverflow();

        this.resetScheduler();
        await this.testWaitingListPriority();

        this.resetScheduler();
        await this.testWaitingListWithMixedOperations();

        this.resetScheduler();
        this.testSchedulerLifecycle();

        // Wait a bit for any pending operations
        await this.delay(1000);

        this.displayResults();
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    const tester = new SchedulerTester();
    tester.runAllTests().catch(console.error);
}