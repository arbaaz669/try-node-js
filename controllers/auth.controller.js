const { signInService } = require('../services/auth.service');
const { generateTokens } = require('../utils/jwt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const signIn = async (req, res) => {
  try {
    const { email, password, portal } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Must include email and password." });
    }
    console.log(email,password)
    const user = await signInService({ email, password });
    console.log(user)
    // Status checks
    // if (user.status === 'suspended') {
    //   return res.status(403).json({ error: "Your account is suspended." });
    // }

    // if (user.status === 'inactive') {
    //   return res.status(403).json({ error: "Your account is inactive." });
    // }

    // Mark user online
    if (!user.is_online) {
      await prisma.user.update({
        where: { id: user.id },
        data: { is_online: true }
      });
    }

    // Generate tokens
    const { access, refresh } = generateTokens(user);

    // Set cookie (same as Django)
    res.cookie("refresh_token", refresh, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      access,
      refresh
    });

  } catch (err) {
    return res.status(400).json({
      error: err.message
    });
  }
};


const currentUser = async (req, res) => {
  try {
    const userId = req.user.id; // from JWT middleware

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ detail: "User not found." });
    }

    let permissions = [
      "admin.logentry.add",
      "admin.logentry.change",
      "admin.logentry.delete",
      "admin.logentry.view",
      "application.notification.add",
      "application.notification.change",
      "application.notification.delete",
      "application.notification.view",
      "auth.group.add",
      "auth.group.change",
      "auth.group.delete",
      "auth.group.view",
      "auth.permission.add",
      "auth.permission.change",
      "auth.permission.delete",
      "auth.permission.view",
      "booking.booking.add",
      "booking.booking.change",
      "booking.booking.delete",
      "booking.booking.view",
      "booking.booking_discounts.add",
      "booking.booking_discounts.change",
      "booking.booking_discounts.delete",
      "booking.booking_discounts.view",
      "booking.bookingassignment.add",
      "booking.bookingassignment.change",
      "booking.bookingassignment.delete",
      "booking.bookingassignment.view",
      "booking.bookinglog.add",
      "booking.bookinglog.change",
      "booking.bookinglog.delete",
      "booking.bookinglog.view",
      "booking.bookingrequest.add",
      "booking.bookingrequest.change",
      "booking.bookingrequest.delete",
      "booking.bookingrequest.view",
      "booking.bookingservice.add",
      "booking.bookingservice.change",
      "booking.bookingservice.delete",
      "booking.bookingservice.view",
      "booking.payment.add",
      "booking.payment.change",
      "booking.payment.delete",
      "booking.payment.view",
      "booking.shopifywebhooklog.add",
      "booking.shopifywebhooklog.change",
      "booking.shopifywebhooklog.delete",
      "booking.shopifywebhooklog.view",
      "booking.smslog.add",
      "booking.smslog.change",
      "booking.smslog.delete",
      "booking.smslog.view",
      "chat.chat.add",
      "chat.chat.change",
      "chat.chat.delete",
      "chat.chat.view",
      "chat.chatadtracking.add",
      "chat.chatadtracking.change",
      "chat.chatadtracking.delete",
      "chat.chatadtracking.view",
      "chat.chatreminder.add",
      "chat.chatreminder.change",
      "chat.chatreminder.delete",
      "chat.chatreminder.view",
      "chat.message.add",
      "chat.message.change",
      "chat.message.delete",
      "chat.message.view",
      "chat.quickreply.add",
      "chat.quickreply.change",
      "chat.quickreply.delete",
      "chat.quickreply.view",
      "chat.requestcallback.add",
      "chat.requestcallback.change",
      "chat.requestcallback.delete",
      "chat.requestcallback.view",
      "chat.waprofile.add",
      "chat.waprofile.change",
      "chat.waprofile.delete",
      "chat.waprofile.view",
      "company.company.add",
      "company.company.change",
      "company.company.delete",
      "company.company.view",
      "contenttypes.contenttype.add",
      "contenttypes.contenttype.change",
      "contenttypes.contenttype.delete",
      "contenttypes.contenttype.view",
      "core.agentbreak.add",
      "core.agentbreak.change",
      "core.agentbreak.delete",
      "core.agentbreak.view",
      "core.customuser.add",
      "core.customuser.change",
      "core.customuser.delete",
      "core.customuser.view",
      "core.devicetoken.add",
      "core.devicetoken.change",
      "core.devicetoken.delete",
      "core.devicetoken.view",
      "core.employeedocument.add",
      "core.employeedocument.change",
      "core.employeedocument.delete",
      "core.employeedocument.view",
      "core.employeeprofile.add",
      "core.employeeprofile.change",
      "core.employeeprofile.delete",
      "core.employeeprofile.view",
      "core.otp.add",
      "core.otp.change",
      "core.otp.delete",
      "core.otp.view",
      "core.passwordresettoken.add",
      "core.passwordresettoken.change",
      "core.passwordresettoken.delete",
      "core.passwordresettoken.view",
      "core.userdevice.add",
      "core.userdevice.change",
      "core.userdevice.delete",
      "core.userdevice.view",
      "discounts.buyxgetyrule.add",
      "discounts.buyxgetyrule.change",
      "discounts.buyxgetyrule.delete",
      "discounts.buyxgetyrule.view",
      "discounts.discount.add",
      "discounts.discount.change",
      "discounts.discount.delete",
      "discounts.discount.view",
      "discounts.discountcustomer.add",
      "discounts.discountcustomer.change",
      "discounts.discountcustomer.delete",
      "discounts.discountcustomer.view",
      "discounts.discountusage.add",
      "discounts.discountusage.change",
      "discounts.discountusage.delete",
      "discounts.discountusage.view",
      "discounts.orderdiscountrule.add",
      "discounts.orderdiscountrule.change",
      "discounts.orderdiscountrule.delete",
      "discounts.orderdiscountrule.view",
      "discounts.productdiscountrule.add",
      "discounts.productdiscountrule.change",
      "discounts.productdiscountrule.delete",
      "discounts.productdiscountrule.view",
      "inventory.branch.add",
      "inventory.branch.change",
      "inventory.branch.delete",
      "inventory.branch.view",
      "inventory.branchstock.add",
      "inventory.branchstock.change",
      "inventory.branchstock.delete",
      "inventory.branchstock.view",
      "inventory.category.add",
      "inventory.category.change",
      "inventory.category.delete",
      "inventory.category.view",
      "inventory.inventory.add",
      "inventory.inventory.change",
      "inventory.inventory.delete",
      "inventory.inventory.view",
      "inventory.product.add",
      "inventory.product.change",
      "inventory.product.delete",
      "inventory.product.view",
      "inventory.product_attribute.add",
      "inventory.product_attribute.change",
      "inventory.product_attribute.delete",
      "inventory.product_attribute.view",
      "inventory.product_attribute_value.add",
      "inventory.product_attribute_value.change",
      "inventory.product_attribute_value.delete",
      "inventory.product_attribute_value.view",
      "inventory.product_faq.add",
      "inventory.product_faq.change",
      "inventory.product_faq.delete",
      "inventory.product_faq.view",
      "inventory.product_image.add",
      "inventory.product_image.change",
      "inventory.product_image.delete",
      "inventory.product_image.view",
      "inventory.productitem.add",
      "inventory.productitem.change",
      "inventory.productitem.delete",
      "inventory.productitem.view",
      "inventory.productvariant.add",
      "inventory.productvariant.change",
      "inventory.productvariant.delete",
      "inventory.productvariant.view",
      "inventory.supplier.add",
      "inventory.supplier.change",
      "inventory.supplier.delete",
      "inventory.supplier.view",
      "inventory.supplierpricing.add",
      "inventory.supplierpricing.change",
      "inventory.supplierpricing.delete",
      "inventory.supplierpricing.view",
      "patient.consultationprescription.add",
      "patient.consultationprescription.change",
      "patient.consultationprescription.delete",
      "patient.consultationprescription.view",
      "patient.patientaddress.add",
      "patient.patientaddress.change",
      "patient.patientaddress.delete",
      "patient.patientaddress.view",
      "patient.patientconsultation.add",
      "patient.patientconsultation.change",
      "patient.patientconsultation.delete",
      "patient.patientconsultation.view",
      "patient.patientdocument.add",
      "patient.patientdocument.change",
      "patient.patientdocument.delete",
      "patient.patientdocument.view",
      "patient.patientprofile.add",
      "patient.patientprofile.change",
      "patient.patientprofile.delete",
      "patient.patientprofile.view",
      "patient.wallettransaction.add",
      "patient.wallettransaction.change",
      "patient.wallettransaction.delete",
      "patient.wallettransaction.view",
      "sessions.session.add",
      "sessions.session.change",
      "sessions.session.delete",
      "sessions.session.view",
      "workflow.chatworkflowsession.add",
      "workflow.chatworkflowsession.change",
      "workflow.chatworkflowsession.delete",
      "workflow.chatworkflowsession.view",
      "workflow.workflow.add",
      "workflow.workflow.change",
      "workflow.workflow.delete",
      "workflow.workflow.view"
    ];


    return res.status(200).json({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      mobile: user.mobile,
      profile_image: user.profile_image,
      status: user.status,
      permissions,
      department: user.employeeProfile
        ? user.employeeProfile.department
        : null
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};


module.exports = { signIn, currentUser };