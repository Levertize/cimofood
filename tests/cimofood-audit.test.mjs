import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";

import {
  detectImageMagicFormat,
  validateImageUpload,
} from "../src/lib/media-storage.js";
import {
  estimateMidtransFee,
  resolveEnabledMidtransChannels,
  verifyMidtransSignature,
} from "../src/lib/midtrans.js";
import {
  buildBuyerUpdateWhatsAppUrl,
  calculateSalesSummary,
  extractBankAccountNumber,
  getCourierTrackingUrl,
  ordersToCsv,
} from "../src/lib/pricing.js";
import { checkRateLimit } from "../src/lib/rate-limit.js";
import {
  assertLocalPreviewAllowed,
  getSiteUrl,
  isLocalReadFallbackAllowed,
  isPreviewAuthAllowed,
} from "../src/lib/supabase/config.js";

test("validasi magic bytes menerima JPG/PNG/WebP asli dan menolak file palsu", () => {
  const validJpg = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);
  const validPng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const validWebp = Buffer.concat([
    Buffer.from("RIFF", "ascii"),
    Buffer.from([0x24, 0x00, 0x00, 0x00]),
    Buffer.from("WEBP", "ascii"),
  ]);
  const fakeScript = Buffer.from("<html><script>alert(1)</script></html>", "utf8");

  assert.equal(detectImageMagicFormat(validJpg)?.ext, "jpg");
  assert.equal(detectImageMagicFormat(validPng)?.ext, "png");
  assert.equal(detectImageMagicFormat(validWebp)?.ext, "webp");
  assert.equal(detectImageMagicFormat(fakeScript), null);

  const ok = validateImageUpload({
    fileBuffer: validPng,
    mimeType: "image/png",
  });
  assert.equal(ok.ext, "png");

  assert.throws(
    () =>
      validateImageUpload({
        fileBuffer: fakeScript,
        mimeType: "image/jpeg",
      }),
    /bukan gambar/i
  );

  assert.throws(
    () =>
      validateImageUpload({
        fileBuffer: validPng,
        mimeType: "image/jpeg",
      }),
    /tidak sesuai/i
  );
});

test("strategi channel Midtrans & estimasi biaya MDR melindungi margin produk kecil", () => {
  const smallChannels = resolveEnabledMidtransChannels(14500, 75000);
  assert.deepEqual(smallChannels, ["other_qris", "gopay", "shopeepay"]);

  const largeChannels = resolveEnabledMidtransChannels(80000, 75000);
  assert.ok(largeChannels.includes("bca_va"));
  assert.ok(largeChannels.includes("other_qris"));

  assert.equal(estimateMidtransFee({ payment_type: "qris" }, 14500), 102);
  assert.equal(
    estimateMidtransFee({ payment_type: "bank_transfer" }, 80000),
    4440
  );

  const serverKey = "SB-Mid-server-test123";
  const orderId = "CF-261130-ABCD-M123456";
  const statusCode = "200";
  const grossAmount = "28000.00";
  const sig = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");

  assert.equal(
    verifyMidtransSignature(
      {
        order_id: orderId,
        status_code: statusCode,
        gross_amount: grossAmount,
        signature_key: sig,
      },
      serverKey
    ),
    true
  );
  assert.equal(
    verifyMidtransSignature(
      {
        order_id: orderId,
        status_code: statusCode,
        gross_amount: "99999.00",
        signature_key: sig,
      },
      serverKey
    ),
    false
  );
});

test("rekap keuangan mengurangi payment_fee untuk ujrah bersih dan infak 2,5%", () => {
  const sampleOrders = [
    {
      order_code: "CF-261130-AA11",
      created_at: "2026-11-30T10:00:00.000Z",
      customer_name: "Nadia",
      customer_whatsapp: "6281234567890",
      courier: "J&T",
      status: "selesai",
      subtotal_sell: 40000,
      subtotal_base: 30000,
      packing_fee: 2000,
      shipping_cost: 10000,
      total_amount: 52000,
      payment_fee: 364,
      payment_method: "QRIS",
    },
    {
      order_code: "CF-261130-BB22",
      created_at: "2026-11-30T11:00:00.000Z",
      customer_name: "Budi",
      customer_whatsapp: "6289876543210",
      courier: "JNE",
      status: "dibatalkan",
      subtotal_sell: 24000,
      subtotal_base: 20000,
      packing_fee: 2000,
      shipping_cost: 0,
      total_amount: 26000,
      payment_fee: 0,
    },
  ];

  const summary = calculateSalesSummary(sampleOrders);
  assert.equal(summary.totalOrders, 1);
  assert.equal(summary.paidOrdersCount, 1);
  assert.equal(summary.totalUjrahGross, 10000);
  assert.equal(summary.totalPaymentFees, 364);
  assert.equal(summary.totalUjrahNet, 9636);
  assert.equal(summary.estimatedInfaq, Math.round(9636 * 0.025));

  const csv = ordersToCsv(sampleOrders);
  assert.match(csv, /"Biaya Gateway \(MDR\)"/);
  assert.match(csv, /"Ujrah Bersih"/);
});

test("helper WA kontekstual admin, ekstraksi rekening, dan URL lacak kurir", () => {
  assert.equal(
    extractBankAccountNumber("Bank BCA 8123-4567-890 a.n. CimoFood"),
    "81234567890"
  );
  assert.equal(
    extractBankAccountNumber("Transfer Bank & QRIS Resmi CimoFood"),
    null
  );

  assert.equal(getCourierTrackingUrl("J&T"), "https://jet.co.id/track");
  assert.equal(
    getCourierTrackingUrl("JNE"),
    "https://www.jne.co.id/id/tracking/trace"
  );
  assert.equal(
    getCourierTrackingUrl("Anteraja"),
    "https://anteraja.id/id/tracking"
  );
  assert.equal(getCourierTrackingUrl("Mandiri/Lokal"), null);

  const waUrl = buildBuyerUpdateWhatsAppUrl({
    order: {
      order_code: "CF-261130-XY12",
      customer_name: "Rina",
      customer_whatsapp: "08123456789",
      courier: "Anteraja",
      subtotal_sell: 36000,
      packing_fee: 2000,
      status: "menunggu_pembayaran",
    },
    shippingCost: 12000,
    status: "menunggu_pembayaran",
    siteOrigin: "https://cimofood.my.id",
  });

  const decoded = decodeURIComponent(waUrl);
  assert.match(decoded, /https:\/\/wa\.me\/628123456789\?text=/);
  assert.match(
    decoded,
    /https:\/\/cimofood\.my\.id\/cek-pesanan\?code=CF-261130-XY12&wa=08123456789/
  );
});

test("pembatas laju request per IP dan fail-fast mode production", () => {
  const t0 = 1_700_000_000_000;
  const r1 = checkRateLimit("203.0.113.10", {
    bucket: "unit-login",
    limit: 2,
    windowMs: 60_000,
    now: t0,
  });
  const r2 = checkRateLimit("203.0.113.10", {
    bucket: "unit-login",
    limit: 2,
    windowMs: 60_000,
    now: t0 + 1000,
  });
  const r3 = checkRateLimit("203.0.113.10", {
    bucket: "unit-login",
    limit: 2,
    windowMs: 60_000,
    now: t0 + 2000,
  });

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 57);

  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    NETLIFY: process.env.NETLIFY,
    NEXT_PHASE: process.env.NEXT_PHASE,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  };

  try {
    process.env.NODE_ENV = "production";
    delete process.env.NETLIFY;
    delete process.env.NEXT_PHASE;
    process.env.NEXT_PUBLIC_SITE_URL = "https://cimofood.my.id/";

    assert.equal(isPreviewAuthAllowed(), false);
    assert.equal(isLocalReadFallbackAllowed(), false);
    assert.equal(getSiteUrl(), "https://cimofood.my.id");
    assert.throws(() => assertLocalPreviewAllowed("login"), /production/i);

    process.env.NEXT_PHASE = "phase-production-build";
    assert.equal(isLocalReadFallbackAllowed(), true);

    process.env.NETLIFY = "true";
    assert.equal(isLocalReadFallbackAllowed(), false);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
