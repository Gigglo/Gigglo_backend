import { Router } from "express";

import { authenticate }
    from "../middlewares/auth";

import * as Controller
    from "../controllers/notification";

const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get(
    "/", Controller.getNotifications
);

notificationRouter.get(
    "/sync", Controller.syncNotifications
);

notificationRouter.get(
    "/unread-count", Controller.getUnreadCount
);

notificationRouter.patch(
    "/read-all", Controller.markAllNotificationsRead
);

notificationRouter.patch(
    "/:id/read", Controller.markNotificationRead
);

export default notificationRouter;