import { spawn, type ChildProcess } from "child_process";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const TEST_PORT = 3199;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient(
  dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined
);

async function waitForServer(url: string, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Next.js server did not become ready in time");
}

function extractCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

describe("End-to-End HTTP Flow (M0 + M1)", () => {
  let serverProc: ChildProcess;
  const createdUserIds: string[] = [];
  const createdStoreIds: string[] = [];

  beforeAll(async () => {
    await prisma.$connect();
    serverProc = spawn("npx", ["next", "start", "-p", String(TEST_PORT), "-H", "127.0.0.1"], {
      env: {
        ...process.env,
        DATABASE_URL: dbUrl,
        NEXT_PUBLIC_APP_URL: BASE_URL,
      },
      stdio: "ignore",
    });
    await waitForServer(BASE_URL);
  }, 30000);

  afterAll(async () => {
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
    if (createdStoreIds.length > 0) {
      await prisma.store.deleteMany({ where: { id: { in: createdStoreIds } } });
      for (const sId of createdStoreIds) {
        await fs.rm(path.resolve(process.cwd(), "storage", "uploads", sId), {
          recursive: true,
          force: true,
        });
      }
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("completes onboarding, WebP upload, product/link creation, SSR OG preview, checkout, and cross-tenant isolation", async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // 1. Register Seller A
    const regA = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        name: "Penjual A",
        email: `e2e-a-${suffix}@katalogin.test`,
        password: "password123",
      }),
    });
    expect(regA.status).toBe(201);
    const regAJson = await regA.json();
    createdUserIds.push(regAJson.data.user.id);
    const cookieA = extractCookie(regA);
    expect(cookieA).toContain("katalogin_session=");
    // Over plain HTTP (e.g. http://192.168.47.7:3000), cookie must not force Secure flag
    expect(regA.headers.get("set-cookie")?.toLowerCase()).not.toContain("; secure");

    // Verify login also works over HTTP and sets session cookie without Secure
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        email: `e2e-a-${suffix}@katalogin.test`,
        password: "password123",
      }),
    });
    expect(loginRes.status).toBe(200);
    expect(extractCookie(loginRes)).toContain("katalogin_session=");

    // CSRF rejection test (NF-5)
    const csrfReject = await fetch(`${BASE_URL}/api/onboarding`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: "https://evil.example",
      },
      body: JSON.stringify({ name: "Bad", slug: "bad-slug", waNumber: "081234567890" }),
    });
    expect(csrfReject.status).toBe(403);

    // 2. Onboarding Seller A (F-A2, F-A3, F-A4)
    const slugA = `toko-e2e-${suffix}`.slice(0, 30);
    const onbA = await fetch(`${BASE_URL}/api/onboarding`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        name: "Warung Kopi E2E",
        slug: slugA,
        waNumber: "0812-3456-7890",
        bio: "Kopi lokal terbaik",
      }),
    });
    expect(onbA.status).toBe(201);
    const onbAJson = await onbA.json();
    const storeAId = onbAJson.data.store.id as string;
    createdStoreIds.push(storeAId);
    expect(onbAJson.data.store.waNumber).toBe("6281234567890");

    // 3. Add Bio Link (F-B2)
    const linkRes = await fetch(`${BASE_URL}/api/dashboard/links`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        type: "instagram",
        label: "Instagram Kami",
        url: "https://instagram.com/warungkopie2e",
      }),
    });
    expect(linkRes.status).toBe(201);

    // 4. Upload PNG -> compressed WebP (F-C2)
    const samplePng = await sharp({
      create: {
        width: 1400,
        height: 900,
        channels: 3,
        background: { r: 5, g: 150, b: 105 },
      },
    })
      .png()
      .toBuffer();

    const formData = new FormData();
    formData.append("file", new Blob([new Uint8Array(samplePng)], { type: "image/png" }), "kopi.png");

    const uploadRes = await fetch(`${BASE_URL}/api/dashboard/uploads`, {
      method: "POST",
      headers: {
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: formData,
    });
    expect(uploadRes.status).toBe(201);
    const uploadJson = await uploadRes.json();
    const imgPath = uploadJson.data.path as string;

    const imgGetRes = await fetch(`${BASE_URL}${imgPath}`);
    expect(imgGetRes.status).toBe(200);
    expect(imgGetRes.headers.get("content-type")).toBe("image/webp");

    // 5. Create Product with variant (F-C1, F-C3)
    const prodRes = await fetch(`${BASE_URL}/api/dashboard/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        name: "Kopi Tubruk Gayo",
        description: "Kopi arabika Gayo giling halus",
        basePrice: 20000,
        isActive: true,
        imagePaths: [imgPath],
        variants: [{ name: "250g", price: 35000, stock: 3 }],
      }),
    });
    expect(prodRes.status).toBe(201);
    const prodJson = await prodRes.json();
    const productSlug = prodJson.data.product.slug as string;
    const variantId = prodJson.data.product.variants[0].id as string;

    // 5b. Configure multi-account + QRIS payment methods
    const payRes = await fetch(`${BASE_URL}/api/dashboard/store`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        paymentInfo: {
          accounts: [
            { id: "acc-1", bank: "BCA", accountNo: "5420987612", accountName: "Warung Kopi" },
            { id: "acc-2", bank: "DANA", accountNo: "081234567890", accountName: "Warung Kopi" },
          ],
          qrisCode: "00020101021126570011ID.CO.BRI.WWW01189360000201234567896304ABCD",
          qrisPath: null,
          note: "Transfer sesuai total lalu kirim bukti via WA",
        },
      }),
    });
    expect(payRes.status).toBe(200);

    // 6. SSR & Open Graph tags on /s/{slug} and /s/{slug}/p/{productSlug} (AC-5, NF-8)
    const storeHtmlRes = await fetch(`${BASE_URL}/s/${slugA}`);
    expect(storeHtmlRes.status).toBe(200);
    const storeHtml = await storeHtmlRes.text();
    expect(storeHtml).toContain("Warung Kopi E2E");
    expect(storeHtml).toContain('property="og:title"');
    expect(storeHtml).toContain('property="og:description"');
    expect(storeHtml).toContain('property="og:image"');
    expect(storeHtml).toContain(imgPath);
    expect(storeHtml).toContain("Instagram Kami");
    expect(storeHtml).toContain("Sisa 3");
    expect(storeHtml).toContain("BCA");
    expect(storeHtml).toContain("QRIS");

    const prodHtmlRes = await fetch(`${BASE_URL}/s/${slugA}/p/${productSlug}`);
    expect(prodHtmlRes.status).toBe(200);
    const prodHtml = await prodHtmlRes.text();
    expect(prodHtml).toContain("Kopi Tubruk Gayo");
    expect(prodHtml).toContain("Tanya via WA");

    // 7. Checkout via HTTP POST + Idempotency (F-E1..F-E4, AC-10)
    const idemKey = `http-idem-${suffix}`;
    const checkoutPayload = {
      idempotencyKey: idemKey,
      buyerName: "Andi Budiman",
      buyerWa: "089876543210",
      fulfillment: "pickup",
      note: "Bungkus rapi",
      items: [{ variantId, qty: 1, expectedUnitPrice: 35000 }],
    };

    const checkout1 = await fetch(`${BASE_URL}/api/public/stores/${slugA}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(checkoutPayload),
    });
    expect(checkout1.status).toBe(201);
    const c1Json = await checkout1.json();
    const orderCode = c1Json.data.order.code as string;
    expect(orderCode).toHaveLength(10);
    expect(c1Json.data.waUrl).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);

    const checkout2 = await fetch(`${BASE_URL}/api/public/stores/${slugA}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(checkoutPayload),
    });
    expect(checkout2.status).toBe(200);
    const c2Json = await checkout2.json();
    expect(c2Json.data.isIdempotentReplay).toBe(true);
    expect(c2Json.data.order.code).toBe(orderCode);

    // 8. Public Order Status Page /o/{code}, Payment Instructions & Privacy masking (F-E5, NF-6)
    const statusHtmlRes = await fetch(`${BASE_URL}/o/${orderCode}`);
    expect(statusHtmlRes.status).toBe(200);
    const statusHtml = await statusHtmlRes.text();
    expect(statusHtml).toContain(orderCode);
    expect(statusHtml).toContain("Kirim Ulang ke WhatsApp Penjual");
    expect(statusHtml).toContain("5420987612");
    expect(statusHtml).toContain("DANA");
    expect(statusHtml).toContain("Salin Kode QRIS");
    expect(statusHtml).not.toContain("6289876543210");

    // 9. Tenant Isolation HTTP test (AC-6)
    const orderRow = await prisma.order.findUnique({ where: { code: orderCode } });
    expect(orderRow).toBeTruthy();

    const regB = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({
        name: "Penjual B",
        email: `e2e-b-${suffix}@katalogin.test`,
        password: "password123",
      }),
    });
    const regBJson = await regB.json();
    createdUserIds.push(regBJson.data.user.id);
    const cookieB = extractCookie(regB);

    const slugB = `toko-b-${suffix}`.slice(0, 30);
    const onbB = await fetch(`${BASE_URL}/api/onboarding`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieB,
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        name: "Toko B",
        slug: slugB,
        waNumber: "081999999999",
      }),
    });
    const onbBJson = await onbB.json();
    createdStoreIds.push(onbBJson.data.store.id);

    const crossTenantRes = await fetch(
      `${BASE_URL}/api/dashboard/orders/${orderRow!.id}`,
      {
        headers: { Cookie: cookieB },
      }
    );
    expect(crossTenantRes.status).toBe(403);

    // 10. Slug Change Redirect (F-A3)
    const newSlugA = `toko-baru-${suffix}`.slice(0, 30);
    const patchSlug = await fetch(`${BASE_URL}/api/dashboard/store`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({ slug: newSlugA }),
    });
    expect(patchSlug.status).toBe(200);

    const apiRedirectRes = await fetch(`${BASE_URL}/api/public/stores/${slugA}`, {
      redirect: "manual",
    });
    expect(apiRedirectRes.status).toBe(301);
    expect(apiRedirectRes.headers.get("location")).toContain(`/api/public/stores/${newSlugA}`);

    const pageRedirectRes = await fetch(`${BASE_URL}/s/${slugA}`, {
      redirect: "manual",
    });
    expect([301, 308]).toContain(pageRedirectRes.status);
    expect(pageRedirectRes.headers.get("location")).toContain(`/s/${newSlugA}`);

    // 11. Template Conversion, Persistence & Safe Custom HTML Storefront Render
    const unauthConvertRes = await fetch(`${BASE_URL}/api/dashboard/template/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({ html: "<div>Unauth</div>" }),
    });
    expect(unauthConvertRes.status).toBe(401);

    const convertRes = await fetch(`${BASE_URL}/api/dashboard/template/convert`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        html: `
          <style>
            @import url("https://evil.test/leak.css");
            body { background-color: #1e293b; color: #f8fafc; }
            .hero-box { border-radius: 16px; position: fixed; padding: 20px; }
          </style>
          <script>window.__xss = 1;</script>
          <div class="hero-box" onclick="alert(1)">
            <a href="javascript:alert(2)">Bad</a>
            <h1>{{store.name}}</h1>
            <p>Custom E2E Banner</p>
          </div>
          <!-- LINKS -->
        `,
      }),
    });
    expect(convertRes.status).toBe(200);
    const convertJson = await convertRes.json();
    expect(convertJson.data.template.tokens.bgColor).toBe("#1e293b");
    expect(convertJson.data.template.customCss).toContain(".katalogin-tpl-root .hero-box");
    expect(convertJson.data.template.customCss).not.toContain("@import");
    expect(convertJson.data.template.customCss).not.toContain("position");
    expect(convertJson.data.template.htmlLayout).toContain("{{links}}");
    expect(convertJson.data.template.htmlLayout).toContain("{{catalog}}");
    expect(convertJson.data.template.htmlLayout).not.toContain("<script");

    const saveTplRes = await fetch(`${BASE_URL}/api/dashboard/store`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
        Origin: BASE_URL,
      },
      body: JSON.stringify({ themeConfig: convertJson.data.template }),
    });
    expect(saveTplRes.status).toBe(200);

    const themedStoreRes = await fetch(`${BASE_URL}/s/${newSlugA}`);
    expect(themedStoreRes.status).toBe(200);
    const themedStoreHtml = await themedStoreRes.text();
    expect(themedStoreHtml).toContain("Custom E2E Banner");
    expect(themedStoreHtml).toContain(".katalogin-tpl-root .hero-box");
    expect(themedStoreHtml).toContain("Katalog Produk");
    expect(themedStoreHtml).not.toContain("window.__xss");
    expect(themedStoreHtml).not.toContain("javascript:alert");
    expect(themedStoreHtml).not.toContain("evil.test");
  });
});
