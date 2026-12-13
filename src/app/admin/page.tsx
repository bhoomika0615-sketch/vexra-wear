import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminProductForm } from "@/components/admin-product-form";
import { AdminProductList } from "@/components/admin-product-list";
import { AdminPromotionForm } from "@/components/admin-promotion-form";
import { AdminPromotionList } from "@/components/admin-promotion-list";
import { AdminSignOut } from "@/components/admin-sign-out";
import { AdminRunwayManager } from "@/components/admin-runway-manager";
import { AdminLookbookManager } from "@/components/admin-lookbook-manager";
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") redirect("/");

  const [productCount, orderCount, customerCount, sales, products, promotions, recentOrders, runwayCollections, lookbooks] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.aggregate({
      where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      _sum: { totalPaise: true }
    }),
    prisma.product.findMany({
      select: {
        id: true, slug: true, name: true, pricePaise: true, compareAtPaise: true,
        published: true, featured: true,
        images: { select: { url: true, alt: true }, orderBy: { position: "asc" } },
        variants: { select: { id: true, size: true, stock: true, reserved: true } }
      },
      orderBy: { createdAt: "desc" }
    }),
    prisma.promotion.findMany({
      select: { id: true, title: true, published: true, href: true },
      orderBy: { createdAt: "desc" }
    }),
    prisma.order.findMany({
      select: {
        id: true, orderNumber: true, status: true, totalPaise: true, createdAt: true,
        user: { select: { name: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 10
    }),
    prisma.runwayCollection.findMany({
      include: {
        looks: {
          orderBy: { position: "asc" },
          include: { products: { orderBy: { position: "asc" }, select: { productId: true } } }
        }
      },
      orderBy: { createdAt: "desc" }
    }),
    prisma.lookbook.findMany({
      include: {
        sheets: {
          orderBy: { position: "asc" },
          include: { products: { orderBy: { position: "asc" }, select: { productId: true } } }
        }
      },
      orderBy: { createdAt: "desc" }
    })
  ]);
  const metrics = [
    ["Products", productCount.toLocaleString("en-IN")],
    ["Orders", orderCount.toLocaleString("en-IN")],
    ["Customers", customerCount.toLocaleString("en-IN")],
    ["Paid sales", `₹${((sales._sum.totalPaise ?? 0) / 100).toLocaleString("en-IN")}`]
  ] as const;

  return (
    <main className="container section admin-page">
      <header className="admin-heading">
        <div>
          <div className="eyebrow">VEXRA / CONTROL ROOM</div>
          <h1 className="section-title">Administration</h1>
          <p className="admin-note">Signed in as {user.email}</p>
        </div>
        <AdminSignOut />
      </header>
      <section className="admin-metrics" aria-label="Store overview">
        {metrics.map(([label, count]) => (
          <article className="admin-metric" key={label}>
            <div className="eyebrow">{label}</div>
            <div className="serif">{count}</div>
          </article>
        ))}
      </section>
      <AdminProductForm />
      <AdminProductList products={products} />
      <AdminPromotionForm />
      <AdminPromotionList promotions={promotions} />
      <AdminRunwayManager
        collections={runwayCollections.map((collection) => ({
          ...collection,
          startsAt: collection.startsAt?.toISOString() ?? null,
          endsAt: collection.endsAt?.toISOString() ?? null
        }))}
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          slug: product.slug,
          published: product.published
        }))}
      />
      <AdminLookbookManager
        lookbooks={lookbooks.map((lookbook) => ({
          ...lookbook,
          startsAt: lookbook.startsAt?.toISOString() ?? null,
          endsAt: lookbook.endsAt?.toISOString() ?? null
        }))}
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          slug: product.slug,
          published: product.published
        }))}
      />
      <section className="admin-product-manager" aria-labelledby="admin-orders-title">
        <div className="eyebrow">Commerce / recent activity</div>
        <h2 id="admin-orders-title">Recent orders</h2>
        {recentOrders.length ? (
          <div className="admin-orders-wrap">
            <table className="admin-orders">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.orderNumber}</td>
                    <td>{order.user.name}</td>
                    <td><time dateTime={order.createdAt.toISOString()}>{order.createdAt.toLocaleDateString("en-IN")}</time></td>
                    <td>{order.status.replaceAll("_", " ")}</td>
                    <td>₹{(order.totalPaise / 100).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-note">No orders have been placed yet.</p>}
      </section>
    </main>
  );
}