import { Activity } from "../models/activityModel.js";
import { Group } from "../models/groupModel.js";

const categories = [
  "expenses",
  "payments",
  "groups",
  "friends",
];

const publicFields = "_id fullname username avatar";

export const getActivity = async (req, res) => {
  try {
    const userId = req.user.id;

    const category = req.query.category ?? "all";

    if (
      typeof category !== "string" ||
      (category !== "all" && !categories.includes(category))
    ) {
      return res.status(400).json({
        message: "Invalid activity category",
      });
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 10000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    const groups = await Group.find({
      members: userId,
    }).select("_id").lean();

    const groupIds = groups.map((group) => group._id);

    const visibility = {
      audience: userId,
      $or: [
        {
          category: "friends",
          group: null,
        },
        {
          category: {
            $in: ["expenses", "payments", "groups"],
          },
          group: { $in: groupIds },
        },
      ],
    };

    const filter = {
      ...visibility,
      ...(category !== "all" ? { category } : {}),
    };

    const [activities, count, ...categoryCounts] =
      await Promise.all([
        Activity.find(filter)
          .select("-audience")
          .populate("actor", publicFields)
          .populate("targetUsers", publicFields)
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Activity.countDocuments(filter),

        ...categories.map((item) =>
          Activity.countDocuments({
            $and: [visibility, { category: item }],
          })
        ),
      ]);

    const summary = Object.fromEntries(
      categories.map((item, index) => [
        item,
        categoryCounts[index],
      ])
    );

    summary.all = categoryCounts.reduce(
      (total, value) => total + value,
      0
    );

    return res.json({
      activities,
      summary,
      count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    });

  } catch (error) {
    console.error("Activity API:", error.name);

    return res.status(500).json({
      message: "Unable to load activity. Please try again.",
    });
  }
};
