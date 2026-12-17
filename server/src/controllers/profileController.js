import * as profileService from "../services/profileService.js";

export async function getProfile(request, response, next) {
  try {
    response.status(200).json({ success: true, data: await profileService.getCustomerProfile(request.user.id) });
  } catch (error) { next(error); }
}

export async function updateProfile(request, response, next) {
  try {
    response.status(200).json({ success: true, message: "Profile updated.", data: await profileService.updateCustomerProfile(request.user.id, request.body || {}) });
  } catch (error) { next(error); }
}

export async function changePassword(request, response, next) {
  try {
    response.status(200).json({ success: true, message: "Password changed successfully.", data: await profileService.changeCustomerPassword(request.user.id, request.body || {}) });
  } catch (error) { next(error); }
}

export async function getAddresses(request, response, next) {
  try {
    response.status(200).json({ success: true, data: { items: await profileService.listCustomerAddresses(request.user.id) } });
  } catch (error) { next(error); }
}

export async function createAddress(request, response, next) {
  try {
    response.status(201).json({ success: true, message: "Address added.", data: await profileService.createCustomerAddress(request.user.id, request.body || {}) });
  } catch (error) { next(error); }
}

export async function updateAddress(request, response, next) {
  try {
    response.status(200).json({ success: true, message: "Address updated.", data: await profileService.updateCustomerAddress(request.user.id, request.params.addressId, request.body || {}) });
  } catch (error) { next(error); }
}

export async function setDefaultAddress(request, response, next) {
  try {
    response.status(200).json({ success: true, message: "Default address updated.", data: await profileService.setDefaultCustomerAddress(request.user.id, request.params.addressId) });
  } catch (error) { next(error); }
}

export async function deleteAddress(request, response, next) {
  try {
    await profileService.deleteCustomerAddress(request.user.id, request.params.addressId);
    response.status(200).json({ success: true, message: "Address deleted." });
  } catch (error) { next(error); }
}

export async function getDashboard(request, response, next) {
  try {
    response.status(200).json({ success: true, data: await profileService.getCustomerDashboard(request.user.id) });
  } catch (error) { next(error); }
}
