import { pgTable, uuid, text, bigint, timestamp, index } from "drizzle-orm/pg-core";

export const startups = pgTable("startups", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").defaultNow()
});


export const meetings = pgTable("meetings", {
    id: uuid("id").primaryKey(),

    startupId: uuid("startup_id")
        .notNull()
        .references(() => startups.id),

    vcId: uuid("vc_id").notNull(),

    startTick: bigint("start_tick", { mode: "number" }).notNull(),
    endTick: bigint("end_tick", { mode: "number" }).notNull(),

    status: text("status").default("scheduled"),

    createdAt: timestamp("created_at").defaultNow()
}, (table) => ({
    startupIdx: index("meetings_startup_idx").on(table.startupId),
    startIdx: index("meetings_start_idx").on(table.startTick)
}));