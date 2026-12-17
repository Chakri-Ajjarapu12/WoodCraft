import { prisma } from "../config/database.js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const assignmentStatuses = ["ASSIGNED", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const orderStatuses = [
  "PENDING",
  "CONFIRMED",
  "CUSTOMIZATION_APPROVED",
  "PROCESSING",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "READY_FOR_DELIVERY",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];
const workerTransitions = {
  ASSIGNED: ["ACCEPTED"],
  ACCEPTED: ["IN_PROGRESS"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};
const assignmentInclude = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      status: true,
      customerNotes: true,
      createdAt: true,
      user: { select: { name: true } },
      address: {
        select: {
          fullName: true,
          phone: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          postalCode: true,
          country: true,
        },
      },
      items: {
        select: {
          id: true,
          productId: true,
          productName: true,
          quantity: true,
          customizationDetails: true,
          product: {
            select: {
              name: true,
              thumbnail: true,
              category: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  },
};
const detailInclude = {
  ...assignmentInclude,
  order: {
    ...assignmentInclude.order,
    select: {
      ...assignmentInclude.order.select,
      statusHistory: {
        take: 40,
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { name: true, role: true } } },
      },
    },
  },
};

export class WorkerError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requireUuid(value, label) {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new WorkerError(400, `${label} must be a valid ID.`);
  }
  return value;
}

function requiredText(value, label, maximum) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new WorkerError(400, `${label} is required and must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function pageOptions(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || page > 100000) throw new WorkerError(400, "Page must be a positive whole number.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new WorkerError(400, "Limit must be between 1 and 100.");
  return { page, limit, skip: (page - 1) * limit };
}

function historyNote(kind, note) {
  return `${kind}: ${note}`;
}

async function addOrderHistory(transaction, orderId, status, workerId, notes) {
  return transaction.orderStatusHistory.create({
    data: { orderId, status, changedById: workerId, notes },
  });
}

export async function getDashboard(workerId) {
  const id = requireUuid(workerId, "Worker ID");
  const [totalAssigned, pending, accepted, inProduction, completed, recentAssignments] = await Promise.all([
    prisma.workerAssignment.count({ where: { workerId: id, status: { not: "CANCELLED" } } }),
    prisma.workerAssignment.count({ where: { workerId: id, status: "ASSIGNED" } }),
    prisma.workerAssignment.count({ where: { workerId: id, status: "ACCEPTED" } }),
    prisma.workerAssignment.count({ where: { workerId: id, status: "IN_PROGRESS" } }),
    prisma.workerAssignment.count({ where: { workerId: id, status: "COMPLETED" } }),
    prisma.workerAssignment.findMany({
      where: { workerId: id, status: { not: "CANCELLED" } },
      take: 6,
      orderBy: { updatedAt: "desc" },
      include: assignmentInclude,
    }),
  ]);
  return {
    metrics: { totalAssigned, pending, accepted, inProduction, completed },
    recentAssignments,
  };
}

export async function listAssignments(workerId, query) {
  const id = requireUuid(workerId, "Worker ID");
  const { page, limit, skip } = pageOptions(query);
  const status = query.status;
  if (status && !assignmentStatuses.includes(status)) throw new WorkerError(400, "Assignment status is invalid.");
  const orderStatus = query.orderStatus;
  if (orderStatus && !orderStatuses.includes(orderStatus)) throw new WorkerError(400, "Order status is invalid.");
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 100) : "";
  const where = {
    workerId: id,
    ...(status ? { status } : {}),
    ...(orderStatus ? { order: { is: { status: orderStatus } } } : {}),
    ...(search ? {
      OR: [
        { order: { is: { orderNumber: { contains: search, mode: "insensitive" } } } },
        { order: { is: { user: { is: { name: { contains: search, mode: "insensitive" } } } } } },
        { order: { is: { items: { some: { productName: { contains: search, mode: "insensitive" } } } } } },
      ],
    } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.workerAssignment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: "desc" },
      include: assignmentInclude,
    }),
    prisma.workerAssignment.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getAssignment(workerId, assignmentIdInput) {
  const id = requireUuid(assignmentIdInput, "Assignment ID");
  const assignment = await prisma.workerAssignment.findFirst({
    where: { id, workerId: requireUuid(workerId, "Worker ID") },
    include: detailInclude,
  });
  if (!assignment) throw new WorkerError(404, "Assignment not found.");
  return assignment;
}

export async function updateAssignmentStatus(workerIdInput, assignmentIdInput, targetStatus) {
  const workerId = requireUuid(workerIdInput, "Worker ID");
  const assignmentId = requireUuid(assignmentIdInput, "Assignment ID");
  if (!["ACCEPTED", "IN_PROGRESS", "COMPLETED"].includes(targetStatus)) {
    throw new WorkerError(400, "Workers may accept assignments, begin production, or complete production.");
  }

  await prisma.$transaction(async (transaction) => {
    const assignment = await transaction.workerAssignment.findFirst({
      where: { id: assignmentId, workerId },
      include: { order: { select: { id: true, status: true } } },
    });
    if (!assignment) throw new WorkerError(404, "Assignment not found.");
    if (!workerTransitions[assignment.status].includes(targetStatus)) {
      throw new WorkerError(409, `Cannot change assignment from ${assignment.status} to ${targetStatus}.`);
    }

    if (targetStatus === "COMPLETED" && assignment.qualityStatus !== "PASSED") {
      throw new WorkerError(409, assignment.qualityStatus === "FAILED"
        ? "Resolve the reported quality failure and record a passing inspection before completing this assignment."
        : "A passing quality inspection is required before completing this assignment.");
    }

    let orderStatus = assignment.order.status;
    if (targetStatus === "IN_PROGRESS") {
      if (!["CONFIRMED", "CUSTOMIZATION_APPROVED", "PROCESSING", "IN_PRODUCTION"].includes(orderStatus)) {
        throw new WorkerError(409, "The order must be confirmed or customization-approved before production can begin.");
      }
      if (orderStatus !== "IN_PRODUCTION") {
        await transaction.order.update({ where: { id: assignment.order.id }, data: { status: "IN_PRODUCTION" } });
        orderStatus = "IN_PRODUCTION";
      }
    } else if (targetStatus === "COMPLETED" && orderStatus !== "IN_PRODUCTION") {
      throw new WorkerError(409, "The order must be in production before this assignment can be completed.");
    }

    await transaction.workerAssignment.update({
      where: { id: assignment.id },
      data: {
        status: targetStatus,
        ...(targetStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
      },
    });
    if (targetStatus === "COMPLETED") {
      const activeAssignments = await transaction.workerAssignment.count({
        where: { orderId: assignment.order.id, status: { in: ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"] } },
      });
      if (activeAssignments === 0) {
        await transaction.order.update({
          where: { id: assignment.order.id, status: "IN_PRODUCTION" },
          data: { status: "QUALITY_CHECK" },
        });
        orderStatus = "QUALITY_CHECK";
      }
    }
    const message = targetStatus === "ACCEPTED"
      ? "Worker accepted the production assignment."
      : targetStatus === "IN_PROGRESS"
        ? "Worker started production."
        : orderStatus === "QUALITY_CHECK"
          ? "All production assignments completed after passing quality inspection; order entered quality check."
          : "Worker completed the production assignment after passing quality inspection.";
    await addOrderHistory(transaction, assignment.order.id, orderStatus, workerId, message);
  });

  return getAssignment(workerId, assignmentId);
}

export async function addProductionNote(workerIdInput, assignmentIdInput, input) {
  const workerId = requireUuid(workerIdInput, "Worker ID");
  const assignmentId = requireUuid(assignmentIdInput, "Assignment ID");
  const kind = input?.kind;
  if (!["PROGRESS", "DEFECT"].includes(kind)) throw new WorkerError(400, "Note kind must be PROGRESS or DEFECT.");
  const note = requiredText(input?.note, "Production note", 1000);

  await prisma.$transaction(async (transaction) => {
    const assignment = await transaction.workerAssignment.findFirst({
      where: { id: assignmentId, workerId },
      include: { order: { select: { id: true, status: true } } },
    });
    if (!assignment) throw new WorkerError(404, "Assignment not found.");
    if (!["ACCEPTED", "IN_PROGRESS"].includes(assignment.status)) {
      throw new WorkerError(409, "Production notes can only be added to accepted or active assignments.");
    }
    const entry = historyNote(kind === "DEFECT" ? "Production problem" : "Production progress", note);
    const notes = [assignment.notes, entry].filter(Boolean).join("\n").slice(-10000);
    await transaction.workerAssignment.update({
      where: { id: assignment.id },
      data: { notes },
    });
    await addOrderHistory(transaction, assignment.order.id, assignment.order.status, workerId, entry);
  });
  return getAssignment(workerId, assignmentId);
}

export async function recordQualityInspection(workerIdInput, assignmentIdInput, input) {
  const workerId = requireUuid(workerIdInput, "Worker ID");
  const assignmentId = requireUuid(assignmentIdInput, "Assignment ID");
  const result = input?.result;
  if (!["PASSED", "FAILED"].includes(result)) throw new WorkerError(400, "Inspection result must be PASSED or FAILED.");
  const notes = requiredText(input?.notes, "Inspection notes", 1000);

  await prisma.$transaction(async (transaction) => {
    const assignment = await transaction.workerAssignment.findFirst({
      where: { id: assignmentId, workerId },
      include: { order: { select: { id: true, status: true } } },
    });
    if (!assignment) throw new WorkerError(404, "Assignment not found.");
    if (assignment.status !== "IN_PROGRESS" || assignment.order.status !== "IN_PRODUCTION") {
      throw new WorkerError(409, "Quality inspections are available only while the order is in production.");
    }
    const qualityNotes = assignment.qualityStatus === "FAILED" && result === "PASSED"
      ? `Re-inspected after previous failure. Corrective action: ${notes}`
      : notes;
    await transaction.workerAssignment.update({
      where: { id: assignment.id },
      data: { qualityStatus: result, qualityNotes, qualityCheckedAt: new Date() },
    });
    await addOrderHistory(
      transaction,
      assignment.order.id,
      assignment.order.status,
      workerId,
      `Quality inspection ${result}: ${qualityNotes}`,
    );
  });
  return getAssignment(workerId, assignmentId);
}

export async function markReadyForDelivery(workerIdInput, assignmentIdInput) {
  const workerId = requireUuid(workerIdInput, "Worker ID");
  const assignmentId = requireUuid(assignmentIdInput, "Assignment ID");

  await prisma.$transaction(async (transaction) => {
    const assignment = await transaction.workerAssignment.findFirst({
      where: { id: assignmentId, workerId },
      include: { order: { select: { id: true, status: true } } },
    });
    if (!assignment) throw new WorkerError(404, "Assignment not found.");
    if (assignment.status !== "COMPLETED") throw new WorkerError(409, "Complete your assignment before preparing the order for delivery.");
    if (assignment.order.status === "READY_FOR_DELIVERY") return;
    if (assignment.order.status !== "QUALITY_CHECK") {
      throw new WorkerError(409, "The order must pass production and quality inspection before delivery preparation.");
    }

    const assignments = await transaction.workerAssignment.findMany({
      where: { orderId: assignment.order.id },
      select: { status: true, qualityStatus: true },
    });
    const incomplete = assignments.some((entry) =>
      !["COMPLETED", "CANCELLED"].includes(entry.status)
      || (entry.status === "COMPLETED" && entry.qualityStatus !== "PASSED"));
    if (incomplete) throw new WorkerError(409, "Every active production assignment must be completed after passing quality inspection before delivery preparation.");

    const update = await transaction.order.updateMany({
      where: { id: assignment.order.id, status: "QUALITY_CHECK" },
      data: { status: "READY_FOR_DELIVERY" },
    });
    if (update.count) {
      await addOrderHistory(transaction, assignment.order.id, "READY_FOR_DELIVERY", workerId, "All production assignments completed; order prepared for delivery.");
    }
  });

  return getAssignment(workerId, assignmentId);
}
