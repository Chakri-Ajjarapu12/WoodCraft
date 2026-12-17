import {
  addCartItem,
  addWishlistItem,
  clearCustomerCart,
  getCustomerCart,
  getCustomerWishlist,
  moveWishlistItemToCart,
  removeCartItem,
  removeWishlistItem,
  updateCartItem,
} from "../services/shoppingService.js";

export async function getCart(request, response, next) {
  try {
    return response.status(200).json({ success: true, data: await getCustomerCart(request.user.id) });
  } catch (error) {
    next(error);
  }
}

export async function postCartItem(request, response, next) {
  try {
    const data = await addCartItem(request.user.id, request.body);
    return response.status(201).json({ success: true, message: "Product added to cart.", data });
  } catch (error) {
    next(error);
  }
}

export async function patchCartItem(request, response, next) {
  try {
    const data = await updateCartItem(request.user.id, request.params.itemId, request.body?.quantity);
    return response.status(200).json({ success: true, message: "Cart quantity updated.", data });
  } catch (error) {
    next(error);
  }
}

export async function deleteCartItem(request, response, next) {
  try {
    const data = await removeCartItem(request.user.id, request.params.itemId);
    return response.status(200).json({ success: true, message: "Cart item removed.", data });
  } catch (error) {
    next(error);
  }
}

export async function deleteCart(request, response, next) {
  try {
    const data = await clearCustomerCart(request.user.id);
    return response.status(200).json({ success: true, message: "Cart cleared.", data });
  } catch (error) {
    next(error);
  }
}

export async function getWishlist(request, response, next) {
  try {
    return response.status(200).json({ success: true, data: await getCustomerWishlist(request.user.id) });
  } catch (error) {
    next(error);
  }
}

export async function postWishlistItem(request, response, next) {
  try {
    const data = await addWishlistItem(request.user.id, request.body?.productId);
    return response.status(201).json({ success: true, message: "Product saved to wishlist.", data });
  } catch (error) {
    next(error);
  }
}

export async function deleteWishlistItem(request, response, next) {
  try {
    const data = await removeWishlistItem(request.user.id, request.params.productId);
    return response.status(200).json({ success: true, message: "Product removed from wishlist.", data });
  } catch (error) {
    next(error);
  }
}

export async function postMoveWishlistItem(request, response, next) {
  try {
    const data = await moveWishlistItemToCart(request.user.id, request.params.productId, request.body?.quantity ?? 1);
    return response.status(200).json({ success: true, message: "Product moved to cart.", data });
  } catch (error) {
    next(error);
  }
}
