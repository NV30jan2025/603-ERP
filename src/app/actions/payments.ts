

"use server";

import { createClient } from "@/lib/supabase/server";
import { requirePermission, getScopedLocationId } from "@/lib/auth/authorization";
import { getSession } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import type { DbClientPayment as ClientPayment, DbPaymentReceipt as PaymentReceipt, DbInvoice as Invoice } from "@/types";
import { createNotification } from "./notifications";


/**
 * Fetch payments with role-based scoping
 */
export async function getPayments() {
  try {
    const session = await getSession();
    if (!session) return [];
    
    await requirePermission(session.user.role, "payments:read");
    
    const supabase = await createClient();
    let query = supabase
      .from("client_payments")
      .select(`
        *,
        client:clients!client_id!inner(company_name, location_id),
        user:users!user_id(full_name, email),
        receipts:payment_receipts(*)
      `)
      .order("created_at", { ascending: false });

    // Scoping logic
    if (session.user.role === "client") {
      // Clients only see their own payments
      query = query.eq("user_id", session.user.id);
    } else {
      // Staff scoping
      const locationId = getScopedLocationId(session.user);
      if (locationId) {
        query = query.eq("client.location_id", locationId);
      }
    }

    const { data, error } = await query;
    if (error) {
      console.error("Error fetching payments:", error);
      return [];
    }
    return (data || []) as any[];
  } catch (error) {
    console.error("Failed to load payments:", error);
    return [];
  }
}

/**
 * Upload a payment receipt (Client Action)
 */
export async function uploadReceipt(formData: FormData) {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    
    const paymentId = formData.get("paymentId") as string;
    const file = formData.get("file") as File;
    
    if (!file || !paymentId) throw new Error("Missing file or payment ID");

    const supabase = await createClient();
    
    // 1. Upload to storage
    const fileExt = file.name.split('.').pop();
    const fileName = `${paymentId}/${Date.now()}.${fileExt}`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("payment-receipts")
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError);
      throw new Error("Failed to upload file to storage. Ensure 'payment-receipts' bucket exists.");
    }

    const { data: { publicUrl } } = supabase.storage
      .from("payment-receipts")
      .getPublicUrl(fileName);

    // 2. Record receipt in DB
    const { data: receiptData, error: dbError } = await supabase
      .from("payment_receipts")
      .insert({
        payment_id: paymentId,
        file_path: fileName,
        file_url: publicUrl,
        file_name: file.name,
        mime_type: file.type,
        file_size: file.size,
        uploaded_by: session.user.id
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database insert error:", dbError);
      throw new Error("Failed to record receipt in database");
    }

    // 3. Update payment status to "pending" if it was overdue or draft
    await supabase
      .from("client_payments")
      .update({ status: "pending", updated_at: new Date().toISOString() })
      .eq("id", paymentId);

    revalidatePath("/dashboard/payments");
    return { success: true, data: receiptData };
  } catch (error: any) {
    console.error("Upload receipt error:", error);
    throw error;
  }
}

/**
 * Verify/Approve a payment (Manager/Admin Action)
 */
export async function verifyPayment(paymentId: string, status: "verified" | "rejected", reason?: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "payments:approve");

  const supabase = await createClient();
  
  // Start a transaction-like update
  const { error: updateError } = await supabase
    .from("client_payments")
    .update({
      status,
      verified_by: session.user.id,
      verified_at: new Date().toISOString(),
      rejection_reason: reason || null,
      updated_at: new Date().toISOString()
    })
    .eq("id", paymentId);

  if (updateError) throw updateError;

  // Log verification
  await supabase.from("payment_verifications").insert({
    payment_id: paymentId,
    verifier_id: session.user.id,
    action: status === "verified" ? "approved" : "rejected",
    reason: reason
  });

  revalidatePath("/dashboard/payments");
  return { success: true };
}

/**
 * Get Invoices
 */
export async function getInvoices() {
  try {
    const session = await getSession();
    if (!session) return [];
    
    await requirePermission(session.user.role, "invoices:read");
    
    const supabase = await createClient();
    let query = supabase
      .from("invoices")
      .select(`
        *,
        client:clients!client_id!inner(company_name, location_id),
        user:users!user_id(full_name, email)
      `)
      .order("created_at", { ascending: false });

    if (session.user.role === "client") {
      query = query.eq("user_id", session.user.id);
    } else {
      const locationId = getScopedLocationId(session.user);
      if (locationId) {
        query = query.eq("client.location_id", locationId);
      }
    }

    const { data, error } = await query;
    if (error) {
      console.error("Error fetching invoices:", error);
      return [];
    }
    return (data || []) as any[];
  } catch (error) {
    console.error("Failed to load invoices:", error);
    return [];
  }
}

/**
 * Get Invoice by ID
 */
export async function getInvoiceById(id: string) {
  try {
    const session = await getSession();
    if (!session) return null;
    
    await requirePermission(session.user.role, "invoices:read");
    
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("invoices")
      .select(`
        *,
        client:clients!client_id(company_name, email, address, phone),
        user:users!user_id(full_name, email)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as any;
  } catch (error) {
    console.error("Failed to get invoice:", error);
    return null;
  }
}

/**
 * Create a new payment record (Admin/Manager/Client Action)
 */
export async function createPayment(formData: FormData) {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    
    await requirePermission(session.user.role, "payments:create");

    const supabase = await createClient();
    
    let clientId = formData.get("client_id") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const currency = formData.get("currency") as string;
    const paymentDate = formData.get("payment_date") as string;
    const paymentMethod = formData.get("payment_method") as string;
    const referenceNumber = formData.get("reference_number") as string;
    const description = formData.get("description") as string;
    const status = formData.get("status") as string || "pending";
    const receiptFile = formData.get("receipt") as File;

    // If client is creating payment, force their own client_id
    if (session.user.role === "client") {
      const { data: myClient, error: myClientError } = await supabase
        .from("clients")
        .select("id")
        .eq("user_id", session.user.id)
        .single();
      
      if (myClientError || !myClient) throw new Error("Client record not found for your account");
      clientId = myClient.id;
    }

    if (!clientId) throw new Error("Client ID is required");

    // Get user_id for the client (to send notifications later)
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("user_id")
      .eq("id", clientId)
      .single();

    if (clientError) throw new Error("Client not found");

    // Create payment record
    const { data: paymentData, error: paymentError } = await supabase
      .from("client_payments")
      .insert({
        client_id: clientId,
        user_id: client.user_id,
        amount,
        currency,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        reference_number: referenceNumber || null,
        description: description || null,
        status,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (paymentError) throw paymentError;

    // Upload receipt if provided
    if (receiptFile && receiptFile.size > 0) {
      const fileExt = receiptFile.name.split('.').pop();
      const fileName = `${paymentData.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from("payment-receipts")
        .upload(fileName, receiptFile);

      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage
          .from("payment-receipts")
          .getPublicUrl(fileName);

        await supabase.from("payment_receipts").insert({
          payment_id: paymentData.id,
          file_path: fileName,
          file_url: publicUrl,
          file_name: receiptFile.name,
          mime_type: receiptFile.type,
          file_size: receiptFile.size,
          uploaded_by: session.user.id
        });
      }
    }

    revalidatePath("/dashboard/payments");
    return { success: true, data: paymentData };
  } catch (error: any) {
    console.error("Create payment error:", error);
    throw error;
  }
}


/**
 * Create a new invoice (Admin/Manager Action)
 */
export async function createInvoice(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "invoices:create");

  const supabase = await createClient();
  
  const clientId = formData.get("client_id") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const taxAmount = parseFloat(formData.get("tax_amount") as string) || 0;
  const currency = formData.get("currency") as string || "INR";
  const issueDate = formData.get("issue_date") as string;
  const dueDate = formData.get("due_date") as string;
  const periodStart = formData.get("period_start") as string;
  const periodEnd = formData.get("period_end") as string;
  const description = formData.get("description") as string;
  const notes = formData.get("notes") as string;
  const templateStyle = formData.get("template_style") as string || "classic";

  // Get user_id for the client
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("user_id")
    .eq("id", clientId)
    .single();

  if (clientError) throw new Error("Client not found");

  // Generate invoice number (simple logic: INV-TIMESTAMP)
  const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`;

  // Create invoice record
  const { data: invoiceData, error: invoiceError } = await supabase
    .from("invoices")
    .insert({
      client_id: clientId,
      user_id: client.user_id,
      invoice_number: invoiceNumber,
      amount,
      tax_amount: taxAmount,
      total_amount: amount + taxAmount,
      currency,
      issue_date: issueDate,
      due_date: dueDate,
      period_start: periodStart || null,
      period_end: periodEnd || null,
      description: description || null,
      notes: notes || null,
      template_style: templateStyle,
      status: "draft",
      created_by: session.user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (invoiceError) throw invoiceError;

  // Notify client
  await createNotification({
    userId: client.user_id,
    title: "New Invoice Received",
    message: `You have received a new invoice ${invoiceNumber} for ${currency} ${amount + taxAmount}.`,
    type: "info",
    actionUrl: "/dashboard/invoices",
    entityType: "system",
    entityId: invoiceData.id
  });

  revalidatePath("/dashboard/invoices");
  return { success: true, data: invoiceData };
}

/**
 * Update an existing invoice (Admin Only)
 */
export async function updateInvoice(id: string, invoiceData: any) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  // Only main_admin can edit invoices according to user request
  if (session.user.role !== "main_admin") {
    throw new Error("Only the Main Admin can edit invoices.");
  }

  const supabase = await createClient();
  
  const { error } = await supabase
    .from("invoices")
    .update({
      ...invoiceData,
      updated_at: new Date().toISOString()
    })
    .eq("id", id);

  if (error) throw error;

  revalidatePath("/dashboard/invoices");
  return { success: true };
}

/**
 * Send a payment reminder to the client
 */
export async function sendPaymentReminder(paymentId: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "payments:update");

  const supabase = await createClient();
  
  const { data: payment, error } = await supabase
    .from("client_payments")
    .select(`
      *,
      client:clients(company_name),
      user:users!user_id(id, full_name)
    `)
    .eq("id", paymentId)
    .single();

  if (error || !payment) throw new Error("Payment not found");

  const amountStr = new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: payment.currency 
  }).format(payment.amount);

  await createNotification({
    userId: payment.user_id,
    title: "Payment Reminder",
    message: `A reminder for your payment of ${amountStr} which is currently ${payment.status}.`,
    type: "info",
    actionUrl: "/dashboard/payments",
    entityType: "system",
    entityId: payment.id
  });

  return { success: true };
}

/**
 * Send an invoice reminder to the client
 */
export async function sendInvoiceReminder(invoiceId: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "invoices:update");

  const supabase = await createClient();
  
  const { data: invoice, error } = await supabase
    .from("invoices")
    .select(`
      *,
      client:clients(company_name),
      user:users!user_id(id, full_name)
    `)
    .eq("id", invoiceId)
    .single();

  if (error || !invoice) throw new Error("Invoice not found");

  const amountStr = new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: invoice.currency 
  }).format(invoice.total_amount);

  await createNotification({
    userId: invoice.user_id,
    title: "Invoice Reminder",
    message: `A reminder for your invoice ${invoice.invoice_number} of ${amountStr} which is currently ${invoice.status}.`,
    type: "info",
    actionUrl: "/dashboard/invoices",
    entityType: "system",
    entityId: invoice.id
  });

  return { success: true };
}
