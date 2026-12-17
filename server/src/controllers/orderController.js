import * as orderService from "../services/orderService.js";

export async function placeOrder(request, response, next) {
  try {
    const data = await orderService.placeCustomerOrder(
      request.user.id,
      request.get("Idempotency-Key"),
      request.body,
    );
    return response.status(201).json({ success: true, message: "Order placed. Payment will be collected on delivery.", data });
  } catch (error) {
    next(error);
  }
}

export async function listOrders(request, response, next) {
  try {
    return response.status(200).json({ success: true, data: { items: await orderService.listCustomerOrders(request.user.id) } });
  } catch (error) {
    next(error);
  }
}

export async function getOrder(request, response, next) {
  try {
    return response.status(200).json({ success: true, data: await orderService.getCustomerOrder(request.user.id, request.params.orderId) });
  } catch (error) {
    next(error);
  }
}
