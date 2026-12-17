import * as workerService from "../services/workerService.js";

const respond = (handler, status = 200, message) => async (request, response, next) => {
  try {
    const data = await handler(request);
    return response.status(status).json({
      success: true,
      ...(message ? { message } : {}),
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const dashboard = respond((request) => workerService.getDashboard(request.user.id));
export const listAssignments = respond((request) => workerService.listAssignments(request.user.id, request.query));
export const getAssignment = respond((request) => workerService.getAssignment(request.user.id, request.params.assignmentId));
export const updateAssignmentStatus = respond((request) => workerService.updateAssignmentStatus(
  request.user.id,
  request.params.assignmentId,
  request.body?.status,
));
export const addProductionNote = respond((request) => workerService.addProductionNote(
  request.user.id,
  request.params.assignmentId,
  request.body,
), 201, "Production note recorded.");
export const recordQualityInspection = respond((request) => workerService.recordQualityInspection(
  request.user.id,
  request.params.assignmentId,
  request.body,
), 200, "Quality inspection recorded.");
export const markReadyForDelivery = respond((request) => workerService.markReadyForDelivery(
  request.user.id,
  request.params.assignmentId,
), 200, "Order prepared for delivery.");
