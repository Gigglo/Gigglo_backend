import { maintenanceQueue } from "../queue/maintaince";

import { producerConnection }
    from "../config/queue";

async function setup() {
    try {
        await maintenanceQueue.upsertJobScheduler(
            "cleanup-sessions",
            {
                every: 60000
            },
            {
                name: "cleanup-expired-sessions",
                data: {}
            }
        );

        console.log("Scheduler configured");
    } finally {
        await maintenanceQueue.close();
        await producerConnection.quit();
    }
}

setup().catch(console.error);