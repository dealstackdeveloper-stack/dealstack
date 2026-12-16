
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminEmail = process.env.DEALSTACK_ADMIN_EMAIL
  ?.trim()
  .toLowerCase();

const successfulStatuses = ["paid", "completed", "delivered"];

export async function GET(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey || !adminEmail) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    // Verify authorization token
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const token = authorization.substring(7);

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      );
    }

    // Restrict access to the configured admin account
    if (user.email?.trim().toLowerCase() !== adminEmail) {
      return NextResponse.json(
        { error: "You are not authorized to access customers." },
        { status: 403 }
      );
    }

    // Server-side service role client
    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // Retrieve all registered Auth users
    const authUsers: Array<{
      id: string;
      email?: string;
      created_at: string;
      email_confirmed_at?: string | null;
      user_metadata?: Record<string, unknown>;
    }> = [];

    const pageSize = 1000;
    let page = 1;

    while (true) {
      const { data, error } =
        await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage: pageSize,
        });

      if (error) {
        throw new Error(`Auth users: ${error.message}`);
      }

      authUsers.push(...data.users);

      if (data.users.length < pageSize) break;

      page++;
    }

    // Maps for matching orders to customers
    const orderCounts = new Map<string, number>();
    const spending = new Map<string, number>();

    const emailToUserId = new Map<string, string>();

    for (const customer of authUsers) {
      if (customer.email) {
        emailToUserId.set(
          customer.email.trim().toLowerCase(),
          customer.id
        );
      }
    }

    // Retrieve orders in batches
    let from = 0;
    const batchSize = 1000;

    while (true) {
      const { data: orderRows, error: ordersError } =
        await supabaseAdmin
          .from("orders")
          .select("user_id, customer_email, total_price, status")
          .range(from, from + batchSize - 1);

      if (ordersError) {
        throw new Error(`Orders: ${ordersError.message}`);
      }

      for (const order of orderRows ?? []) {
        let customerId: string | undefined;

        // Prefer user_id when present
        if (order.user_id) {
          customerId = order.user_id;
        } else if (order.customer_email) {
          // Fallback to email only when user_id is NULL
          customerId = emailToUserId.get(
            order.customer_email.trim().toLowerCase()
          );
        }

        if (!customerId) continue;

        orderCounts.set(
          customerId,
          (orderCounts.get(customerId) ?? 0) + 1
        );

        const status = String(order.status ?? "")
          .trim()
          .toLowerCase();

        if (successfulStatuses.includes(status)) {
          spending.set(
            customerId,
            (spending.get(customerId) ?? 0) +
              Number(order.total_price ?? 0)
          );
        }
      }

      if (!orderRows || orderRows.length < batchSize) break;

      from += batchSize;
    }

    // Prepare customer records
    const customers = authUsers.map((customer) => {
      const metadata = customer.user_metadata ?? {};

      const name =
        metadata.full_name ||
        metadata.name ||
        metadata.fullName ||
        customer.email?.split("@")[0] ||
        "Customer";

      return {
        id: customer.id,
        name: String(name),
        email: customer.email ?? "",
        createdAt: customer.created_at,
        emailVerified: Boolean(customer.email_confirmed_at),
        orders: orderCounts.get(customer.id) ?? 0,
        totalSpent: spending.get(customer.id) ?? 0,
      };
    });

    // Newest registrations first
    customers.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return NextResponse.json(
      { customers },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin customers API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load customers.",
      },
      { status: 500 }
    );
  }
}
