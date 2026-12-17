import * as adminService from "../services/adminService.js";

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

export const dashboard = respond(() => adminService.getDashboard());
export const listProducts = respond((request) => adminService.listProducts(request.query));
export const getProduct = respond((request) => adminService.getProduct(request.params.productId));
export const createProduct = respond((request) => adminService.saveProduct(null, request.body), 201, "Product created.");
export const updateProduct = respond((request) => adminService.saveProduct(request.params.productId, request.body), 200, "Product updated.");
export const deactivateProduct = respond((request) => adminService.deactivateProduct(request.params.productId), 200, "Product deactivated.");

export const listCategories = respond((request) => adminService.listCategories(request.query));
export const createCategory = respond((request) => adminService.saveCategory(null, request.body), 201, "Category created.");
export const updateCategory = respond((request) => adminService.saveCategory(request.params.categoryId, request.body), 200, "Category updated.");
export const deleteCategory = respond((request) => adminService.deleteCategory(request.params.categoryId), 200, "Category deleted.");

export const listWoodTypes = respond((request) => adminService.listWoodTypes(request.query));
export const createWoodType = respond((request) => adminService.saveWoodType(null, request.body), 201, "Wood type created.");
export const updateWoodType = respond((request) => adminService.saveWoodType(request.params.woodTypeId, request.body), 200, "Wood type updated.");
export const deleteWoodType = respond((request) => adminService.deleteWoodType(request.params.woodTypeId), 200, "Wood type deleted.");

export const listOrders = respond((request) => adminService.listOrders(request.query));
export const listCustomOrders = respond((request) => adminService.listOrders(request.query, true));
export const getOrder = respond((request) => adminService.getOrder(request.params.orderId));
export const updateOrderStatus = respond((request) => adminService.updateOrderStatus(
  request.params.orderId,
  request.body?.status,
  request.user.id,
  request.body?.notes,
));
export const updateEstimatedDeliveryDate = respond((request) => adminService.updateEstimatedDeliveryDate(
  request.params.orderId,
  request.body?.estimatedDeliveryDate,
  request.user.id,
), 200, "Estimated delivery date updated.");

export const listCustomers = respond((request) => adminService.listCustomers(request.query));
export const getCustomer = respond((request) => adminService.getCustomer(request.params.customerId));

export const listWorkers = respond((request) => adminService.listWorkers(request.query));
export const createWorker = respond((request) => adminService.createWorker(request.body), 201, "Worker created. Save the temporary password; it will not be shown again.");
export const updateWorker = respond((request) => adminService.updateWorker(request.params.workerId, request.body), 200, "Worker updated.");
export const deactivateWorker = respond((request) => adminService.deactivateWorker(request.params.workerId), 200, "Worker deactivated.");

export const createAssignment = respond((request) => adminService.createAssignment(
  request.params.orderId,
  { ...request.body, adminId: request.user.id },
), 201, "Worker assigned to order.");
export const updateAssignment = respond((request) => adminService.updateAssignment(request.params.assignmentId, request.body), 200, "Assignment updated.");
export const cancelAssignment = respond((request) => adminService.cancelAssignment(request.params.assignmentId), 200, "Assignment cancelled.");
