import {
  Activity,
  ACTIVITY_TYPES,
} from "../models/activityModel.js";

export async function recordActivity(
  {
    actor,
    group = null,
    audience,
    actionType,
    entityId,
    entityTitle = "",
    groupName = "",
    targetUsers = [],
    amountPaise = null,
  },
  { session } = {}
) {
  const category = ACTIVITY_TYPES[actionType];

  if (!category) {
    throw new Error("Unsupported activity type");
  }

  if (!Array.isArray(audience)) {
    throw new Error("Activity audience must be an array");
  }

  const uniqueAudience = [
    ...new Set(audience.map(String)),
  ];

  const uniqueTargets = [
    ...new Set(targetUsers.map(String)),
  ];

  const [activity] = await Activity.create(
    [
      {
        actor,
        group,
        audience: uniqueAudience,
        category,
        actionType,
        entityId,
        entityTitle,
        groupName,
        targetUsers: uniqueTargets,
        amountPaise,
      },
    ],
    session ? { session } : {}
  );

  return activity;
}
