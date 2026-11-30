import { prisma } from "../config/database";
import { createWelcomeNotification }
    from "../repositories/notification";

async function main() {
    const user = await prisma.user.findFirst();

    if (!user) {
        throw new Error("Create a test user first");
    }

    const results = await Promise.all(
        Array.from({ length: 20 }, () =>
            createWelcomeNotification(user.id)
        )
    );

    console.table(results);

    const count = await prisma.notification.count({
        where: {
            userId: user.id,
            title: "Welcome to Gigglo!"
        }
    });

    console.log("Welcome notifications:", count);
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());